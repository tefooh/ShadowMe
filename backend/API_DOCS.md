# ShadowMe MVP API Documentation

## Base URL
`http://localhost:8000`

## Authentication
All endpoints (except health check) require a Firebase ID Token in the header:
`Authorization: Bearer <YOUR_FIREBASE_ID_TOKEN>`

## Endpoints

### 1. Segmentation
**POST** `/segment`
- **Input**: `{ "text": "Your text here" }`
- **Output**: `{ "sentences": [...], "words": [...] }`

### 2. Word Features
**POST** `/features`
- **Input**: `{ "word": "example", "sentence": "optional context", "language": "en" }`
- **Output**: JSON object with definition, synonyms, example, etc.

### 3. YouTube Transcript
**POST** `/youtube/transcript`
- **Input**: `{ "url": "https://youtube.com/watch?v=..." }`
- **Output**: Raw transcript string.

### 4. Gemini Cleanup
**POST** `/gemini/clean`
- **Input**: `{ "text": "raw transcript..." }`
- **Output**: Cleaned transcript string.

### 5. Flashcards
**POST** `/flashcards/add`
- **Input**: `{ "uid": "...", "front": "word", "back": "definition" }`
- **Output**: `{ "status": "success", "id": "..." }`

**GET** `/flashcards/list?uid=...`
- **Output**: List of flashcard objects.

**GET** `/flashcards/export?uid=...`
- **Output**: CSV file download.

### 6. Audio Transcription
**POST** `/audio/transcribe` (DISABLED)
- **Input**: Multipart Form Data
    - `file`: (Optional) Audio file
    - `audio_base64`: (Optional) Base64 encoded audio string
- **Output**: `{ "transcript": "..." }`

## Frontend Integration Example

```javascript
// Example: Segment Text
async function segmentText(text, userToken) {
  const response = await fetch("http://localhost:8000/segment", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${userToken}`
    },
    body: JSON.stringify({ text })
  });
  return await response.json();
}
```
