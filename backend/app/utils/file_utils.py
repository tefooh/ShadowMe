import shutil
import tempfile
from pathlib import Path
from fastapi import UploadFile

def save_upload_file(upload_file: UploadFile) -> str:
    try:
        suffix = Path(upload_file.filename).suffix or '.tmp'
        with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
            shutil.copyfileobj(upload_file.file, tmp)
            return tmp.name
    except Exception as e:
        raise RuntimeError(f"Failed to save upload: {e}")

def delete_file(path: str):
    try:
        Path(path).unlink(missing_ok=True)
    except Exception:
        pass
