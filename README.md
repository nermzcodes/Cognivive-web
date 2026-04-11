# COGNIVIVE

**Version:** 1.0.0 &nbsp;&nbsp;&nbsp; **GitHub:** github.com/nermzcodes/Cognivive-web

Cognivive is a full-stack productivity and wellness web application. It combines habit tracking, mood-aware journalling which has machine learning emotion detection, a Pomodoro focus timer, some cognitive mini-games and an AI coaching feature all on to a single platform. The application is built as a Progressive Web App (PWA) and can be installed on desktop and mobile devices.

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
- Training data: approximately 18,000 labelled sentences across 7 emotion classes
- Emotion classes: joy, sadness, anger, fear, surprise, disgust and neutral
- Served via POST /api/journal/analyse
- Model files: emotion_model.pkl, tfidf_vectorizer.pkl and label_encoder.pkl

## Prerequisites
- Node.js v18 or higher
- Python 3.10 or higher
- pip
- A Supabase account with a PostgreSQL database
- An Anthropic API key for the AI coaching feature

## Live Application

The deployed application is accessible at https://cognivive-web.vercel.app. No local setup is needed to test it. Simply visit the URL, register an account and all features are available immediately.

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

### Step 2 - Set up the backend

    cd src/cognivive-backend
    python -m venv venv
    source venv/bin/activate
    pip install -r requirements.txt

Create a .env file with the variables listed above. Then train the ML model (only needs to be done once):

    python train_model.py

Start the backend server:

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

## API Endpoints

Full API documentation is available at https://cognivive-web.onrender.com/docs

## Running Tests

The backend includes pytest unit tests for the emotion detector:

    cd src/cognivive-backend
    source venv/bin/activate
    pytest test_emotion_detector.py -v
