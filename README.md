# MovePlay AI

**Play with Your Hands & Fingers. No Controller Needed.**

MovePlay AI is an AI-powered hand gesture and finger-controlled gaming platform built with **React**, **TypeScript**, **Vite**, **Tailwind CSS**, **Phaser 3**, **MediaPipe Tasks Vision Hand Landmarker**, and an optional **FastAPI + PostgreSQL + SQLAlchemy + JWT** backend. Players interact with responsive 2D arcade games directly through their laptop or desktop webcam — no mouse, keyboard, or physical controller required during gameplay.

---

## Project Objectives

- Enable **controller-free, webcam-based interactive gaming** driven by real-time finger and hand gestures.
- Keep **computer vision processing strictly local** inside the browser for privacy and low latency.
- Deliver a clean, modular architecture separating **hand tracking**, **gesture recognition**, **Phaser 3 game engines**, **analytics**, and **backend persistence**.
- Provide an accessible, modern dark navy and purple glassmorphism interface with adjustable sensitivity and opt-in pointer fallback for testing.

---

## Key Features

- **Real-Time Hand Tracking (21 Landmarks):** Official MediaPipe Hand Landmarker supporting both **Left and Right hands**, mirrored preview, DPR-aligned HTML Canvas overlay, live finger coordinates, tracking quality %, and adaptive FPS pacing.
- **Multi-Gesture Recognition Engine:** Detects index pointing (`POINT`), single-trigger thumb-index pinch (`PINCH` with hysteresis — holding never spams clicks), fast finger swipes (`SWIPE_LEFT/RIGHT/UP/DOWN`), hold-to-pause (`OPEN_PALM`), and hold-for-restart-confirmation (`CLOSED_FIST`).
- **Four Playable Phaser 3 Games:**
  - **Finger Pop Challenge** — Point & pinch colorful and golden bonus bubbles with rising speed, pop bursts, and Web Audio SFX.
  - **Finger Slice** — Fast finger swipes across arcing fruits with glowing ribbon trails, combo scoring, and bombs to avoid.
  - **Finger Maze** — Guide a luminous ball through 3 handcrafted neon maze levels with bonus stars and moving hazards.
  - **Gesture Memory Match** — Point & pinch face-down cards to match pairs across Easy (`4×3`), Medium (`4×4`), and Hard (`5×4`) grids.
- **Dashboard, Analytics & Leaderboard:** Player profile editing, game history, daily & weekly progress charts, pinch/swipe counters, achievement badges, personal bests, and leaderboard rankings.
- **Optional FastAPI + PostgreSQL Backend:** `bcrypt` password hashing, `PyJWT` auth with server-side logout revocation (`RevokedToken`), SQLAlchemy 2.x models, strict Pydantic validation (rejects unexpected video payloads), and game-mode-filtered leaderboard API.
- **Accessibility & Error Handling:** Movement sensitivity (`low` / `balanced` / `high`), Seated / Reduced-Movement mode, High Contrast, Larger Text, Colorblind-Safe shapes, Sound controls, global `ErrorBoundary`, and friendly camera/network error screens.

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, TypeScript 5.7, Vite 6, Tailwind CSS v4, React Router v6, Lucide React |
| **Computer Vision** | `@mediapipe/tasks-vision` (1.5.0) Hand Landmarker (WASM/WebGL, GPU → CPU fallback) |
| **Game Engine** | Phaser 3, Web Audio API (procedural SFX) |
| **Backend** | Python 3.11+, FastAPI, SQLAlchemy 2.x, PostgreSQL (`psycopg`), PyJWT, bcrypt, Pydantic v2 |
| **Testing** | Node unit test runner (`esbuild` bundle), `pytest` + `httpx` (`TestClient`) |

---

## System Architecture

```text
[Webcam Feed]
      │
      ▼
cameraService.ts (getUserMedia, device selection, clean teardown)
      │
      ▼
handTrackingService.ts (MediaPipe Hand Landmarker — 21 landmarks, Left & Right)
      │
      ├──► handLandmarkRenderer.ts (DPR-aligned HTML Canvas overlay)
      │
      └──► handGestureRecognition.ts (gestureSmoothing.ts: EMA + dead-zone + velocity + cooldowns)
                  │
                  ▼
           gameControlService.ts (edge-triggered pinch, swipe, pause, restart bridge)
                  │
                  ├──► Phaser 3 Scenes (FingerPop, FingerSlice, FingerMaze, GestureMemory)
                  │
                  └──► useUserStats (localStorage persistence + optional FastAPI JWT sync)
                              │
                              ▼
                  FastAPI Backend (User, GameSession, GameScore, UserStatistics, RevokedToken)
```

**MediaPipe Assets Note:** The official WASM runtime (`@mediapipe/tasks-vision@1.5.0/wasm`) and `hand_landmarker.task` model are loaded directly from Google/jsDelivr CDNs at runtime rather than committed as large binary blobs, keeping the repository lightweight. An internet connection is required on first model load.

---

## Installation Instructions

### Prerequisites
- **Node.js** 20+ (and `npm`)
- **Python** 3.11+ *(only required if running the FastAPI backend)*
- **PostgreSQL** 14+ *(only required for server-side database persistence)*
- A laptop or desktop **webcam** and a modern browser (Chrome, Edge, Firefox)

### Clone the Repository
```bash
git clone https://github.com/vikranth-07/MovePlay-AI.git
cd MovePlay-AI
```

### Frontend Setup
```bash
cd frontend
npm install
cp .env.example .env   # Optional: configure VITE_API_BASE_URL for backend sync
```

### Backend Setup (Optional)
```bash
python -m venv backend/.venv

# Windows (PowerShell)
backend\.venv\Scripts\pip.exe install -r backend\requirements.txt

# macOS / Linux
backend/.venv/bin/pip install -r backend/requirements.txt

cp backend/.env.example backend/.env
# Edit backend/.env with your PostgreSQL DATABASE_URL and a strong random SECRET_KEY
```

---

## Local Development Setup

### Start the Frontend
```bash
cd frontend
npm run dev
```
Open `http://localhost:5173`.

### Start the Backend (Optional)
```bash
# Windows
backend\.venv\Scripts\uvicorn.exe app.main:app --app-dir backend --reload --port 8000

# macOS / Linux
backend/.venv/bin/uvicorn app.main:app --app-dir backend --reload --port 8000
```
Interactive API documentation is available at `http://localhost:8000/docs`.

### Run Automated Tests
```bash
# Frontend hand-gesture & analytics unit tests (10 suites)
cd frontend && npm test

# Backend API & authentication tests (pytest)
backend\.venv\Scripts\python.exe -m pytest backend\tests\test_api.py -v
```

---

## Webcam Permission Instructions

1. Navigate to **`/hand-tracker`** or click **Play Now** on any game card.
2. Click **Start Camera**.
3. When prompted by your browser, click **Allow** to grant camera access.
4. If permission was previously blocked:
   - Click the **lock / camera icon** in the browser address bar.
   - Change **Camera** permission to **Allow**.
   - Reload the page and click **Start Camera** again.
5. **Privacy:** Video frames are processed **locally in your browser memory only**. MovePlay AI never records or uploads webcam footage. Clicking **Stop Camera**, switching tabs, or leaving the game immediately stops your webcam tracks.

---

## Game Instructions

| Gesture | Action |
| --- | --- |
| **Index Finger Point** | Moves the virtual cursor smoothly across the arena |
| **Thumb + Index Pinch** | Single click / select / pop (holding pinch will not repeat) |
| **Fast Index Swipe** | Triggers directional swipe trails and slices fruits |
| **Open Palm (hold ~0.55s)** | Pauses gameplay |
| **Closed Fist (hold ~0.65s)** | Opens the restart confirmation dialog |

- **Finger Pop Challenge:** Hover your index finger over floating bubbles and pinch once to pop them. Golden bubbles award extra points; combos build as spawn speed rises.
- **Finger Slice:** Swipe quickly across arcing fruits to score multi-fruit combos. Avoid bombs to preserve your 3 lives.
- **Finger Maze:** Lead the glowing ball around walls using your mirrored index finger, collect bonus stars, dodge patrol hazards, and reach the emerald portal across 3 levels.
- **Gesture Memory Match:** Point at a face-down card and pinch once to flip it. Match all pairs before time runs out in the fewest moves possible.

*(An opt-in **Mouse test mode** checkbox is also available at the bottom of each game screen for testing without a webcam.)*

---

## Project Folder Structure

```text
MovePlay-AI/
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   ├── analytics/       # ProgressBarChart.tsx
│   │   │   ├── auth/            # AuthModal.tsx
│   │   │   ├── games/           # GameCard, GameDetailsModal, GameIllustration, HeroMotionArt
│   │   │   ├── layout/          # AppShell.tsx (responsive sidebar + header)
│   │   │   └── ui/              # GlassCard, StatCard, ToggleSwitch, Badge, BrandLogo, ErrorBoundary
│   │   ├── data/                # games.ts
│   │   ├── games/
│   │   │   ├── fingerPop/       # Finger Pop Challenge (Phaser 3)
│   │   │   ├── fingerSlice/     # Finger Slice (Phaser 3)
│   │   │   ├── fingerMaze/      # Finger Maze (Phaser 3)
│   │   │   ├── gestureMemory/   # Gesture Memory Match (Phaser 3)
│   │   │   ├── createPhaserGame.ts
│   │   │   ├── index.ts
│   │   │   └── types.ts
│   │   ├── hooks/               # useHandTracking, useSettings, useUserStats
│   │   ├── pages/               # Landing, Dashboard, HandTracker, Games, GamePlay, Analytics, Instructions, Settings
│   │   ├── services/            # cameraService, handTrackingService, handGestureRecognition, gestureSmoothing, handLandmarkRenderer, gameControlService, soundService, analyticsService, apiClient, authService
│   │   └── types/               # index.ts, handTrackingTypes.ts, analyticsTypes.ts
│   ├── tests/
│   │   └── run_tests.cjs
│   ├── .env.example
│   ├── package.json
│   └── vite.config.ts
├── backend/
│   ├── app/
│   │   ├── core/                # config.py, security.py
│   │   ├── models/              # User, GameSession, GameScore, UserStatistics, RevokedToken
│   │   ├── routers/             # auth.py, users.py, games.py, leaderboard.py
│   │   ├── schemas/             # auth.py, user.py, game.py
│   │   ├── database.py
│   │   ├── deps.py
│   │   └── main.py
│   ├── tests/
│   │   └── test_api.py
│   ├── .env.example
│   └── requirements.txt
├── docs/
│   ├── architecture.md
│   ├── testing.md
│   └── screenshots/
├── .gitignore
└── README.md
```

---

## Screenshots

Live application screenshots can be placed in [`docs/screenshots/`](docs/screenshots/README.md):
- `01-landing.png` — Landing page hero & supported games
- `02-dashboard.png` — Dashboard metrics & activity
- `03-hand-tracker.png` — Live webcam with 21-landmark hand skeleton & gesture readout
- `04-finger-pop.png` — Active Finger Pop Challenge gameplay
- `05-analytics.png` — Daily/weekly progress charts, badges & leaderboard
- `06-settings.png` — Camera, sound & accessibility options

---

## Future Enhancements

- Two-hand cooperative & competitive local mini-games.
- Custom sound packs and haptic/visual hitstop feedback.
- Global seasonal leaderboards & friend challenges via the FastAPI backend.
- Offline-cached MediaPipe model assets via Service Worker / PWA support.
- Automated Playwright end-to-end tests.

---

## Deployment Instructions

### Frontend Static Build
```bash
cd frontend
npm run build
```
Deploy `frontend/dist/` to **Vercel**, **Netlify**, **Cloudflare Pages**, or **Nginx** with SPA routing (`/* → /index.html`). Configure `VITE_API_BASE_URL` if connecting to a hosted backend. **Never** put database URLs, JWT keys, or secrets in frontend env vars.

### Backend (FastAPI + PostgreSQL)
Set these environment variables on your host (**Render**, **Railway**, **Fly.io**, or **Cloud Run**):
- `ENVIRONMENT=production`
- `DATABASE_URL=postgresql+psycopg://USER:PASSWORD@HOST:5432/moveplay_ai`
- `SECRET_KEY=<strong-random-secret>`
- `CORS_ORIGINS=https://your-frontend-domain.com`

Start command:
```bash
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

---

## Author

Developed by **Vikranth** — [@vikranth-07](https://github.com/vikranth-07)
