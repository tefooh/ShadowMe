from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from app.services import youtube_service, firebase_service
from app.utils.auth import verify_firebase_token
from app.utils.responses import success

router = APIRouter()

class YouTubeRequest(BaseModel):
    url: str

@router.post("/youtube/transcript")
async def get_youtube_transcript(req: YouTubeRequest, uid: str = Depends(verify_firebase_token)):
    try:
        # 1. Create Job Metadata in Firestore (Principle 13)
        job_id = firebase_service.create_job(uid, job_type="youtube", status="processing")
        
        # 2. Process data
        result = youtube_service.get_transcript_sentences(req.url)
        
        # 3. Upload large data to Storage (Principle 5 & 7)
        storage_path = f"users/{uid}/jobs/{job_id}/transcript.json"
        firebase_service.upload_file(uid, storage_path, result)
        
        # 4. Update Job Metadata
        firebase_service.update_job(uid, job_id, {
            "status": "completed",
            "progress": 100,
            "transcriptUrl": storage_path
        })
        
        # Still return result for immediate UI feedback, but it's now properly backed up
        return success({**result, "job_id": job_id})
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
