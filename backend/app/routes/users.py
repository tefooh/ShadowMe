from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import Optional, List, Dict
from app.services import firebase_service
from app.utils.auth import verify_firebase_token
from app.utils.responses import success
import datetime

router = APIRouter()

class UserProfileRequest(BaseModel):
    # Principle 10: We still accept data, but we use UID from TOKEN.
    email: Optional[str] = None
    displayName: Optional[str] = None
    photoURL: Optional[str] = None
    settings: Optional[Dict] = None

@router.post("/users/profile")
async def create_or_update_profile(req: UserProfileRequest, uid: str = Depends(verify_firebase_token)):
    """
    Principle 11: Store only createdAt and settings in user document.
    """
    user_data = {
        "email": req.email,
        "displayName": req.displayName,
        "photoURL": req.photoURL,
        "settings": req.settings,
        "createdAt": datetime.datetime.utcnow()
    }
    
    try:
        result = firebase_service.create_user_profile(uid, user_data)
        if result:
            return success({"status": "success", "message": "User profile synced"})
        else:
            raise HTTPException(status_code=500, detail="Failed to sync user profile")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/users/profile")
async def get_my_profile(uid: str = Depends(verify_firebase_token)):
    """Get the profile of the current authenticated user."""
    db = firebase_service.get_db()
    if not db:
        return success({"uid": uid, "mock": True})
    
    try:
        user_doc = db.collection("users").document(uid).get()
        if user_doc.exists:
            return success(user_doc.to_dict())
        else:
            raise HTTPException(status_code=404, detail="User profile not found")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
