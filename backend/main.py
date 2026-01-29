from fastapi import FastAPI, UploadFile, File, Form, HTTPException, WebSocket, WebSocketDisconnect, Query
from fastapi.middleware.cors import CORSMiddleware
from .data_parser import DataParser
from .ai_engine import AIEngine
from .file_watcher import FileWatcherService
import pandas as pd
import io
import json
import asyncio
import os

app = FastAPI()

# Enable CORS for React Frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # For dev, allow all. In prod, lock this down.
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

parser = DataParser()
ai_engine = AIEngine()
watcher_service = FileWatcherService()

# --- Real-Time Bridge ---

# WebSocket Connection Manager
class ConnectionManager:
    def __init__(self):
        self.active_connections: list[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        self.active_connections.remove(websocket)

    async def broadcast(self, message: str):
        for connection in self.active_connections:
            await connection.send_text(message)

manager = ConnectionManager()

# We need a reference to the event loop for the watchdog thread to schedule async broadcast
# In a robust production app, we might handle this differently, but for this demo:
# Global loop reference
loop = None

@app.on_event("startup")
async def startup_event():
    global loop
    loop = asyncio.get_running_loop()
    print(f"Captured running event loop: {loop}")

def process_file_update(filepath, domain="General"):
    print(f"Processing update for: {filepath} (Domain: {domain})")
    try:
        with open(filepath, "rb") as f:
            contents = f.read()
            
        filename = os.path.basename(filepath)
        # Reuse the existing parser logic
        result = parser.parse_file(contents, filename)
        
        # We might want to tag this as a live update
        result['is_live'] = True
        result['domain'] = domain
        
        # Update AI Engine context too
        ai_engine.set_domain(domain)

        # Broadcast via WebSocket
        # Use run_coroutine_threadsafe to jump from watchdog thread to asyncio loop
        future = asyncio.run_coroutine_threadsafe(
            manager.broadcast(json.dumps({"type": "update", "data": result})),
            loop
        )
        future.result() # Wait for it to complete (optional)
        
    except Exception as e:
        print(f"Error processing file update: {e}")

@app.get("/")
def read_root():
    return {"status": "ok", "message": "SaaS Analytics Backend is running"}

@app.post("/upload")
async def upload_file(
    file: UploadFile = File(...),
    domain: str = Form("General")
):
    contents = await file.read()
    result = parser.parse_file(contents, file.filename)
    result['domain'] = domain # Store domain in result
    ai_engine.set_domain(domain) # Set domain in AI engine
    if "error" in result:
        print(f"Error parsing file: {result['error']}")
        raise HTTPException(status_code=400, detail=result["error"])
    return result

@app.post("/monitor")
def monitor_file(
    path: str = Form(...),
    domain: str = Form("General")
):
    if not os.path.exists(path):
        raise HTTPException(status_code=400, detail="File path does not exist")
    
    # Start watching - Use lambda to capture domain
    watcher_service.start_watching(path, lambda p: process_file_update(p, domain=domain))
    
    # Return initial data immediately (Read file and parse)
    with open(path, "rb") as f:
        contents = f.read()
    filename = os.path.basename(path)
    result = parser.parse_file(contents, filename)
    result['domain'] = domain
    ai_engine.set_domain(domain)
    
    return result

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            await websocket.receive_text() # Keep connection open
    except WebSocketDisconnect:
        manager.disconnect(websocket)

@app.post("/query")
def query_data(question: str = Query(...)):
    print(f"[DEBUG] Received question: {question}")
    response_text = ai_engine.ask(question, parser.df)
    print(f"[DEBUG] AI Response: {response_text[:100]}...")
    return {
        "answer": response_text,
        "type": "text"
    }

@app.post("/analyze")
def analyze_data():
    import json
    response_text = ai_engine.generate_detailed_analysis(parser.df)
    try:
        if isinstance(response_text, dict) and "error" in response_text:
            return response_text
        return json.loads(response_text)
    except Exception:
        # Fallback if json parse fails
        return {
            "insights": ["Could not parse AI insights."],
            "actions": ["Please try again."],
            "story": response_text
        }

@app.post("/explain")
def explain_metric(metric: str):
    explanation = ai_engine.explain_metric(metric, parser.df)
    return {"explanation": explanation}

if __name__ == "__main__":
    import uvicorn
    # Important: accessing 'loop' global might require careful startup if running via uvicorn CLI vs python main.py
    # But since we initialize loop at module level, it should be the one used if we use asyncio.run or similar.
    # However, uvicorn has its own loop.
    # The 'loop' variable capture above works best if we are inside the running loop.
    # We will wrap the capture in a startup event to be safe.
    uvicorn.run(app, host="0.0.0.0", port=8000)
