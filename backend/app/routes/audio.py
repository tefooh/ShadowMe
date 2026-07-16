from fastapi import APIRouter, Depends, UploadFile, File, Form, HTTPException
from pydantic import BaseModel
from typing import Optional
import base64
import logging
from pathlib import Path
from app.services import whisper_service
from app.services import document_service
from app.services import ocr_service
from app.utils import file_utils
from app.utils.auth import verify_firebase_token
import tempfile
import os
from app.utils.responses import success

router = APIRouter()
logger = logging.getLogger(__name__)

class AudioBase64Request(BaseModel):
    audio_base64: str

# Supported file extensions by category
AUDIO_VIDEO_EXTS = {'.mp3', '.mp4', '.wav', '.m4a', '.ogg', '.webm', '.flac', '.aac'}
IMAGE_EXTS = {'.jpg', '.jpeg', '.png', '.bmp', '.tiff', '.gif', '.webp'}
PDF_EXTS = {'.pdf'}
DOCX_EXTS = {'.docx'}
PPTX_EXTS = {'.pptx'}

@router.post("/audio/transcribe")
async def transcribe_audio(
    file: Optional[UploadFile] = File(None),
    audio_base64: Optional[str] = Form(None),
    uid: str = Depends(verify_firebase_token)
):
    tmp_path = None
    try:
        # Save the uploaded file
        if file:
            tmp_path = file_utils.save_upload_file(file)
            file_ext = Path(file.filename).suffix.lower()
        elif audio_base64:
            # Decode base64
            try:
                # Remove header if present (e.g. "data:audio/mp3;base64,...")
                if "," in audio_base64:
                    audio_base64 = audio_base64.split(",")[1]
                data = base64.b64decode(audio_base64)
                with tempfile.NamedTemporaryFile(delete=False, suffix=".mp3") as tmp:
                    tmp.write(data)
                    tmp_path = tmp.name
                file_ext = ".mp3"
            except Exception as e:
                raise HTTPException(status_code=400, detail=f"Invalid base64: {e}")
        else:
            raise HTTPException(status_code=400, detail="No file provided. Please upload a file.")

        logger.info(f"Processing file with extension: {file_ext}")

        # Route to appropriate extraction service based on file type
        transcript = None
        
        if file_ext in AUDIO_VIDEO_EXTS:
            # Audio/Video: Whisper
            logger.info(f"Transcribing audio/video file: {file_ext}")
            transcript = whisper_service.transcribe_audio(tmp_path)
            
        elif file_ext in IMAGE_EXTS:
            # Image: Use OCR
            logger.info(f"Extracting text from image via OCR: {file_ext}")
            transcript = ocr_service.extract_text_from_image(tmp_path)
            if not transcript.strip():
                raise HTTPException(
                    status_code=400,
                    detail="No text found in the image. Please make sure the image contains readable text."
                )
            
        elif file_ext in PDF_EXTS:
            # PDF: Use PDF extraction
            logger.info(f"Extracting text from PDF: {file_ext}")
            transcript = document_service.extract_text_from_pdf(tmp_path)
            
        elif file_ext in DOCX_EXTS:
            # Word document: Use docx extraction
            logger.info(f"Extracting text from Word document: {file_ext}")
            transcript = document_service.extract_text_from_docx(tmp_path)
            
        elif file_ext in PPTX_EXTS:
            # PowerPoint: Use pptx extraction
            logger.info(f"Extracting text from PowerPoint: {file_ext}")
            transcript = document_service.extract_text_from_pptx(tmp_path)
            
        else:
            # Unsupported format
            raise HTTPException(
                status_code=400,
                detail=f"Unsupported file format: {file_ext}. Supported formats: audio/video (mp3, mp4, wav), images (jpg, png), PDF, Word (.docx), PowerPoint (.pptx)."
            )

        if not transcript or not transcript.strip():
            raise HTTPException(
                status_code=400,
                detail="Could not extract any text from the file. Please check the file content and try again."
            )

        logger.info(f"Successfully extracted {len(transcript)} characters from {file_ext} file")
        return success({"transcript": transcript})

    except HTTPException:
        # Re-raise HTTP exceptions
        raise
    except Exception as e:
        logger.error(f"Transcription failed: {e}")
        raise HTTPException(
            status_code=500,
            detail=f"We encountered an issue processing your file: {str(e)}. Please try a different file or contact support."
        )
    finally:
        if tmp_path:
            file_utils.delete_file(tmp_path)

@router.post("/audio/upload")
async def upload_audio(
    file: UploadFile = File(...),
    uid: str = Depends(verify_firebase_token)
):
    try:
        # Principles 5, 7, 8: Storage, Exact Paths, Security
        import uuid
        import datetime
        from app.services import firebase_service
        
        ext = Path(file.filename).suffix or ".webm"
        timestamp = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
        filename = f"recording_{timestamp}_{uuid.uuid4().hex[:8]}{ext}"
        
        # Following Principle 7 structure (adjusted for general recordings if no jobId)
        storage_path = f"users/{uid}/recordings/{filename}"
        
        # Read file content
        content = await file.read()
        
        # Upload to Firebase Storage
        firebase_service.upload_file(uid, storage_path, content, content_type=file.content_type)
        
        # Return the storage path. The frontend can use this to request a signed URL if needed,
        # or we return a temporary signed URL now.
        signed_url = firebase_service.get_signed_url(storage_path)
        
        return success({
            "url": signed_url or storage_path,
            "path": storage_path
        })
        
    except Exception as e:
        logger.error(f"Upload failed: {e}")
        raise HTTPException(status_code=500, detail=f"Upload failed: {str(e)}")
