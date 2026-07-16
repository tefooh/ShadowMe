# ShadowMe MVP System Architecture

```mermaid
graph TD
    User[User / Frontend] -->|HTTP Requests + Firebase Token| API[FastAPI Backend]
    
    subgraph Backend Services
        API --> Auth[Firebase Auth Middleware]
        API --> Segment[Segmentation Service]
        API --> Features[Gemini Service (Features)]
        API --> YT[YouTube Service]
        API --> Clean[Gemini Service (Cleanup)]
        API --> Flash[Firebase Service (Flashcards)]
        API --> Audio[Whisper Service]
    end
    
    subgraph External APIs
        Auth -->|Verify Token| Firebase[Firebase Auth]
        Flash -->|Store/Retrieve| Firestore[Firestore DB]
        Features -->|Generate| Gemini[Gemini API]
        Clean -->|Enhance| Gemini
        YT -->|Fetch| YouTube[YouTube]
        Audio -->|Transcribe| HF[HuggingFace / Whisper]
    end

    Segment -->|Tokenize| HF
```

## Trello Board Tasks

### Backlog
- [ ] Add user profile management
- [ ] Implement spaced repetition algorithm (SM-2)
- [ ] Add support for more languages
- [ ] Create frontend UI for flashcards

### To Do
- [ ] Test all endpoints with Postman
- [ ] Set up real Firebase project credentials
- [ ] Deploy backend to cloud (Render/Fly.io)

### In Progress
- [x] Refactor backend architecture
- [x] Implement core MVP endpoints
- [x] Integrate AI services

### Done
- [x] Project setup
- [x] Basic requirements definition
