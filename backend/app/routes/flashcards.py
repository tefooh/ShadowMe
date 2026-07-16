from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel
from typing import List, Optional
import datetime
from app.services import firebase_service, gemini_service
from app.utils.auth import verify_firebase_token

router = APIRouter()

class FlashcardAddRequest(BaseModel):
    front: str
    back: str
    example: Optional[str] = None
    synonyms: Optional[List[str]] = None
    audio: Optional[str] = None
    user_audio: Optional[str] = None

class FlashcardGenerateRequest(BaseModel):
    topic: str
    count: int = 6
    level: str = "A2"

@router.post("/flashcards/add")
async def add_flashcard(req: FlashcardAddRequest, uid: str = Depends(verify_firebase_token)):
    # Principle 10: Extracts uid from token, never trust uid sent from frontend
    data = {
        "front": req.front,
        "back": req.back,
        "example": req.example,
        "synonyms": req.synonyms or [],
        "audio": req.audio,
        "user_audio": req.user_audio
    }
    
    card_id = firebase_service.add_flashcard(uid, data)
    return {"status": "success", "id": card_id}

@router.get("/flashcards")
async def get_flashcards(uid: str = Depends(verify_firebase_token)):
    # Principals 6 & 10: Strict user path and token verification
    return firebase_service.get_flashcards(uid)

@router.delete("/flashcards/{card_id}")
async def delete_flashcard(card_id: str, uid: str = Depends(verify_firebase_token)):
    try:
        firebase_service.delete_flashcard(uid, card_id)
        return {"status": "success", "message": "Flashcard deleted"}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/flashcards/generate")
async def generate_flashcards(req: FlashcardGenerateRequest, token_uid: str = Depends(verify_firebase_token)):
    """
    Generate flashcards using Gemini AI based on topic, count, and CEFR level.
    """
    try:
        flashcards = gemini_service.generate_flashcards(req.topic, req.count, req.level)
        
        # Optionally save them to user's collection
        # For now, just return them (frontend can choose to save individually)
        return flashcards
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Flashcard generation failed: {str(e)}")

@router.get("/flashcards/export")
async def export_flashcards(uid: str = Depends(verify_firebase_token)):
    # Principles 7 & 10: Use exact paths and verified uid
    csv_content = firebase_service.export_flashcards_csv(uid)
    date_str = datetime.datetime.now().strftime("%Y-%m-%d")
    return Response(
        content=csv_content, 
        media_type="text/csv", 
        headers={"Content-Disposition": f"attachment; filename=flashcards_{date_str}.csv"}
    )

@router.get("/export/anki")
async def export_anki(uid: str = Depends(verify_firebase_token)):
    """
    Export flashcards in Anki package format
    """
    try:
        # Get user's flashcards
        flashcards = firebase_service.get_flashcards(uid)
        
        # Create a simple Anki package
        # For MVP, we'll create a basic CSV-like format that Anki can import
        
        import csv
        import io
        
        output = io.StringIO()
        writer = csv.writer(output, delimiter='\t')
        
        for card in flashcards:
            front = card.get("front", "")
            back = card.get("back", "")
            writer.writerow([front, back])
        
        csv_content = output.getvalue()
        
        # Return as downloadable file
        return Response(
            content=csv_content, 
            media_type="text/plain",
            headers={"Content-Disposition": "attachment; filename=shadowme_anki.txt"}
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Export failed: {str(e)}")
