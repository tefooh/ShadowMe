import logging
from pathlib import Path
from PyPDF2 import PdfReader
from docx import Document
from pptx import Presentation

logger = logging.getLogger(__name__)

def extract_text_from_pdf(file_path: str) -> str:
    """
    Extract text from PDF file using PyPDF2.
    """
    try:
        reader = PdfReader(file_path)
        text_parts = []
        
        for page_num, page in enumerate(reader.pages):
            page_text = page.extract_text()
            if page_text.strip():
                text_parts.append(page_text)
        
        full_text = "\n".join(text_parts)
        logger.info(f"Extracted {len(full_text)} characters from PDF ({len(reader.pages)} pages)")
        return full_text
    except Exception as e:
        logger.error(f"Failed to extract text from PDF: {e}")
        raise RuntimeError(f"Could not extract text from PDF: {str(e)}")

def extract_text_from_docx(file_path: str) -> str:
    """
    Extract text from Word document (.docx) using python-docx.  
    """
    try:
        doc = Document(file_path)
        text_parts = []
        
        for paragraph in doc.paragraphs:
            if paragraph.text.strip():
                text_parts.append(paragraph.text)
        
        # Also extract text from tables
        for table in doc.tables:
            for row in table.rows:
                for cell in row.cells:
                    if cell.text.strip():
                        text_parts.append(cell.text)
        
        full_text = "\n".join(text_parts)
        logger.info(f"Extracted {len(full_text)} characters from Word document")
        return full_text
    except Exception as e:
        logger.error(f"Failed to extract text from Word document: {e}")
        raise RuntimeError(f"Could not extract text from Word document: {str(e)}")

def extract_text_from_pptx(file_path: str) -> str:
    """
    Extract text from PowerPoint (.pptx) using python-pptx.
    """
    try:
        prs = Presentation(file_path)
        text_parts = []
        
        for slide_num, slide in enumerate(prs.slides):
            slide_texts = []
            for shape in slide.shapes:
                if hasattr(shape, "text") and shape.text.strip():
                    slide_texts.append(shape.text)
            
            if slide_texts:
                text_parts.append(f"[Slide {slide_num + 1}]")
                text_parts.extend(slide_texts)
        
        full_text = "\n".join(text_parts)
        logger.info(f"Extracted {len(full_text)} characters from PowerPoint ({len(prs.slides)} slides)")
        return full_text
    except Exception as e:
        logger.error(f"Failed to extract text from PowerPoint: {e}")
        raise RuntimeError(f"Could not extract text from PowerPoint: {str(e)}")
