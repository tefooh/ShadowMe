import logging
import os
import platform
from pathlib import Path
from typing import Optional

logger = logging.getLogger(__name__)

def _configure_tesseract_path():
    """
    Automatically detect and configure Tesseract OCR path on Windows.
    Checks common installation locations.
    """
    # Only auto-configure on Windows
    if platform.system() != "Windows":
        return
    
    try:
        import pytesseract
        
        # Check if tesseract is already in PATH
        try:
            pytesseract.get_tesseract_version()
            logger.info("Tesseract found in PATH")
            return
        except Exception:
            pass
        
        # Common Tesseract installation paths on Windows
        common_paths = [
            r"C:\Program Files\Tesseract-OCR\tesseract.exe",
            r"C:\Program Files (x86)\Tesseract-OCR\tesseract.exe",
            r"C:\Tesseract-OCR\tesseract.exe",
            os.path.expanduser(r"~\AppData\Local\Tesseract-OCR\tesseract.exe"),
        ]
        
        # Try to find tesseract.exe
        for path in common_paths:
            if os.path.exists(path):
                pytesseract.pytesseract.tesseract_cmd = path
                logger.info(f"Tesseract configured at: {path}")
                return
        
        logger.warning("Tesseract not found in common Windows installation paths")
    except Exception as e:
        logger.error(f"Error configuring Tesseract path: {e}")

def extract_text_from_image(file_path: str) -> str:
    """
    Extract text from image using OCR (pytesseract).
    Supports jpg, png, and other common image formats.
    """
    try:
        import pytesseract
        from PIL import Image
    except ImportError as e:
        logger.error(f"OCR dependencies not installed: {e}")
        raise RuntimeError(
            "OCR functionality is not available. Please install pytesseract and Pillow: "
            "pip install pytesseract Pillow"
        )
    
    # Configure Tesseract path on Windows
    _configure_tesseract_path()
    
    try:
        # Verify Tesseract is accessible
        try:
            pytesseract.get_tesseract_version()
        except pytesseract.pytesseract.TesseractNotFoundError:
            raise RuntimeError(
                "Tesseract OCR is not installed or not found in PATH. "
                "Please install Tesseract OCR:\n"
                "1. Download from: https://github.com/UB-Mannheim/tesseract/wiki\n"
                "2. Install to: C:\\Program Files\\Tesseract-OCR\n"
                "3. Add to PATH or the application will auto-detect it"
            )
        
        # Open image
        image = Image.open(file_path)
        
        # Perform OCR
        text = pytesseract.image_to_string(image)
        
        if not text.strip():
            logger.warning(f"No text extracted from image: {file_path}")
            return ""
        
        logger.info(f"Extracted {len(text)} characters from image via OCR")
        return text.strip()
    except RuntimeError:
        # Re-raise RuntimeError with our custom messages
        raise
    except Exception as e:
        logger.error(f"Failed to extract text from image: {e}")
        error_msg = str(e).lower()
        
        if "tesseract" in error_msg or "not installed" in error_msg:
            raise RuntimeError(
                f"Tesseract OCR error: {str(e)}. "
                "Please install Tesseract OCR from: https://github.com/UB-Mannheim/tesseract/wiki"
            )
        else:
            raise RuntimeError(f"Could not extract text from image: {str(e)}")
