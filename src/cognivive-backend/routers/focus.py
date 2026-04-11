from fastapi import APIRouter, Depends, HTTPException
from database import get_db
from models import FocusCreate
from routers.auth import get_current_user
from datetime import date

router = APIRouter()


@router.get("")
async def get_focus_sessions(db=Depends(get_db), current_user=Depends(get_current_user)):
    rows = await db.fetch(
        """
        SELECT id, user_id, session_date, minutes, reason, goal, created_at
        FROM focus_sessions
        WHERE user_id = $1
        ORDER BY created_at DESC
        """,
        current_user["id"],
    )

    return [
        {
            "id": str(row["id"]),
            "user_id": str(row["user_id"]),
            "date": row["session_date"].isoformat(),
            "minutes": row["minutes"],
            "reason": row["reason"],
            "goal": row["goal"],
            "created_at": row["created_at"],
        }
        for row in rows
    ]


@router.post("")
async def create_focus_session(
    body: FocusCreate,
    db=Depends(get_db),
    current_user=Depends(get_current_user),
):
    try:
        session_date = date.fromisoformat(body.date)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid date format")

    row = await db.fetchrow(
        """
        INSERT INTO focus_sessions (user_id, session_date, minutes, reason, goal)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING id, user_id, session_date, minutes, reason, goal, created_at
        """,
        current_user["id"],
        session_date,
        body.minutes,
        body.reason,
        body.goal,
    )

    return {
        "id": str(row["id"]),
        "user_id": str(row["user_id"]),
        "date": row["session_date"].isoformat(),
        "minutes": row["minutes"],
        "reason": row["reason"],
        "goal": row["goal"],
        "created_at": row["created_at"],
    }