from typing import Any, Dict, Optional
from fastapi.responses import JSONResponse

def success(data: Any = None) -> Dict[str, Any]:
    """Return a standard success response"""
    return {"ok": True, "data": data}

def failure(error: str, status_code: int = 400) -> JSONResponse:
    """Return a standard failure response"""
    return JSONResponse(status_code=status_code, content={"ok": False, "error": error})
