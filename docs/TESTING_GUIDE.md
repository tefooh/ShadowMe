# ShadowMe MVP Testing Guide

## Overview
Comprehensive testing guide for manual and automated verification of backend and frontend features.

## 🚨 Current Issue: Backend Timeout

**Problem Detected**: Backend is running but timing out on all HTTP requests.

**Possible Causes**:
1. Backend initialization is hanging (likely loading models or dependencies)
2. Environment variable configuration issue  
3. Firebase admin SDK initialization blocking
4. Gemini API initialization blocking
5. Database connection issue

**Immediate Troubleshooting Steps**:

### 1. Check Backend Terminal for Errors
Look at the backend terminal where `uvicorn app.main:app --reload --port 8000` is running.
- Are there any error messages?
- Did it complete startup with "Application startup complete"?
- Is it stuck loading something?

### 2. Restart Backend with Debug Mode
```bash
cd backend
uvicorn app.main:app --reload --port 8000 --log-level debug
```

### 3. Check Environment Variables
Ensure `.env` file in backend directory contains:
- `GEMINI_API_KEY`
- `FIREBASE_ADMIN_SDK_PATH`
- Any other required API keys

### 4. Test with Simple Health Check
Create a minimal test endpoint in `backend/app/main.py`:
```python
@app.get("/health")
def health_check():
    return {"status": "healthy"}
```
Then test: `http://localhost:8000/health`

---

## 📋 Testing Checklist

### Backend Automated Tests

#### Test 1: Root Endpoint (GET /)
**Endpoint**: `GET http://localhost:8000/`

**Expected Response**:
```json
{
  "status": "ok",
  "message": "ShadowMe MVP Backend Running"
}
```

**Test Command**:
```bash
python comprehensive_backend_test.py --skip-auth
```

**Status**: ❌ TIMEOUT - Backend not responding

---

#### Test 2: YouTube Transcript (POST /youtube/transcript)
**Endpoint**: `POST http://localhost:8000/youtube/transcript`

**Authentication**: Required (Firebase token)

**Payload**:
```json
{
  "url": "https://www.youtube.com/watch?v=jNQXAC9IVRw"
}
```

**Expected Response**: Transcript data with sentence segmentation

**Test Command** (with token):
```bash
python comprehensive_backend_test.py --token "YOUR_FIREBASE_TOKEN"
```

**How to Get Firebase Token**:
1. Open frontend: `http://localhost:5173`
2. Sign in with Google
3. Open browser console (F12)
4. Run: `localStorage.getItem('firebaseIdToken')` or `localStorage.getItem('firebaseToken')`
5. Copy the token value

**Status**: ⏸️ PENDING - Awaiting backend fix

---

#### Test 3: Flashcard Generation (POST /flashcards/generate)
**Endpoint**: `POST http://localhost:8000/flashcards/generate`

**Authentication**: Required (Firebase token)

**Payload**:
```json
{
  "topic": "Technology",
  "count": 3,
  "level": "A2"
}
```

**Expected Response**: Array of flashcards or object with flashcards array

**Status**: ⏸️ PENDING - Awaiting backend fix

---

### Frontend Manual Tests

All tests require:
1. Backend running on `http://localhost:8000`
2. Frontend running on `http://localhost:5173`
3. Browser opened to `http://localhost:5173`

#### Test 4: Authentication Flow
**Steps**:
1. Open `http://localhost:5173`
2. Locate "Sign in with Google" button
3. Click and complete Google sign-in
4. Verify user profile displayed
5. Check browser console for any errors
6. Verify in browser console: `localStorage.getItem('firebaseIdToken')` returns a token

**Expected Outcome**:
- ✅ User successfully authenticated
- ✅ User profile created in Firebase
- ✅ User information displayed in UI
- ✅ Firebase token stored in localStorage

**Status**: ⏸️ PENDING - Manual test required

---

#### Test 5: YouTube URL Input
**Prerequisites**: Must be signed in

**Steps**:
1. Navigate to YouTube transcription section
2. Enter URL: `https://www.youtube.com/watch?v=jNQXAC9IVRw`
3. Click "Get Transcript" or equivalent button
4. Wait for response
5. Verify transcript appears
6. Check that transcript is split into sentences
7. Verify formatting (newlines or visual separation)

**Expected Outcome**:
- ✅ Transcript extracted successfully
- ✅ Sentences are properly separated
- ✅ No XML parsing errors
- ✅ Text is readable and properly formatted

**Status**: ⏸️ PENDING - Manual test required

---

#### Test 6: File Upload UI
**Prerequisites**: Must be signed in

**Test Files Needed**:
- Audio: MP3 file
- Video: MP4 file
- Image: PNG or JPG file
- Document: PDF file
- Document: Word (.docx) file
- Document: PowerPoint (.pptx) file

**Steps for Each File Type**:
1. Click file upload button/area
2. Select test file
3. Verify upload progress indicator shows
4. Wait for processing
5. Verify transcription/text extraction result displayed
6. Check for any error messages

**Expected Outcomes**:
- ✅ All file types accepted by upload UI
- ✅ Progress indicator displays during upload
- ✅ Successful processing confirmation
- ✅ Transcription/extracted text displayed
- ✅ Error handling for unsupported formats

**Status**: ⏸️ PENDING - Manual test required

---

#### Test 7: Flashcard Generation
**Prerequisites**: Must be signed in

**Steps**:
1. Navigate to flashcard generation section
2. Enter topic: "Technology"
3. Set count: 6
4. Set level: "A2"
5. Click "Generate" button
6. Wait for Gemini AI response
7. Verify flashcards appear
8. Check flashcard content quality
9. Verify each flashcard has front and back

**Expected Outcomes**:
- ✅ Input fields work correctly
- ✅ Generation starts without errors
- ✅ 6 flashcards generated
- ✅ Flashcards relevant to "Technology" topic
- ✅ Appropriate for A2 CEFR level
- ✅ Each card has clear front/back content

**Status**: ⏸️ PENDING - Manual test required

---

### Issue-Specific Manual Verification

#### Issue 1: YouTube Transcription
**Problem**: Previous errors with XML parsing, transcript extraction failures

**Verification Steps**:
1. Test with multiple YouTube videos
2. Try videos with and without subtitles
3. Verify sentence segmentation works
4. Check for XML parsing errors in console

**Test URLs**:
- `https://www.youtube.com/watch?v=jNQXAC9IVRw` (First YouTube video)
- `https://www.youtube.com/watch?v=dQw4w9WgXcQ` (Popular video)
- Your own test URL

**Status**: ⏸️ PENDING

---

#### Issue 2: File Upload
**Problem**: File upload failures, unsupported formats

**Verification Steps**:
1. Upload each file type individually
2. Check backend logs for processing errors
3. Verify file size limits
4. Test with large files (if applicable)

**Status**: ⏸️ PENDING

---

#### Issue 3: Text Transcription
**Problem**: Slow or non-functional text extraction from files

**Verification Steps**:
1. Upload PDF with text
2. Upload image with text (OCR test)
3. Upload Word document
4. Measure processing time
5. Verify extracted text accuracy

**Status**: ⏸️ PENDING

---

#### Issue 4: Firebase Auth
**Problem**: User profile creation issues

**Verification Steps**:
1. Sign in with Google
2. Check Firebase Console for user entry
3. Verify user data stored correctly
4. Test sign out and sign back in
5. Verify token refresh works

**Status**: ⏸️ PENDING

---

#### Issue 5: Flashcards
**Problem**: Flashcards not working, display issues

**Verification Steps**:
1. View existing flashcards (if any)
2. Add new flashcard manually
3. Delete flashcard
4. Verify flashcard persistence
5. Test flashcard export features

**Status**: ⏸️ PENDING

---

#### Issue 6: Gemini Flashcard Generation  
**Problem**: AI generation failures, irrelevant content

**Verification Steps**:
1. Generate flashcards for different topics
2. Test different CEFR levels (A1, A2, B1, B2)
3. Test different counts (3, 6, 10)
4. Verify content relevance
5. Check response time
6. Verify API key is working

**Status**: ⏸️ PENDING

---

## 🔧 Troubleshooting

### Backend Won't Start
```bash
# Check Python version
python --version  # Should be 3.8+

# Reinstall dependencies
cd backend
pip install -r requirements.txt

# Check for missing environment variables
cat .env  # or type .env on Windows
```

### Frontend Won't Start
```bash
# Reinstall node modules
cd frontend
npm install

# Clear cache and restart
npm cache clean --force
npm run dev
```

### CORS Errors
Verify backend has CORS middleware:
```python
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

### Firebase Auth Errors
1. Check `FIREBASE_ADMIN_SDK_PATH` in `.env`
2. Verify service account JSON file exists
3. Check Firebase console for project settings
4. Verify API keys are enabled

### Gemini API Errors
1. Check `GEMINI_API_KEY` in `.env`
2. Verify API key is active in Google Cloud Console
3. Check quota limits
4. Test with simple prompt first

---

## 📊 Test Results Template

Use this template to record test results:

```
Test Name: _________________
Date: _________________
Tester: _________________

Status: [ ] PASS  [ ] FAIL  [ ] PARTIAL

Details:
_________________________________
_________________________________

Screenshots: (attach if applicable)

Errors/Issues:
_________________________________
_________________________________

Next Steps:
_________________________________
```

---

## 🎯 Success Criteria

All tests pass when:
- ✅ Backend responds to all endpoints within 2 seconds
- ✅ Authentication flow completes without errors
- ✅ All file types upload and process successfully
- ✅ YouTube transcripts extract with proper formatting
- ✅ Flashcards generate with relevant content
- ✅ No console errors during normal operation
- ✅ All 6 reported issues are resolved
