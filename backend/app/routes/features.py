from fastapi import APIRouter, Depends
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
from app.services import gemini_service
from app.utils.auth import verify_firebase_token

router = APIRouter()

class FeaturesRequest(BaseModel):
    word: str
    sentence: Optional[str] = None
    language: Optional[str] = "en"

@router.post("/features")
async def get_features(req: FeaturesRequest, uid: str = Depends(verify_firebase_token)):
    # Output: meaning, synonyms, example, POS, etc.
    # We return the JSON from Gemini
    return gemini_service.extract_features(req.word, req.sentence, req.language)
