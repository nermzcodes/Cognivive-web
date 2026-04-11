from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse as SR
from database import get_db
from routers.auth import get_current_user
from models import JournalEntryCreate

import anthropic
import os
import json
router = APIRouter()


@router.get("")
async def get_entries(db=Depends(get_db), user=Depends(get_current_user)):
    rows = await db.fetch(
        """
        SELECT id, text, mood, emotion, emoji, confidence, scores, tags, created_at
        FROM journal_entries
        WHERE user_id = $1
        ORDER BY created_at DESC
        LIMIT 100
        """,
        user["id"],
    )
    return [
        {
            "id":         str(row["id"]),
            "text":       row["text"],
            "mood":       row["mood"],
            "emotion":    row["emotion"],
            "emoji":      row["emoji"],
            "confidence": row["confidence"],
            "scores":     json.loads(row["scores"]) if row["scores"] else {},
            "tags":       list(row["tags"]) if row["tags"] else [],
            "createdAt":  int(row["created_at"].timestamp() * 1000),
        }
        for row in rows
    ]


@router.post("")
async def create_entry(body: JournalEntryCreate, db=Depends(get_db), user=Depends(get_current_user)):
    row = await db.fetchrow(
        """
        INSERT INTO journal_entries (user_id, text, mood, emotion, emoji, confidence, scores, tags)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        RETURNING id, text, mood, emotion, emoji, confidence, scores, tags, created_at
        """,
        user["id"],
        body.text,
        body.mood,
        body.emotion,
        body.emoji,
        body.confidence,
        json.dumps(body.scores),
        body.tags,
    )
    return {
        "id":         str(row["id"]),
        "text":       row["text"],
        "mood":       row["mood"],
        "emotion":    row["emotion"],
        "emoji":      row["emoji"],
        "confidence": row["confidence"],
        "scores":     json.loads(row["scores"]) if row["scores"] else {},
        "tags":       list(row["tags"]) if row["tags"] else [],
        "createdAt":  int(row["created_at"].timestamp() * 1000),
    }


@router.delete("/{entry_id}")
async def delete_entry(entry_id: str, db=Depends(get_db), user=Depends(get_current_user)):
    result = await db.execute(
        "DELETE FROM journal_entries WHERE id = $1 AND user_id = $2",
        entry_id, user["id"],
    )
    if result == "DELETE 0":
        raise HTTPException(status_code=404, detail="Entry not found")
    return {"deleted": entry_id}


@router.post("/coach")
async def journal_coach(
    db=Depends(get_db),
    current_user=Depends(get_current_user),
):



    rows = await db.fetch(
        """SELECT text, emotion, mood, created_at
           FROM journal_entries
           WHERE user_id = $1
           ORDER BY created_at DESC LIMIT 5""",
        current_user["id"],
    )

    if not rows:
        async def empty():
            yield f"data: {json.dumps({'token': 'Write a journal entry first and I can reflect on it with you.', 'done': False})}\n\n"
            yield f"data: {json.dumps({'token': '', 'done': True})}\n\n"
        return SR(empty(), media_type="text/event-stream")

    summary = "\n".join([
        f"- [{r['created_at'].strftime('%d %b')}] Mood {r['mood']}/10, emotion: {r['emotion']}. Entry: {r['text'][:200]}"
        for r in rows
    ])

    prompt = f"Here are my recent journal entries:\n{summary}\n\nPlease give me a warm, personalised reflection on how I've been feeling. Notice any patterns, acknowledge what I'm going through, and offer one gentle, actionable suggestion. Keep it under 120 words and speak directly to me."

    async def stream():
        try:
            client = anthropic.Anthropic(api_key=os.getenv("ANTHROPIC_API_KEY"))
            with client.messages.stream(
                model="claude-haiku-4-5-20251001",
                max_tokens=300,
                system="You are a warm, empathetic wellness coach. You read journal entries and offer thoughtful, personalised reflections. Be human, specific, and concise.",
                messages=[{"role": "user", "content": prompt}],
            ) as s:
                for text in s.text_stream:
                    yield f"data: {json.dumps({'token': text, 'done': False})}\n\n"
            yield f"data: {json.dumps({'token': '', 'done': True})}\n\n"
        except Exception as e:
            yield f"data: {json.dumps({'error': str(e)})}\n\n"

    return SR(stream(), media_type="text/event-stream")

