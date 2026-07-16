from fastapi import APIRouter, Depends
from pydantic import BaseModel
from typing import List, Optional
from app.services import firebase_service
from app.utils.auth import verify_firebase_token
import re

router = APIRouter()

class WordToken(BaseModel):
    word: str
    index: int
    start: Optional[float] = None
    end: Optional[float] = None

class Sentence(BaseModel):
    text: str
    words: List[WordToken]
    start: Optional[float] = None
    end: Optional[float] = None

class TranscriptResponse(BaseModel):
    sentences: List[Sentence]
    full_text: str
    language: Optional[str] = "en"

class SegmentRequest(BaseModel):
    text: str

@router.post("/segment", response_model=TranscriptResponse)
async def segment_text(req: SegmentRequest, uid: str = Depends(verify_firebase_token)):
    # 1. Create Job Metadata (Principle 13)
    job_id = firebase_service.create_job(uid, job_type="text", status="processing")
    
    # 2. Process data
    text = req.text
    sentence_delim = re.compile(r"(?<=[.!?]) +")
    sentences_raw = [s.strip() for s in sentence_delim.split(text) if s.strip()]
    
    sentences: List[Sentence] = []
    global_index = 0
    for s in sentences_raw:
        words_raw = [w for w in re.findall(r"\b\w+\b", s)]
        words = []
        for w in words_raw:
            words.append(WordToken(word=w, index=global_index))
            global_index += 1
        sentences.append(Sentence(text=s, words=words))
        
    result = TranscriptResponse(sentences=sentences, full_text=text)
    
    # 3. Upload to Storage (Principle 5 & 7)
    storage_path = f"users/{uid}/jobs/{job_id}/segments.json"
    firebase_service.upload_file(uid, storage_path, result.dict())
    
    # 4. Update Job Metadata
    firebase_service.update_job(uid, job_id, {
        "status": "completed",
        "progress": 100,
        "segmentsUrl": storage_path
    })
    
    return result
