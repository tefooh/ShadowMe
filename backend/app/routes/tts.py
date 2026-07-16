from fastapi import APIRouter, HTTPException
from fastapi.responses import FileResponse
import tempfile
import os
import logging

router = APIRouter()
logger = logging.getLogger(__name__)

@router.get("/tts")
def tts(text: str, accent: str = 'american'):
    try:
        from gtts import gTTS
    except ImportError:
        logger.error("gTTS not installed")
        raise HTTPException(status_code=500, detail="Text-to-speech service is not available. Please contact support.")

    tld_map = {
        'american': 'com',
        'us': 'com',
        'british': 'co.uk',
        'uk': 'co.uk',
    }
    tld = tld_map.get((accent or 'american').lower(), 'com')
    
    tmp_path = None
    try:
        # Create a temp file that persists just long enough to be read
        # In Windows, NamedTemporaryFile with delete=False is safer for re-opening
        tmp = tempfile.NamedTemporaryFile(delete=False, suffix='.mp3')
        tmp.close()
        tmp_path = tmp.name
        
        logger.info(f"Generating TTS for text: {text[:50]}... with accent: {accent}")
        tts_obj = gTTS(text=text, lang='en', tld=tld)
        tts_obj.save(tmp_path)
        
        logger.info(f"TTS audio generated successfully at {tmp_path}")
        return FileResponse(tmp_path, media_type='audio/mpeg', filename='tts.mp3')
    except Exception as e:
        logger.error(f"TTS generation failed: {e}")
        # Clean up temp file if it was created
        if tmp_path and os.path.exists(tmp_path):
            try:
                os.unlink(tmp_path)
            except:
                pass
        raise HTTPException(
            status_code=500, 
            detail="We couldn't generate the audio right now. This might be a temporary issue with the text-to-speech service. Please try again in a moment."
        )
