import firebase_admin
from firebase_admin import firestore, storage
from typing import List, Dict, Any, Optional
import uuid
import logging
import datetime
import os
import json
from pathlib import Path

logger = logging.getLogger(__name__)

# ============================================
# STORAGE CONFIGURATION (Principle 5 Alternative)
# ============================================
STORAGE_TYPE = os.getenv("STORAGE_TYPE", "firebase").lower() # firebase or local
LOCAL_STORAGE_DIR = os.getenv("LOCAL_STORAGE_DIR", "static/shadowme_data")

def get_db():
    """Get Firestore database client."""
    try:
        return firestore.client()
    except Exception as e:
        logger.debug(f"Firestore not initialized: {e}")
        return None

def get_bucket():
    """Get Cloud Storage bucket."""
    if STORAGE_TYPE == "local": return None
    try:
        return storage.bucket()
    except Exception as e:
        logger.debug(f"Storage not initialized: {e}")
        return None

# ============================================
# FIRESTORE: USER PROFILES
# ============================================

def create_user_profile(uid: str, user_data: Dict[str, Any]) -> bool:
    """
    Principle 11: Store only createdAt and settings in user document.
    Path: users/{uid}
    """
    db = get_db()
    if not db:
        logger.warning(f"[MOCK] create_user_profile for {uid}")
        return True
    
    try:
        essential_data = {
            "uid": uid,
            "email": user_data.get("email"),
            "displayName": user_data.get("displayName"),
            "photoURL": user_data.get("photoURL"),
            "createdAt": user_data.get("createdAt") or datetime.datetime.utcnow(),
            "updatedAt": datetime.datetime.utcnow(),
            "settings": user_data.get("settings", {
                "native_language": "ar",
                "accent_target": "us",
                "level": "intermediate"
            })
        }
        
        db.collection("users").document(uid).set(essential_data, merge=True)
        return True
    except Exception as e:
        logger.error(f"Firestore error in create_user_profile: {e}")
        return False

# ============================================
# FIRESTORE: FLASHCARDS
# ============================================

def add_flashcard(uid: str, card_data: Dict[str, Any]) -> str:
    db = get_db()
    card_id = str(uuid.uuid4())
    if not db: return card_id

    try:
        essential_card = {
            "id": card_id,
            "front": card_data.get("word") or card_data.get("front"),
            "back": card_data.get("definition") or card_data.get("back"),
            "example": card_data.get("example"),
            "createdAt": datetime.datetime.utcnow(),
            "source": card_data.get("source", "manual")
        }
        db.collection("users").document(uid).collection("flashcards").document(card_id).set(essential_card)
        return card_id
    except Exception as e:
        raise e

def get_flashcards(uid: str) -> List[Dict[str, Any]]:
    db = get_db()
    if not db: return []
    try:
        docs = db.collection("users").document(uid).collection("flashcards").stream()
        return [doc.to_dict() for doc in docs]
    except Exception: return []

def delete_flashcard(uid: str, card_id: str) -> bool:
    db = get_db()
    if not db: return True
    try:
        db.collection("users").document(uid).collection("flashcards").document(card_id).delete()
        return True
    except Exception: return False

# ============================================
# FIRESTORE: JOBS (METADATA ONLY)
# ============================================

def create_job(uid: str, job_type: str, status: str = "pending") -> str:
    db = get_db()
    job_id = str(uuid.uuid4())
    if not db: return job_id

    try:
        job_metadata = {
            "id": job_id,
            "type": job_type,
            "status": status,
            "progress": 0,
            "createdAt": datetime.datetime.utcnow(),
            "storageBasePath": f"users/{uid}/jobs/{job_id}",
            "transcriptUrl": None,
            "segmentsUrl": None
        }
        db.collection("users").document(uid).collection("jobs").document(job_id).set(job_metadata)
        return job_id
    except Exception as e:
        return job_id

def update_job(uid: str, job_id: str, updates: Dict[str, Any]):
    db = get_db()
    if not db: return
    try:
        db.collection("users").document(uid).collection("jobs").document(job_id).update(updates)
    except Exception: pass

# ============================================
# STORAGE: LARGE FILES (Supports Firebase or Local)
# ============================================

def upload_file(uid: str, path: str, content: Any, content_type: str = "application/json"):
    """
    Principle 5: Large files go to Storage (Cloud or Local).
    """
    if STORAGE_TYPE == "local":
        return _upload_local(path, content)
    
    bucket = get_bucket()
    if not bucket: return None

    try:
        blob = bucket.blob(path)
        if isinstance(content, (dict, list)):
            blob.upload_from_string(json.dumps(content), content_type=content_type)
        elif isinstance(content, bytes):
            blob.upload_from_string(content, content_type=content_type)
        else:
            blob.upload_from_string(str(content), content_type=content_type)
        return path
    except Exception as e:
        logger.error(f"Cloud Storage error: {e}")
        return None

def _upload_local(path_str: str, content: Any):
    """Saves file to local filesystem (Free)."""
    try:
        # Construct local path: backend/static/shadowme_data/users/{uid}/...
        full_path = Path(LOCAL_STORAGE_DIR) / path_str
        full_path.parent.mkdir(parents=True, exist_ok=True)
        
        if isinstance(content, (dict, list)):
            full_path.write_text(json.dumps(content, indent=2))
        elif isinstance(content, bytes):
            full_path.write_bytes(content)
        else:
            full_path.write_text(str(content))
            
        logger.info(f"✅ Locally stored: {full_path}")
        # Return path relative to the static assets mount
        return f"/assets/shadowme_data/{path_str}"
    except Exception as e:
        logger.error(f"Local storage error: {e}")
        return None

def get_signed_url(path: str, expiration: int = 3600):
    if STORAGE_TYPE == "local":
        # For local, the 'path' returned by upload_file is already the accessible URL
        return path if path.startswith("/assets") else f"/assets/shadowme_data/{path}"
        
    bucket = get_bucket()
    if not bucket: return None
    try:
        blob = bucket.blob(path)
        return blob.generate_signed_url(expiration=datetime.timedelta(seconds=expiration), method="GET")
    except Exception: return None

# ============================================
# CLEANUP POLICY
# ============================================

def cleanup_old_jobs(uid: str, days_old: int = 7):
    db = get_db()
    if not db: return
    cutoff = datetime.datetime.utcnow() - datetime.timedelta(days=days_old)
    
    try:
        jobs_ref = db.collection("users").document(uid).collection("jobs")
        old_jobs = jobs_ref.where("createdAt", "<", cutoff).stream()
        
        for doc in old_jobs:
            job = doc.to_dict()
            job_id = job.get("id")
            base_path = job.get("storageBasePath")
            
            if STORAGE_TYPE == "local" and base_path:
                import shutil
                local_dir = Path(LOCAL_STORAGE_DIR) / base_path
                if local_dir.exists(): shutil.rmtree(local_dir)
            
            elif base_path:
                bucket = get_bucket()
                if bucket:
                    blobs = bucket.list_blobs(prefix=base_path)
                    for b in blobs: b.delete()
            
            jobs_ref.document(job_id).delete()
            logger.info(f"Cleaned up job {job_id}")
    except Exception as e:
        logger.error(f"Cleanup error: {e}")
