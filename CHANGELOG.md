# Changelog

## [1.0.0] - 2026-01-18

### Refactor
- **Frontend Architecture**: Split monolithic `App.jsx` into `WordButton`, `SentenceCard`, and `FeatureModal` components.
- **API Service**: Created `frontend/src/services/api.js` with centralized Axios instance, automatic Firebase token injection, and standardized error handling.
- **Backend Response**: Standardized all API responses to `{ ok: true, data: ... }` format.
- **Global Error Handling**: implementation of `exception_handler` in `main.py` to ensure all errors follow the standardized JSON format.
- **Clean Code**: Removed unused variables, legacy comments, and duplicate logic in frontend and backend.

### Security
- **Auth Enforcement**: All API calls from frontend now automatically attach Firebase ID tokens via interceptor.
- **Standardized Errors**: Replaced sensitive stack traces with generic error messages in API responses.
- **Validation**: Added file extension validation (`AUDIO_VIDEO_EXTS`) in `audio.py`.
- **SSRF Protection**: Backend validates file types strictly before processing.

### Performance
- **Build**: Verified production build success with `npm run build`.

### Removed
- Deleted unused backend test scripts (`test_*.py`, `reproduce_*.py`), temporary audio files, and postman collections.
