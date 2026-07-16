# Security Implementation Notes

## Authentication
- **Firebase Auth**: Used as the primary identity provider.
- **Token Verification**: ALL sensitive backend routes are protected using `verify_firebase_token` dependency.
- **Frontend Interceptor**: A dedicated Axios interceptor automatically injects the `Authorization: Bearer <token>` header for every request to the backend.

## API Security
- **Standardized Responses**: All successful responses return `{ ok: true, data: ... }`. All failures return `{ ok: false, error: "..." }`. usage of `HTTPException` is caught globally to enforce this format.
- **Input Validation**:
    - File uploads in `process_audio` are validated against a strict allowlist (`AUDIO_VIDEO_EXTS`).
    - Input schemas (Pydantic) are used in `users.py` and `youtube.py` to strip unknown fields.
- **Rate Limiting**: (Recommended) Production deployment should enable `SlowAPI` or Nginx-level rate limiting.

## File Storage
- **Structure**: Files are stored in Firebase Storage under strict paths: `users/{uid}/...`.
- **Cleanup**: Temporary files created during processing are deleted immediately in `finally` blocks.

## Recommendations for Production
1.  **CORS**: Update `allow_origins` in `main.py` to restricted domains (e.g. `https://your-domain.com`) instead of `*`.
2.  **Rate Limiting**: Install `slowapi` to prevent abuse on `/audio/transcribe` and `/youtube/transcript`.
3.  **Secrets**: Ensure `.env` is not committed to version control.
