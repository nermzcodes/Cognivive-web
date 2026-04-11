from fastapi import APIRouter, Depends, HTTPException
from asyncpg import Connection
import uuid
from datetime import date, datetime

from database import get_db
from models import HabitCreate, HabitUpdate, HabitResponse, CompletionToggle
from routers.auth import get_current_user

router   = APIRouter()


def _compute_streak(completions: dict) -> int:
    streak = 0
    today  = date.today()
    for i in range(3650):
        key = str(datetime.fromordinal(today.toordinal() - i).date())
        if completions.get(key):
            streak += 1
        else:
            break
    return streak


async def _fetch_habit_with_completions(db, habit_id: str) -> HabitResponse | None:
    habit = await db.fetchrow("SELECT * FROM habits WHERE id = $1", uuid.UUID(habit_id))
    if not habit:
        return None

    rows = await db.fetch(
       "SELECT date, count FROM completions WHERE habit_id = $1",
       uuid.UUID(habit_id)
   )
    completions = {str(r["date"]): r["count"] for r in rows}
    streak      = _compute_streak(completions)

    return HabitResponse(
        id          = str(habit["id"]),
        user_id     = str(habit["user_id"]),
        title       = habit["title"],
        schedule    = habit["schedule"],
        created_at  = habit["created_at"],
        archived    = habit.get("archived", False),
        completions = completions,
        streak      = streak,
    )


@router.get("/", response_model=list[HabitResponse])
async def list_habits(
    db:   Connection = Depends(get_db),
    user: dict       = Depends(get_current_user),
):
    habit_rows = await db.fetch(
        """
        SELECT id FROM habits
        WHERE user_id = $1 AND archived = FALSE
        ORDER BY created_at DESC
        """,
        user["id"],
    )

    results = []
    for row in habit_rows:
        h = await _fetch_habit_with_completions(db, str(row["id"]))
        if h:
            results.append(h)
    return results


@router.post("/", response_model=HabitResponse, status_code=201)
async def create_habit(
    body: HabitCreate,
    db:   Connection = Depends(get_db),
    user: dict       = Depends(get_current_user),
):
    row = await db.fetchrow(
        """
        INSERT INTO habits (user_id, title, schedule)
        VALUES ($1, $2, $3)
        RETURNING *
        """,
        user["id"],
        body.title,
        body.schedule,
    )

    return HabitResponse(
        id          = str(row["id"]),
        user_id     = str(row["user_id"]),
        title       = row["title"],
        schedule    = row["schedule"],
        created_at  = row["created_at"],
        archived    = row.get("archived", False),
        completions = {},
        streak      = 0,
    )


@router.patch("/{habit_id}", response_model=HabitResponse)
async def update_habit(
    habit_id: str,
    body:     HabitUpdate,
    db:       Connection = Depends(get_db),
    user:     dict       = Depends(get_current_user),
):
    updates = {}
    if body.title    is not None: updates["title"]    = body.title
    if body.schedule is not None: updates["schedule"] = body.schedule
    if body.archived is not None: updates["archived"] = body.archived

    if not updates:
        raise HTTPException(status_code=400, detail="No fields to update")

    set_clause = ", ".join(f"{k} = ${i+2}" for i, k in enumerate(updates))
    values     = list(updates.values())

    result = await db.execute(
        f"UPDATE habits SET {set_clause} WHERE id = $1 AND user_id = $2",
        uuid.UUID(habit_id), user["id"], *values,
    )
    if result == "UPDATE 0":
        raise HTTPException(status_code=404, detail="Habit not found")

    habit = await _fetch_habit_with_completions(db, habit_id)
    if not habit:
        raise HTTPException(status_code=404, detail="Habit not found")
    return habit


@router.delete("/{habit_id}", status_code=204)
async def delete_habit(
    habit_id: str,
    db:       Connection = Depends(get_db),
    user:     dict       = Depends(get_current_user),
):
    result = await db.execute(
        "DELETE FROM habits WHERE id = $1 AND user_id = $2",
        uuid.UUID(habit_id), user["id"],
    )
    if result == "DELETE 0":
        raise HTTPException(status_code=404, detail="Habit not found")


@router.post("/{habit_id}/complete", response_model=HabitResponse)
async def toggle_completion(
    habit_id: str,
    body:     CompletionToggle,
    db:       Connection = Depends(get_db),
    user:     dict       = Depends(get_current_user),
):
    habit = await db.fetchrow(
        "SELECT id FROM habits WHERE id = $1 AND user_id = $2",
        uuid.UUID(habit_id), user["id"],
    )
    if not habit:
        raise HTTPException(status_code=404, detail="Habit not found")

    target_date = date.fromisoformat(body.date)
    action = body.action or "increment"

    existing = await db.fetchrow(
        "SELECT count FROM completions WHERE habit_id = $1 AND date = $2",
        uuid.UUID(habit_id), target_date,
    )

    if action == "decrement":
        if existing and existing["count"] > 1:
            await db.execute(
                "UPDATE completions SET count = count - 1 WHERE habit_id = $1 AND date = $2",
                uuid.UUID(habit_id), target_date,
            )
        elif existing:
            await db.execute(
                "DELETE FROM completions WHERE habit_id = $1 AND date = $2",
                uuid.UUID(habit_id), target_date,
            )
    else:
        if existing:
            await db.execute(
                "UPDATE completions SET count = count + 1 WHERE habit_id = $1 AND date = $2",
                uuid.UUID(habit_id), target_date,
            )
        else:
            await db.execute(
                "INSERT INTO completions (habit_id, date, count) VALUES ($1, $2, 1)",
                uuid.UUID(habit_id), target_date,
            )

    result = await _fetch_habit_with_completions(db, habit_id)
    if not result:
        raise HTTPException(status_code=404, detail="Habit not found")
    return result

