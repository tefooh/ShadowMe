import os
import logging
from groq import Groq
from fastapi import HTTPException

logger = logging.getLogger(__name__)

def transcribe_audio(file_path: str) -> str:
    """
    Transcribes audio using the Groq Whisper model.
    """
    try:
        api_key = os.getenv("GROQ_API_KEY")
        if not api_key:
            logger.error("GROQ_API_KEY not found in environment variables")
            raise HTTPException(status_code=500, detail="Server configuration error: Missing API key")

        # Increase timeout to 5 minutes (300 seconds) for large files
        client = Groq(api_key=api_key, timeout=300.0)
        
        logger.info(f"Starting transcription for file: {file_path}")
        
        with open(file_path, "rb") as file:
            transcription = client.audio.transcriptions.create(
              file=(os.path.basename(file_path), file.read()),
              model="whisper-large-v3-turbo",
              temperature=0,
              response_format="verbose_json",
            )
            
        logger.info(f"Transcription raw response: {transcription}")
        logger.info("Transcription completed successfully")
        return transcription.text

    except Exception as e:
        logger.error(f"Groq Whisper transcription failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Transcription failed: {str(e)}")
