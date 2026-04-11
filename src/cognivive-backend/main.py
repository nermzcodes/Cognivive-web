from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from contextlib import asynccontextmanager
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded
import anthropic
import json
import os
import logging
from dotenv import load_dotenv
from fastapi import Request
from emotion_detector import predict as predict_emotion

from database import create_tables
from routers import habits, analytics, auth, journal, focus
from models import CoachRequest

load_dotenv()

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

limiter = Limiter(key_func=get_remote_address)



@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting Cognivive API — creating tables if needed...")
    await create_tables()
    logger.info("Database ready.")
    yield
    logger.info("Shutting down Cognivive API.")

app = FastAPI(
    title="Cognivive API",
    description="Habit tracking + AI coach backend for Cognivive wellness app",
    version="1.0.0",
    lifespan=lifespan,
)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "https://cognivive-web.vercel.app"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(habits.router,    prefix="/api/habits",    tags=["Habits"])
app.include_router(analytics.router, prefix="/api/analytics", tags=["Analytics"])
app.include_router(auth.router,      prefix="/api/auth",      tags=["Auth"])
app.include_router(journal.router,   prefix="/api/journal",   tags=["Journal"])
app.include_router(focus.router,     prefix="/api/focus",     tags=["Focus"])


@app.get("/api/health")
async def health():
    return {"status": "ok", "service": "Cognivive API"}

@app.post("/api/emotion/analyse")
async def analyse_journal(request: Request):
    body = await request.json()
    text = body.get("text", "")
    if not text.strip():
        raise HTTPException(status_code=400, detail="Text is required")
    result = predict_emotion(text)
    return result


@app.post("/api/coach/reflect")
async def coach_reflect(request: CoachRequest):
    prompt = _build_coach_prompt(
        habits=request.habits,
        mode=request.mode,
        user_name=request.user_name,
    )

    system_prompt = (
        "You are a warm, encouraging wellness coach for Cognivive, "
        "an app that promotes productive screen time and mindful habits "
        "over doomscrolling. You are concise, specific, and always "
        "reference the user's actual habit data. Never use generic advice. "
        "Keep your response under 120 words."
    )

    async def stream_claude():
        api_key = os.getenv("ANTHROPIC_API_KEY")
        if not api_key:
            yield f"data: {json.dumps({'error': 'ANTHROPIC_API_KEY not set in .env'})}\n\n"
            return

        try:
            client = anthropic.Anthropic(api_key=api_key)

            with client.messages.stream(
                model="claude-haiku-4-5-20251001",
                max_tokens=300,
                system=system_prompt,
                messages=[{"role": "user", "content": prompt}],
            ) as stream:
                for text in stream.text_stream:
                    yield f"data: {json.dumps({'token': text, 'done': False})}\n\n"

            yield f"data: {json.dumps({'token': '', 'done': True})}\n\n"

        except anthropic.AuthenticationError:
            yield f"data: {json.dumps({'error': 'Invalid API key.'})}\n\n"

        except anthropic.RateLimitError:
            yield f"data: {json.dumps({'error': 'Rate limit reached. Try again in a moment.'})}\n\n"

        except Exception as e:
            logger.error(f"Coach streaming error: {e}")
            yield f"data: {json.dumps({'error': str(e)})}\n\n"

    return StreamingResponse(
        stream_claude(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )


def _build_coach_prompt(habits: list, mode: str, user_name: str) -> str:
    habit_summaries = []
    for h in habits:
        completions = h.completions or {}
        total_days  = len(completions)
        done_days   = sum(1 for v in completions.values() if v)
        rate        = round((done_days / total_days * 100)) if total_days else 0
        streak      = h.streak

        habit_summaries.append(
            f"- {h.title} (schedule: {h.schedule}, "
            f"completion rate: {rate}%, current streak: {streak} days)"
        )

    habits_text = "\n".join(habit_summaries) if habit_summaries else "No habits tracked yet."

    if mode == "weekly":
        return (
            f"Write a weekly reflection for {user_name or 'the user'} based on their habits:\n"
            f"{habits_text}\n\n"
            "Acknowledge what went well, identify one area to improve, "
            "and end with a single actionable focus for next week."
        )
    else:
        return (
            f"Give {user_name or 'the user'} a short motivational nudge for today "
            f"based on their habits:\n{habits_text}\n\n"
            "Be specific, warm and under 60 words."
        )
