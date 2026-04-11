# COGNIVIVE

**Version:** 1.0.0 &nbsp;&nbsp;&nbsp; **GitHub:** github.com/nermzcodes/Cognivive-web

Cognivive is a full-stack productivity and wellness web application. It combines habit tracking, mood-aware journalling which has machine learning emotion detection, a Pomodoro focus timer, some cognitive mini-games and an AI coaching feature all on to a single platform. The application is built as a Progressive Web App (PWA) and can be installed on desktop and mobile devices.
## Features
- **Journal** — write daily reflections with mood scoring. As you type, an ML model detects your emotion in real time across six classes (joy, sadness, love, anger, fear, surprise) and displays confidence scores. Entries are saved to your account.
- **Insights** — aggregated visualisations of your mood trends, emotion distribution, habit completion and top tags over time, all driven by real backend data.
- **Habits** — create habits with custom schedules (Daily, Weekdays, 3x/week etc), log completions, track streaks and view a weekly grid.
- **Focus** — a Pomodoro-style timer with customisable focus and break durations, session logging, and a weekly goal tracker.
- **AI Coach** — a streaming Claude-powered coach that reads and reflects on your recent journal entries or habit data and returns a personalised nudge or weekly summary.
- **Games** — four cognitive mini-games (Word Sprint, Memory Click, Sequence Logic, Breath Timer) with XP, streaks and achievements and a games coach.
## Tech Stack

### Frontend
- React 18 with Vite
- Tailwind CSS
- React Router v6
- Recharts for data visualisation on the Insights page
- Lucide React for icons
- vite-plugin-pwa for Progressive Web App support

### Backend
- FastAPI (Python) with async support
- PostgreSQL via Supabase
- asyncpg for connection pooling
- JWT authentication with bcrypt password hashing
- slowapi for rate limiting on auth endpoints
- scikit-learn and joblib for the trained emotion classifier
- Anthropic Claude API for the AI coaching feature

### ML Model
- Algorithm: Logistic Regression with TF-IDF vectorisation
- Training data: approximately 18,000 labelled sentences across 6 emotion classes
- Emotion classes: joy, sadness, anger, fear, surprise and love
- Served via POST /api/emotion/analyse
- Model files: emotion_model.pkl, tfidf_vectorizer.pkl and label_encoder.pkl

## Prerequisites
- Node.js v18 or higher
- Python 3.10 or higher
- pip
- A Supabase account with a PostgreSQL database
- An Anthropic API key for the AI coaching feature

## Live Application

The deployed application is accessible at https://cognivive-web.vercel.app. No local setup is needed to test it. Simply visit the URL, register an account and all features are available immediately.
You may use a previously made account too: 
Email: RachelDare@gmail.com
Password: RachelDare123
The backend is hosted on Render's free tier. UptimeRobot is configured to ping the backend every 5 minutes, to keep the server warm and minimise cold start delays. If the application is slow to respond on first load, please wait up to 60 seconds for the server to wake up. Subsequent requests will be fast.

## Environment Variables

### Frontend (.env in project root)

VITE_API_URL=https://cognivive-web.onrender.com

For local development:

VITE_API_URL=http://localhost:8000

### Backend (.env in cognivive-backend folder)

DATABASE_URL=postgresql://postgres.caiehfyexyyqcrnayxxq:Supacognivivebase1!@aws-1-eu-west-1.pooler.supabase.com:6543/postgres
JWT_SECRET=cognivive-super-secret-jwt-key-2024
ANTHROPIC_API_KEY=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
## Running Locally

### Step 1 - Clone the repository

    git clone https://github.com/nermzcodes/Cognivive-web.git
    cd Cognivive-web

### Step 2 - Set up the backend (run this from inside src/cognivive-backend):

    cd src/cognivive-backend
    python -m venv venv
    source venv/bin/activate
    pip install -r requirements.txt

Create a .env file with the variables listed above. Then train the ML model (only needs to be done once):

    python train_model.py

Start the backend server 

    uvicorn main:app --reload --port 8000

The API will be available at http://localhost:8000. Auto-generated API documentation is at http://localhost:8000/docs.

### Step 3 - Set up the frontend

Open a new terminal from the project root:

    npm install
    npm run dev

The app will be available at http://localhost:5173. If connectivity issues occur due to running locally at university, avoid university networks that block non-standard ports and try a mobile hotspot instead.

## Deployment

### Frontend - Vercel
- The frontend is deployed to Vercel via the GitHub repository
- Vercel builds and deploys automatically on every push to main
- Set VITE_API_URL in Vercel project settings to point to the deployed backend

### Backend - Render
- The FastAPI backend is deployed to Render
- Environment variables are set in the Render project dashboard

## API Authentication

All endpoints except POST /api/emotion/analyse require a Bearer token in the Authorization header. The emotion analysis endpoint is intentionally public so real-time detection works during typing before an entry is saved. Obtain a token via POST /api/auth/login or POST /api/auth/register. Full interactive docs including request/response schemas are at https://cognivive-web.onrender.com/docs
## Running Tests

The backend includes pytest unit tests for the emotion detector:

    cd src/cognivive-backend
    source venv/bin/activate
    pytest test_emotion_detector.py -v
## User Guide

**Dashboard** — your home screen showing your cognitive score, level, mood average and action centre. Complete the suggested actions daily to earn XP and maintain streaks.

**Journal** — write a daily reflection and set your mood score. As you type the ML model detects your emotion in real time. Press Analyse & Save to store the entry. Expand any past entry to see the full emotion breakdown.

**Habits** — add habits with a name and schedule. Press the tick button to log a completion for today. The weekly grid shows your progress across the current week.

**Focus** — set a focus duration and optional break, pick a reason, then press Start. The session is logged automatically when the timer completes.

**Insights** — view your mood trends, emotion distribution, habit completion and top tags over time. Data updates as you use the app.

**Games** — choose from four cognitive mini-games. Progress, XP and achievements are saved locally to your device.

**Settings** — change font size, colour theme and privacy mode. Export your journal and habit data as a CSV file.

## Troubleshooting

If the backend is slow to respond on first load, wait up to 60 seconds for the Render server to wake up.

If emotion detection is not working, check that the backend is running and reachable at the URL set in VITE_API_URL.

If running locally at university, avoid university Wi-Fi which may block non-standard ports. Use a mobile hotspot instead.

If the ML model files are missing locally, run python train_model.py from inside src/cognivive-backend with the virtual environment active. 

