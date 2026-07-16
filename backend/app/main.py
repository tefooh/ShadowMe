from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, HTMLResponse
from dotenv import load_dotenv
import os
import logging
from pathlib import Path

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Load environment variables
logger.info("Loading environment variables...")
load_dotenv()

logger.info("Importing route modules...")
from app.routes import segment, features, youtube, gemini, flashcards, audio, tts, assessment, users

app = FastAPI(title="ShadowMe MVP Backend")

# Define static directory
static_dir = Path(__file__).resolve().parent.parent / "static"

from fastapi import Request, status
from fastapi.responses import JSONResponse

@app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException):
    return JSONResponse(
        status_code=exc.status_code,
        content={"ok": False, "error": exc.detail},
    )

# Startup event
@app.on_event("startup")
async def startup_event():
    logger.info("=" * 60)
    logger.info("🚀 ShadowMe MVP Backend Starting...")
    logger.info("=" * 60)
    logger.info("Configuring CORS middleware...")

# Shutdown event
@app.on_event("shutdown")
async def shutdown_event():
    logger.info("👋 ShadowMe MVP Backend Shutting down...")

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
logger.info("CORS middleware configured")

# Include API Routers
logger.info("Registering route handlers...")
app.include_router(segment.router, tags=["Segmentation"])
app.include_router(features.router, tags=["Features"])
app.include_router(youtube.router, tags=["YouTube"])
app.include_router(gemini.router, tags=["Gemini"])
app.include_router(flashcards.router, tags=["Flashcards"])
app.include_router(audio.router, tags=["Audio"])
app.include_router(tts.router, tags=["TTS"])
app.include_router(assessment.router, tags=["Assessment"])
app.include_router(users.router, tags=["Users"])
logger.info("All routes registered successfully")

# Mount static assets first
if static_dir.exists():
    if (static_dir / "assets").exists():
        logger.info(f"Mounting static assets from {static_dir / 'assets'}")
        app.mount("/assets", StaticFiles(directory=static_dir / "assets"), name="static_assets")
    
    # FREE LOCAL STORAGE: Mount the data directory
    data_dir = static_dir / "shadowme_data"
    data_dir.mkdir(parents=True, exist_ok=True)
    logger.info(f"Mounting free local storage from {data_dir}")
    app.mount("/assets/shadowme_data", StaticFiles(directory=data_dir), name="local_storage")
    
    logger.info("✅ Static assets and local storage mounted")

# Health check route
@app.get("/health")
def health_check():
    return {"status": "ok", "message": "Backend is running"}

# Serve frontend at root - this must come AFTER all API routes
@app.get("/", response_class=HTMLResponse)
async def read_root_index():
    index_path = static_dir / "index.html"
    if index_path.exists():
        return HTMLResponse(content=index_path.read_text("utf-8"), status_code=200)
    return HTMLResponse(content="<h1>Backend Running</h1><p>Frontend not built. Run 'npm run build'</p>", status_code=200)

# Serve frontend for all other routes (SPA) - this must come AFTER all API routes
@app.get("/{full_path:path}", response_class=HTMLResponse)
async def read_root(full_path: str):
    # API routes are already handled above.
    # Static assets are handled by the mount above.
    # Everything else serves the index.html for React Router.
    index_path = static_dir / "index.html"
    if index_path.exists():
        return HTMLResponse(content=index_path.read_text("utf-8"), status_code=200)
    return HTMLResponse(content="<h1>Backend Running</h1><p>Frontend not built. Run 'npm run build'</p>", status_code=200)

logger.info("✅ Backend initialization complete - Ready to accept requests!")
