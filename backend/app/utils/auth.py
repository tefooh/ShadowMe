import os
from fastapi import HTTPException, Security, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
import firebase_admin
from firebase_admin import auth, credentials

# Initialize Firebase Admin
# Check if we have credentials file or use default (e.g. env vars or gcloud auth)
# For MVP, we'll assume GOOGLE_APPLICATION_CREDENTIALS is set or we mock if missing for dev
import logging
logger = logging.getLogger(__name__)

try:
    if not firebase_admin._apps:
        # Check for service account path in environment
        service_account_path = os.getenv("FIREBASE_ADMIN_SDK_PATH")
        storage_bucket = os.getenv("FIREBASE_STORAGE_BUCKET", "shadowmeai.firebasestorage.app")
        
        if service_account_path and os.path.exists(service_account_path):
            # Initialize with service account file
            cred = credentials.Certificate(service_account_path)
            firebase_admin.initialize_app(cred, {
                'storageBucket': storage_bucket
            })
            logger.info(f"✅ Firebase Admin initialized with service account and bucket: {storage_bucket}")
        else:
            # Don't initialize if no credentials - will use mock mode
            logger.warning("⚠️ Firebase Admin SDK not configured - authentication will use mock mode")
            logger.warning(f"   Set FIREBASE_ADMIN_SDK_PATH in .env to enable Firebase authentication")
except Exception as e:
    logger.error(f"❌ Firebase Admin init failed: {e}")

security = HTTPBearer()

def verify_firebase_token(credentials: HTTPAuthorizationCredentials = Security(security)) -> str:
    """
    Verifies the Firebase ID token and returns the UID.
    """
    token = credentials.credentials
    
    # Check if Firebase Admin is initialized
    if not firebase_admin._apps:
        # Firebase not initialized - use mock mode
        logger.warning("Firebase Admin not initialized - using mock authentication")
        if os.getenv("FIREBASE_AUTH_MOCK", "true").lower() == "true":
            return "mock_user_id"
        else:
            raise HTTPException(
                status_code=503,
                detail="Firebase authentication not configured on server"
            )
    
    try:
        # Verify token with Firebase Admin
        decoded_token = auth.verify_id_token(token)
        return decoded_token["uid"]
    except Exception as e:
        raise HTTPException(
            status_code=401,
            detail=f"Invalid authentication credentials: {e}"
        )
