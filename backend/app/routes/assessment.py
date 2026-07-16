from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from pydantic import BaseModel
from typing import List
import shutil
import tempfile
import os
from rapidfuzz import fuzz
import difflib
from app.services import gemini_service
from app.services import whisper_service

router = APIRouter()

class AssessmentResponse(BaseModel):
    score: float
    feedback: str
    diff: List[dict]
    user_transcript: str

@router.post("/assess", response_model=AssessmentResponse)
async def assess(
    user_audio: UploadFile = File(...),
    target_text: str = Form(...),
):
    tmp_path = None
    try:
        # 1. Save audio
        suffix = os.path.splitext(user_audio.filename)[1] or '.wav'
        with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
            shutil.copyfileobj(user_audio.file, tmp)
            tmp_path = tmp.name
            
        # 2. Transcribe
        # 2. Transcribe
        # 2. Transcribe
        try:
            file_size = os.path.getsize(tmp_path)
            print(f"[DEBUG] Audio file size: {file_size} bytes")
            
            user_text = whisper_service.transcribe_audio(tmp_path)
            print(f"[DEBUG] Transcription result: '{user_text}'")
            
            if not user_text:
                print("[WARN] Transcription returned empty string")
                raise ValueError("Empty transcription")
        except Exception as e:
            print(f"[ERROR] Transcription failed: {e}")
            # Fallback for testing if whisper fails or returns empty
            user_text = ""
            
        if not user_text:
             return AssessmentResponse(
                score=0.0,
                feedback="We couldn't hear you clearly. Please try again.",
                diff=[],
                user_transcript=""
            )
        
        # 3. Compare
        score = fuzz.ratio(target_text.lower(), user_text.lower())
        
        target_words = target_text.lower().split()
        user_words = user_text.lower().split()
        
        diff = []
        matcher = difflib.SequenceMatcher(None, target_words, user_words)
        
        # Similarity threshold for accepting words as correct (80%)
        SIMILARITY_THRESHOLD = 80
        
        for tag, i1, i2, j1, j2 in matcher.get_opcodes():
            if tag == 'equal':
                for w in target_words[i1:i2]:
                    diff.append({"word": w, "status": "correct"})
            elif tag == 'replace':
                # Check similarity for replaced words
                target_chunk = target_words[i1:i2]
                user_chunk = user_words[j1:j2]
                
                for idx, target_word in enumerate(target_chunk):
                    # Try to find a similar word in the user chunk
                    best_match_score = 0
                    if idx < len(user_chunk):
                        # Compare with corresponding position
                        best_match_score = fuzz.ratio(target_word, user_chunk[idx])
                    
                    # Also check other words in the chunk for best match
                    for user_word in user_chunk:
                        score = fuzz.ratio(target_word, user_word)
                        if score > best_match_score:
                            best_match_score = score
                    
                    # Accept if similarity is above threshold
                    if best_match_score >= SIMILARITY_THRESHOLD:
                        diff.append({"word": target_word, "status": "correct"})
                    else:
                        diff.append({"word": target_word, "status": "wrong"})
            elif tag == 'delete':
                for w in target_words[i1:i2]:
                    diff.append({"word": w, "status": "missing"})
        
        # 4. Coaching
        diff_summary = ", ".join([f"{d['word']} ({d['status']})" for d in diff if d['status'] != 'correct'])
        # We can reuse gemini service for coaching if we add a method, or just do it here.
        # Let's add a quick method to gemini_service or just call generic generate if available.
        # For now, I'll put the prompt here to save time, or better, add to gemini_service.
        
        feedback = "Keep practicing!"
        try:
            # Quick hack: use the private _get_model from gemini_service if possible or re-init
            # Better: add generate_coaching to gemini_service
            from app.services import gemini_service
            feedback = gemini_service.generate_coaching(target_text, user_text, diff_summary)
        except Exception as e:
            print(f"[ERROR] Feedback generation failed: {e}")
            pass

        return AssessmentResponse(
            score=float(score),
            feedback=feedback,
            diff=diff,
            user_transcript=user_text
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Assessment failed: {e}")
    finally:
        if tmp_path and os.path.exists(tmp_path):
            os.unlink(tmp_path)
