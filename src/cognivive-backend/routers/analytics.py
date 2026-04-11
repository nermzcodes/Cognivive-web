from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
from asyncpg import Connection
from datetime import date, timedelta
from collections import defaultdict
import csv, io

from database import get_db
from models import AnalyticsResponse, DayStats
from routers.auth import get_current_user

router = APIRouter()

DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]


@router.get("/", response_model=AnalyticsResponse)
async def get_analytics(
    db: Connection = Depends(get_db),
    current_user=Depends(get_current_user),
):
    user_id = current_user["id"]
    today         = date.today()
    two_weeks_ago = today - timedelta(days=13)

    total_row = await db.fetchrow(
        "SELECT COUNT(*) AS count FROM habits WHERE user_id = $1 AND archived = FALSE",
        user_id,
    )
    total_habits = total_row["count"]

    if total_habits == 0:
        return AnalyticsResponse(
            total_habits=0,
            top_streak=0,
            best_day_of_week="N/A",
            last_14_days=[],
            weekly_completion=0.0,
        )

    daily_rows = await db.fetch(
        """
        SELECT
            d.day::DATE                                    AS date,
            COUNT(DISTINCT h.id)                          AS total_habits,
            COUNT(DISTINCT c.habit_id) FILTER (
                WHERE c.count > 0
            )                                              AS completed
        FROM
            generate_series($1::DATE, $2::DATE, '1 day') AS d(day)
        CROSS JOIN
            habits h
        LEFT JOIN
            completions c
            ON  c.habit_id = h.id
            AND c.date     = d.day
        WHERE
            h.user_id  = $3
            AND h.archived = FALSE
        GROUP BY d.day
        ORDER BY d.day ASC
        """,
        two_weeks_ago,
        today,
        user_id,
    )

    last_14_days = []
    for row in daily_rows:
        total = row["total_habits"]
        done  = row["completed"]
        rate  = round(done / total * 100, 1) if total > 0 else 0.0
        last_14_days.append(DayStats(
            date            = str(row["date"]),
            total_habits    = total,
            completed       = done,
            completion_rate = rate,
        ))

    weekday_rows = await db.fetch(
        """
        SELECT
            EXTRACT(ISODOW FROM c.date) - 1   AS weekday,
            COUNT(*)                           AS completions
        FROM completions c
        JOIN habits h ON h.id = c.habit_id
        WHERE
            h.user_id   = $1
            AND h.archived  = FALSE
            AND c.count > 0
        GROUP BY weekday
        ORDER BY completions DESC
        LIMIT 1
        """,
        user_id,
    )
    best_day = (
        DAY_NAMES[int(weekday_rows[0]["weekday"])]
        if weekday_rows
        else "N/A"
    )

    days_since_monday = today.weekday()
    monday = today - timedelta(days=days_since_monday)

    weekly_row = await db.fetchrow(
        """
        SELECT
            COUNT(DISTINCT h.id) * (CURRENT_DATE - $2 + 1)  AS possible,
            COUNT(DISTINCT (c.habit_id, c.date)) FILTER (
                WHERE c.count > 0
            )                                                 AS done
        FROM habits h
        LEFT JOIN completions c
            ON  c.habit_id = h.id
            AND c.date    BETWEEN $2 AND $3
        WHERE
            h.user_id  = $1
            AND h.archived = FALSE
        """,
        user_id,
        monday,
        today,
    )
    possible = weekly_row["possible"] or 1
    done     = weekly_row["done"]     or 0
    weekly_completion = round(done / possible * 100, 1)

    all_completions = await db.fetch(
        """
        SELECT h.id, c.date
        FROM habits h
        JOIN completions c ON c.habit_id = h.id
        WHERE h.user_id = $1 AND h.archived = FALSE AND c.count > 0
        ORDER BY h.id, c.date DESC
        """,
        user_id,
    )

    by_habit: dict[str, list[date]] = defaultdict(list)
    for row in all_completions:
        by_habit[str(row["id"])].append(row["date"])

    top_streak = 0
    for dates in by_habit.values():
        streak = 0
        for i, d in enumerate(dates):
            expected = today - timedelta(days=i)
            if d == expected:
                streak += 1
            else:
                break
        top_streak = max(top_streak, streak)

    return AnalyticsResponse(
        total_habits      = total_habits,
        top_streak        = top_streak,
        best_day_of_week  = best_day,
        last_14_days      = last_14_days,
        weekly_completion = weekly_completion,
    )


@router.get("/export")
async def export_data(current_user=Depends(get_current_user), db=Depends(get_db)):
    habits = await db.fetch(
        "SELECT title, schedule, created_at FROM habits WHERE user_id = $1 AND archived = false",
        current_user["id"]
    )
    journal = await db.fetch(
        "SELECT created_at, mood, emotion, text FROM journal_entries WHERE user_id = $1 ORDER BY created_at DESC",
        current_user["id"]
    )

    output = io.StringIO()
    w = csv.writer(output)

    output.write("=== HABITS ===\n")
    w.writerow(["Title", "Schedule", "Created"])
    for h in habits:
        w.writerow([h["title"], h["schedule"], str(h["created_at"])[:10]])

    output.write("\n=== JOURNAL ENTRIES ===\n")
    w.writerow(["Date", "Mood", "Emotion", "Entry"])
    for j in journal:
        w.writerow([str(j["created_at"])[:10], j["mood"], j["emotion"], j["text"][:200]])

    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=cognivive-export.csv"}
    )

