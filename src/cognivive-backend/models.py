from pydantic import BaseModel, Field, field_validator
from typing import Optional
from datetime import datetime, date
import uuid
import re

class HabitCreate(BaseModel):

    title:    str  = Field(..., min_length=2, max_length=100)
    schedule: str  = Field(default="Daily")
    user_id:  str  = Field(default="default")

    @field_validator("schedule")
    @classmethod
    def schedule_must_be_valid(cls, v):
        allowed = {"Daily", "Weekdays", "3x/week", "Weekly"}
        if v not in allowed:
            raise ValueError(f"schedule must be one of {allowed}")
        return v


class HabitUpdate(BaseModel):

    title:    Optional[str] = Field(None, min_length=2, max_length=100)
    schedule: Optional[str] = None
    archived: Optional[bool] = None


class HabitResponse(BaseModel):

    id:         str
    user_id:    str
    title:      str
    schedule:   str
    created_at: datetime
    archived:   bool

    completions: dict[str, int] = {}
    streak:      int = 0



class CompletionToggle(BaseModel):

    date: str = Field(..., description="ISO date string YYYY-MM-DD")
    action: str | None = "increment"
    @field_validator("date")
    @classmethod
    def date_must_be_valid(cls, v):
        try:
            date.fromisoformat(v)
        except ValueError:
            raise ValueError("date must be in YYYY-MM-DD format")
        return v



class HabitSummary(BaseModel):

    title:       str
    schedule:    str = "Daily"
    streak:      int = 0
    completions: dict[str, bool] = {}


class CoachRequest(BaseModel):

    habits:    list[HabitSummary]
    mode:      str  = Field(default="daily", description="'daily' or 'weekly'")
    user_name: str  = Field(default="", max_length=50)

    @field_validator("mode")
    @classmethod
    def mode_must_be_valid(cls, v):
        if v not in {"daily", "weekly"}:
            raise ValueError("mode must be 'daily' or 'weekly'")
        return v




class DayStats(BaseModel):
    date:            str
    total_habits:    int
    completed:       int
    completion_rate: float


class AnalyticsResponse(BaseModel):
    total_habits:        int
    top_streak:          int
    best_day_of_week:    str
    last_14_days:        list[DayStats]
    weekly_completion:   float



class UserRegister(BaseModel):
    email: str
    password: str
    name: str | None = None

    @field_validator("password")
    @classmethod
    def password_must_be_strong(cls, v):
        if len(v) < 8:
            raise ValueError("Password must be at least 8 characters")
        if not re.search(r"[A-Z]", v):
            raise ValueError("Password must contain at least one uppercase letter")
        if not re.search(r"[0-9]", v):
            raise ValueError("Password must contain at least one number")
        return v


class UserLogin(BaseModel):
    email: str
    password: str


class UserResponse(BaseModel):
    id: str
    email: str
    name: str | None = None


class Token(BaseModel):
    token: str
    user: UserResponse
    

class FocusCreate(BaseModel):
    date: str = Field(..., description="ISO date string YYYY-MM-DD")
    minutes: int = Field(..., ge=1, le=600)
    reason: str | None = Field(default=None, max_length=120)
    goal: str | None = Field(default=None, max_length=200)

    @field_validator("date")
    @classmethod
    def date_must_be_valid(cls, v):
        try:
            date.fromisoformat(v)
        except ValueError:
            raise ValueError("date must be in YYYY-MM-DD format")
        return v


class FocusResponse(BaseModel):
    id: str
    user_id: str
    date: str
    minutes: int
    reason: str | None = None
    goal: str | None = None
    created_at: datetime

class JournalEntryCreate(BaseModel):
    text:       str   = Field(..., min_length=1, max_length=5000)
    mood:       int   = Field(default=5, ge=1, le=10)
    emotion:    str   = Field(default="neutral", max_length=50)
    emoji:      str   = Field(default="😐", max_length=10)
    confidence: float = Field(default=0.0, ge=0.0, le=1.0)
    scores:     dict[str, float] = {}
    tags:       list[str] = []
