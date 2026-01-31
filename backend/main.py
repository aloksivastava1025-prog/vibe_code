from fastapi import FastAPI, UploadFile, File, Form, HTTPException, WebSocket, WebSocketDisconnect, Query, Header, Depends
from fastapi.middleware.cors import CORSMiddleware
from .data_parser import DataParser
from .ai_engine import AIEngine
from .file_watcher import FileWatcherService
from .routers import auth_router, workspace_router
from . import models, database
from .services import workspace_manager
import pandas as pd
import io
import json
import asyncio
import os
from typing import Optional

# Create Tables
models.Base.metadata.create_all(bind=database.engine)

app = FastAPI()

# Include Routers
app.include_router(auth_router.router)
app.include_router(workspace_router.router)

# Enable CORS for React Frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # For dev, allow all. In prod, lock this down.
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

watcher_service = FileWatcherService()

# --- Real-Time Bridge ---

# WebSocket Connection Manager
class ConnectionManager:
    def __init__(self):
        # Store connections per workspace: { workspace_id: [WebSocket] }
        self.active_connections: dict[int, list[WebSocket]] = {}

    async def connect(self, websocket: WebSocket, workspace_id: int):
        await websocket.accept()
        if workspace_id not in self.active_connections:
            self.active_connections[workspace_id] = []
        self.active_connections[workspace_id].append(websocket)

    def disconnect(self, websocket: WebSocket, workspace_id: int):
        if workspace_id in self.active_connections:
            if websocket in self.active_connections[workspace_id]:
                self.active_connections[workspace_id].remove(websocket)

    async def broadcast(self, message: str, workspace_id: int):
        if workspace_id in self.active_connections:
            for connection in self.active_connections[workspace_id]:
                await connection.send_text(message)

manager = ConnectionManager()
loop = None

@app.on_event("startup")
async def startup_event():
    global loop
    loop = asyncio.get_running_loop()
    print(f"Captured running event loop: {loop}")

# Dependency to get workspace specific services
def get_workspace_services(x_workspace_id: Optional[str] = Header(None)):
    if not x_workspace_id:
        # Fallback for legacy calls or missing header -> Default to ID 1 or Error
        # For now, let's assume if missing, use ID 1 (default user workspace typically)
        # But better to enforce it.
        # print("Warning: Missing X-Workspace-ID header. Using Workspace 1.")
        ws_id = 1
    else:
        try:
            ws_id = int(x_workspace_id)
        except ValueError:
             raise HTTPException(status_code=400, detail="Invalid Workspace ID")
    
    return {
        "parser": workspace_manager.get_parser(ws_id),
        "ai": workspace_manager.get_ai_engine(ws_id),
        "ws_id": ws_id
    }

def process_file_update(filepath, domain="General"):
    # NOTE: FileWatcher currently doesn't know about Workspace ID.
    # This is a limitation. We need to map paths to workspaces in a real app.
    # For now, we will assume FileWatcher is GLOBAL or mapped to Workspace 1.
    pass 
    # To fix this properly requires DB mapping of paths -> workspace_id

# 50 MB Limit
MAX_FILE_SIZE = 50 * 1024 * 1024

@app.get("/")
def read_root():
    return {"status": "ok", "message": "SaaS Analytics Backend is running"}

@app.get("/data/full")
def get_full_data(services: dict = Depends(get_workspace_services)):
    """Returns the entire dataset currently loaded for the workspace."""
    parser = services["parser"]
    
    if parser.df is None or parser.df.empty:
        return {"error": "No data available"}
    
    df_clean = parser.df.copy()
    import numpy as np
    df_clean.replace([np.inf, -np.inf], None, inplace=True)
    df_clean = df_clean.astype(object).where(pd.notnull(df_clean), None)
    
    return df_clean.to_dict(orient='records')

@app.post("/upload")
async def upload_file(
    file: UploadFile = File(...),
    domain: str = Form("General"),
    services: dict = Depends(get_workspace_services)
):
    parser = services["parser"]
    ai = services["ai"]
    
    try:
        contents = await file.read()
        
        if len(contents) > MAX_FILE_SIZE:
             raise HTTPException(status_code=413, detail="File too large (Max 50MB)")
             
        result = parser.parse_file(contents, file.filename)
        result['domain'] = domain
        ai.set_domain(domain)
        if "error" in result:
            raise HTTPException(status_code=400, detail=result["error"])
        return result
    except Exception as e:
        print(f"Upload failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/monitor")
def monitor_file(
    path: str = Form(...),
    domain: str = Form("General"),
    services: dict = Depends(get_workspace_services)
):
    # Live Bridge needs careful thought with multiple workspaces.
    # For now, we enable it for the current workspace context.
    parser = services["parser"]
    ai = services["ai"]
    
    if not os.path.exists(path):
        raise HTTPException(status_code=400, detail="File path does not exist")
        
    # We won't re-implement full file watcher here for this step, 
    # but we load the data into the current workspace context.
    with open(path, "rb") as f:
        contents = f.read()
    filename = os.path.basename(path)
    result = parser.parse_file(contents, filename)
    result['domain'] = domain
    ai.set_domain(domain)
    
    return result

@app.websocket("/ws/{workspace_id}")
async def websocket_endpoint(websocket: WebSocket, workspace_id: int):
    await manager.connect(websocket, workspace_id)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket, workspace_id)

from fastapi.responses import StreamingResponse

@app.post("/query")
def query_data(
    question: str = Query(...),
    services: dict = Depends(get_workspace_services)
):
    parser = services["parser"]
    ai = services["ai"]
    
    print(f"[DEBUG] Received question: {question} for WS {services['ws_id']}")
    
    def generate():
        for chunk in ai.ask(question, parser.df):
            yield chunk

    return StreamingResponse(generate(), media_type="text/plain")

@app.post("/analyze")
def analyze_data(services: dict = Depends(get_workspace_services)):
    parser = services["parser"]
    ai = services["ai"]
    import json
    
    response_text = ai.generate_detailed_analysis(parser.df)
    try:
        if isinstance(response_text, dict) and "error" in response_text:
            return response_text
        return json.loads(response_text)
    except Exception:
        return {
            "insights": ["Could not parse AI insights."],
            "actions": ["Please try again."],
            "story": response_text
        }

@app.post("/explain")
def explain_metric(
    metric: str,
    services: dict = Depends(get_workspace_services)
):
    parser = services["parser"]
    ai = services["ai"]
    explanation = ai.explain_metric(metric, parser.df)
    return {"explanation": explanation}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
