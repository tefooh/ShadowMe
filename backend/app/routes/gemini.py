from fastapi import APIRouter, Depends
from pydantic import BaseModel
from app.services import gemini_service
from app.utils.auth import verify_firebase_token

router = APIRouter()

class CleanRequest(BaseModel):
    text: str

@router.post("/gemini/clean")
async def clean_transcript(req: CleanRequest, uid: str = Depends(verify_firebase_token)):
    return gemini_service.clean_transcript(req.text)
