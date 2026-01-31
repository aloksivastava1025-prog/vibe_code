from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from .. import models, auth, database
from pydantic import BaseModel
from typing import List

router = APIRouter(
    prefix="/workspaces",
    tags=["workspaces"],
)

class WorkspaceCreate(BaseModel):
    name: str

class WorkspaceOut(BaseModel):
    id: int
    name: str
    role: str

@router.post("/", response_model=WorkspaceOut)
def create_workspace(
    ws: WorkspaceCreate,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(database.get_db)
):
    # Create Workspace
    new_ws = models.Workspace(name=ws.name, owner_id=current_user.id)
    db.add(new_ws)
    db.commit()
    db.refresh(new_ws)
    
    # Add owner as admin member
    membership = models.WorkspaceMember(workspace_id=new_ws.id, user_id=current_user.id, role="admin")
    db.add(membership)
    db.commit()
    
    return {"id": new_ws.id, "name": new_ws.name, "role": "admin"}

@router.get("/", response_model=List[WorkspaceOut])
def get_my_workspaces(
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(database.get_db)
):
    # Get all memberships
    memberships = db.query(models.WorkspaceMember).filter(models.WorkspaceMember.user_id == current_user.id).all()
    
    results = []
    for m in memberships:
        results.append({
            "id": m.workspace.id,
            "name": m.workspace.name,
            "role": m.role
        })
    return results

class InviteMember(BaseModel):
    email: str

@router.post("/{workspace_id}/invite")
def invite_member(
    workspace_id: int,
    invite: InviteMember,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(database.get_db)
):
    # Check if user is admin of workspace
    membership = db.query(models.WorkspaceMember).filter(
        models.WorkspaceMember.workspace_id == workspace_id,
        models.WorkspaceMember.user_id == current_user.id,
        models.WorkspaceMember.role == "admin"
    ).first()
    
    if not membership:
        raise HTTPException(status_code=403, detail="Not authorized to invite members")
    
    # Find user to invite
    target_user = db.query(models.User).filter(models.User.email == invite.email).first()
    if not target_user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Check if already member
    existing = db.query(models.WorkspaceMember).filter(
        models.WorkspaceMember.workspace_id == workspace_id,
        models.WorkspaceMember.user_id == target_user.id
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="User already in workspace")
    
    # Add member
    new_member = models.WorkspaceMember(workspace_id=workspace_id, user_id=target_user.id, role="member")
    db.add(new_member)
    db.commit()
    
    return {"message": "Member invited"}
