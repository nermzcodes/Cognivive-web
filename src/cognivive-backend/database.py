import asyncpg
import os
from dotenv import load_dotenv
import logging

load_dotenv()
logger = logging.getLogger(__name__)


_pool: asyncpg.Pool | None = None


async def get_pool() -> asyncpg.Pool:

    global _pool
    if _pool is None:
        database_url = os.getenv("DATABASE_URL")
        if not database_url:
            raise RuntimeError(
                "DATABASE_URL not set. Add it to your .env file.\n"
                "Format: postgresql://user:password@host:port/dbname"
            )
        _pool = await asyncpg.create_pool(
            dsn=database_url,
            min_size=1,
            max_size=5,
            max_inactive_connection_lifetime=30,
            command_timeout=60,
            statement_cache_size=0,
        )
        logger.info("PostgreSQL connection pool created.")
    return _pool


async def get_db():

    pool = await get_pool()
    async with pool.acquire() as connection:
        yield connection


async def create_tables():
    pool = await get_pool()
    async with pool.acquire() as conn:
        await conn.execute("""
            CREATE TABLE IF NOT EXISTS users (
                id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                email       TEXT UNIQUE NOT NULL,
                password    TEXT NOT NULL,
                name        TEXT,
                created_at  TIMESTAMPTZ DEFAULT NOW()
            );

            CREATE TABLE IF NOT EXISTS habits (
                id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                title       TEXT NOT NULL,
                schedule    TEXT NOT NULL DEFAULT 'Daily',
                archived    BOOLEAN NOT NULL DEFAULT FALSE,
                created_at  TIMESTAMPTZ DEFAULT NOW()
            );

            CREATE TABLE IF NOT EXISTS journal_entries (
                id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                text        TEXT NOT NULL,
                mood        INTEGER NOT NULL DEFAULT 5,
                emotion     TEXT,
                emoji       TEXT,
                confidence  FLOAT,
                scores      JSONB,
                tags        TEXT[],
                created_at  TIMESTAMPTZ DEFAULT NOW()
            );

            CREATE TABLE IF NOT EXISTS completions (
                habit_id    UUID NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
                date        DATE NOT NULL,
                count       INTEGER NOT NULL DEFAULT 1,
                PRIMARY KEY (habit_id, date)
            );

            CREATE TABLE IF NOT EXISTS focus_sessions (
                id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                session_date DATE NOT NULL,
                minutes     INTEGER NOT NULL,
                reason      TEXT,
                goal        TEXT,
                created_at  TIMESTAMPTZ DEFAULT NOW()
            );

            CREATE INDEX IF NOT EXISTS idx_journal_user_id ON journal_entries(user_id);
            CREATE INDEX IF NOT EXISTS idx_journal_created_at ON journal_entries(created_at);
            CREATE INDEX IF NOT EXISTS idx_habits_user_id ON habits(user_id);
            CREATE INDEX IF NOT EXISTS idx_completions_habit_id ON completions(habit_id);
            CREATE INDEX IF NOT EXISTS idx_completions_date ON completions(date);
            CREATE INDEX IF NOT EXISTS idx_focus_sessions_user_id ON focus_sessions(user_id);
            CREATE INDEX IF NOT EXISTS idx_focus_sessions_date ON focus_sessions(session_date);
            CREATE INDEX IF NOT EXISTS idx_focus_sessions_created_at ON focus_sessions(created_at);
        """)
        logger.info("Tables and indexes verified.")

