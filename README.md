# 🎙️ ShadowMe - AI-Powered English Shadowing Application

<p align="center">
  <b>Improve your English pronunciation and fluency using YouTube and AI.</b>
</p>

<p align="center">
  <a href="https://github.com/tefooh/ShadowMe/blob/main/LICENSE">
    <img src="https://img.shields.io/badge/License-GPL--3.0-blue.svg" alt="License: GPL 3.0">
  </a>
  <a href="https://www.mtarif.com">
    <img src="https://img.shields.io/badge/Created%20By-Mtarif-orange.svg" alt="Created By Mtarif">
  </a>
</p>

---

## 🌟 Overview

**ShadowMe** is a comprehensive web and mobile ecosystem designed to help language learners master English pronunciation using the **shadowing technique**. By parsing real-world YouTube videos, segmenting them into digestible sentences, and assessing user audio recordings using advanced AI models, ShadowMe offers real-time, constructive feedback on fluency, accuracy, and pronunciation.

This repository features:
1. 💻 **Web Client**: A modern, responsive React + Vite web application styled with Tailwind CSS.
2. 📱 **Mobile Client**: A React Native + Expo app using NativeWind for native performance on iOS & Android.
3. ⚙️ **FastAPI Backend**: A high-performance Python FastAPI server integrated with Firebase and the Google Gemini API.

---

## ✨ Features

- **📺 YouTube Integration**: Paste any English YouTube URL to retrieve automatic transcriptions and segmentations for shadowing.
- **🎙️ Voice Recording & Playback**: Record your own pronunciation directly on the page/screen to compare with the original speaker.
- **🤖 AI Pronunciation Assessment**: Receive comprehensive, word-by-word pronunciation accuracy analysis powered by Google Gemini and phonetic diff-matching.
- **📚 Interactive Flashcards**: Save challenging vocabulary items from practice sessions to a Firestore-backed flashcard trainer complete with definitions and AI-generated example sentences.
- **🎯 Dynamic Onboarding & Progression**: Seamless onboarding flows customized to your native language, level, and goals.

---

## 🏗️ Architecture

```
                  ┌──────────────────────┐
                  │   React Web Client   │
                  │   (frontend_vite)    │
                  └──────────┬───────────┘
                             │ (REST / WebSockets)
                             ▼
┌──────────────┐  ┌──────────────────────┐  ┌────────────────────────┐
│ React Native │  │                      │  │   Google Gemini API    │
│  Expo App    ├──►   FastAPI Backend    ├──►  (Audio Transcript &   │
│  (frontend)  │  │      (backend)       │  │      Assessment)       │
└──────────────┘  └──────────┬───────────┘  └────────────────────────┘
                             │
                             ▼
                  ┌──────────────────────┐
                  │  Firebase Ecosystem  │
                  │ (Auth, Firestore,    │
                  │   Cloud Storage)     │
                  └──────────────────────┘
```

- **Frontend Web**: React 19, Vite, Tailwind CSS, Framer Motion, Axios.
- **Frontend Mobile**: React Native 0.81, Expo 54, NativeWind 4, React Navigation.
- **Backend API**: FastAPI, Python 3.10+, PyPI Dependencies (`PyYAML`, `google-generativeai`, `firebase-admin`).
- **Database / Cloud**: Firebase Firestore (user data, flashcards), Cloud Storage (audio uploads), Firebase Authentication.

---

## 🚀 Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) (v18+)
- [Python](https://www.python.org/) (v3.10+)
- A [Firebase Project](https://console.firebase.google.com/) configured with Storage and Firestore.

---

### 1. Backend Setup

1. **Navigate to the backend directory**:
   ```bash
   cd backend
   ```

2. **Create and activate a virtual environment**:
   ```bash
   python -m venv venv
   # On Windows:
   .\venv\Scripts\activate
   # On macOS/Linux:
   source venv/bin/activate
   ```

3. **Install python packages**:
   ```bash
   pip install -r requirements.txt
   ```

4. **Configure environment variables**:
   - Copy `example.env` to `.env`.
   - Update the values with your credentials (e.g. `GEMINI_API_KEY`).
   - If you want to use Firebase Authentication rather than mock development mode, specify your Firebase service account file under `FIREBASE_ADMIN_SDK_PATH`.

5. **Start the FastAPI server**:
   ```bash
   uvicorn app.main:app --reload --port 8000
   ```
   *The backend will run on `http://127.0.0.1:8000`. You can inspect the health check at `/health`.*

---

### 2. Frontend Web Setup (`frontend_vite`)

1. **Navigate to the web client directory**:
   ```bash
   cd frontend_vite
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Run the development server**:
   ```bash
   npm run dev
   ```
   *The web app will run on `http://localhost:5173`.*

4. **Build for production (integrated static serving)**:
   - Vite is pre-configured to output files straight into the FastAPI static files directory (`../backend/static`).
   - Run:
     ```bash
     npm run build
     ```
   - When the backend starts, navigate to `http://localhost:8000` to access the integrated app!

---

### 3. Frontend Mobile Setup (`frontend`)

1. **Navigate to the mobile app directory**:
   ```bash
   cd frontend
   ```

2. **Install Expo dependencies**:
   ```bash
   npm install
   ```

3. **Start the Expo server**:
   ```bash
   npm run start
   ```
   - Press `w` to run the app in the web browser.
   - Press `a` to run on an Android emulator or connected device.
   - Press `i` to run on an iOS simulator.

---

## 📜 License

This project is licensed under the **GNU General Public License v3.0 (GPL-3.0)**. 
GPL-3.0 is a strict copyleft license that requires any derivative works or modifications of this source code to also be open-sourced under the same license terms. 

See the [LICENSE](file:///LICENSE) file for the full legal text.

---

## 💳 Credits

Created by **Mtarif**. Visit [www.mtarif.com](https://www.mtarif.com) for more information and other projects.
