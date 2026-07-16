# Running the Integrated Application

## Overview

The backend and frontend are now integrated to run on a single port (8000). The FastAPI backend serves the React frontend's static files.

## Quick Start

### 1. Build the Frontend (when you make changes)

```bash
cd frontend_vite
npm run build
```

This builds the frontend and outputs files to `backend/static`.

### 2. Start the Backend

```bash
cd backend
uvicorn app.main:app --reload --port 8000
```

### 3. Access the Application

Open your browser to: **http://localhost:8000**

The frontend will be served from the backend, and all API calls will go to the same origin.

## Development Workflow

### Option 1: Production Mode (Integrated)
- Build frontend: `npm run build` in `frontend_vite` directory
- Start backend: `uvicorn app.main:app --reload --port 8000` in backend directory
- Access at: http://localhost:8000
- **Note**: Rebuild frontend after each change

### Option 2: Development Mode (Separate Servers)
- Start backend: `uvicorn app.main:app --reload --port 8000` in backend directory
- Start frontend dev server: `npm run dev` in `frontend_vite` directory
- Access at: http://localhost:5173
- **Note**: Hot-reloading works, but you need to update API_BASE back to `http://127.0.0.1:8000` in `App.jsx` and `Flashcards.jsx`

## What Changed

1. **Backend (`app/main.py`)**:
   - Added static file serving for `/assets` directory
   - Added catch-all route to serve `index.html` for client-side routing
   - API routes take precedence over static files

2. **Frontend (`vite.config.js`)**:
   - Build output directory changed to `../backend/static`

3. **Frontend API Calls**:
   - `API_BASE` changed from `http://127.0.0.1:8000` to `''` (relative paths)
   - All API calls now use same-origin requests

## Troubleshooting

### Frontend not loading
- Ensure you've run `npm run build` in the `frontend_vite` directory
- Check that `backend/static` directory exists and contains `index.html`

### API calls failing
- Check browser console for CORS errors
- Verify backend is running on port 8000
- Ensure `API_BASE` is set to `''` in both `App.jsx` and `Flashcards.jsx`

### Changes not appearing
- Remember to rebuild the frontend after making changes: `npm run build`
- For development with hot-reloading, use Option 2 above
