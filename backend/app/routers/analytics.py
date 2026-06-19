"""
Analytics router: dashboard, event logging, reading streak.
"""

import uuid
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel

from app.database import get_db
from app.middleware.auth import get_current_user
from app.models.analytics import AnalyticsEvent
from app.models.book import Book
from app.models.flashcard import Flashcard
from app.models.note import Note
from app.models.progress import ReadingProgress
from app.models.quiz import Quiz
from app.models.user import User

router = APIRouter(prefix="/api/analytics", tags=["analytics"])


# ─── Schemas ──────────────────────────────────────────────────────────────────

class LogEventRequest(BaseModel):
    event_type: str  # read | chat | quiz | flashcard | note
    book_id: str | None = None
    metadata: dict | None = None
    duration_seconds: int | None = None


# ─── Routes ───────────────────────────────────────────────────────────────────

@router.get("/dashboard")
async def get_dashboard(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[any, Depends(get_db)],
) -> dict:
    """Return full analytics dashboard for the current user."""
    uid = current_user.id

    # Total reading time (seconds)
    pipeline = [
        {"$match": {"user_id": uid, "event_type": "read"}},
        {"$group": {"_id": None, "total": {"$sum": "$duration_seconds"}}}
    ]
    cursor = db.analytics_events.aggregate(pipeline)
    res = await cursor.to_list(1)
    total_reading_seconds = res[0]["total"] if res else 0

    # Books read (completion_pct >= 80%)
    books_completed = await db.reading_progress.count_documents(
        {"user_id": uid, "completion_pct": {"$gte": 80}}
    )

    # Total questions asked
    questions_asked = await db.analytics_events.count_documents(
        {"user_id": uid, "event_type": "chat"}
    )

    # Quiz scores
    quizzes_cursor = db.quizzes.find({"user_id": uid, "score": {"$ne": None}})
    quizzes = [Quiz(**q) for q in await quizzes_cursor.to_list(None)]
    avg_quiz_score = (
        round(sum(q.score for q in quizzes) / len(quizzes), 1) if quizzes else None
    )

    # Flashcard mastery
    total_cards = await db.flashcards.count_documents({"user_id": uid})
    mastered_count = await db.flashcards.count_documents({"user_id": uid, "mastered": True})

    # Per-book progress
    progress_pipeline = [
        {"$match": {"user_id": uid}},
        {"$lookup": {
            "from": "books",
            "localField": "book_id",
            "foreignField": "_id",
            "as": "book"
        }},
        {"$unwind": "$book"},
        {"$sort": {"last_read_at": -1}}
    ]
    progress_cursor = db.reading_progress.aggregate(progress_pipeline)
    book_progress = []
    async for doc in progress_cursor:
        last_read_at_val = doc.get("last_read_at")
        if isinstance(last_read_at_val, datetime):
            last_read_at_str = last_read_at_val.isoformat()
        else:
            last_read_at_str = str(last_read_at_val)
        book_progress.append({
            "book_id": doc["book_id"],
            "book_title": doc["book"]["title"],
            "current_page": doc["current_page"],
            "total_pages": doc["book"]["total_pages"],
            "completion_pct": round(doc["completion_pct"], 1),
            "last_read_at": last_read_at_str,
        })

    # Recent events (last 30 days)
    thirty_days_ago = datetime.utcnow() - timedelta(days=30)
    events_cursor = db.analytics_events.find({
        "user_id": uid,
        "created_at": {"$gte": thirty_days_ago}
    }).sort("created_at", -1).limit(100)
    events = [AnalyticsEvent(**e) for e in await events_cursor.to_list(None)]

    # Activity by type (last 30 days)
    activity_by_type: dict[str, int] = defaultdict(int)
    for ev in events:
        activity_by_type[ev.event_type] += 1

    # Notes count
    notes_count = await db.notes.count_documents({"user_id": uid})

    return {
        "user_id": str(uid),
        "total_reading_minutes": round(total_reading_seconds / 60, 1),
        "books_completed": books_completed,
        "questions_asked": questions_asked,
        "avg_quiz_score": avg_quiz_score,
        "quizzes_taken": len(quizzes),
        "flashcards_total": total_cards,
        "flashcards_mastered": mastered_count,
        "notes_count": notes_count,
        "book_progress": book_progress,
        "activity_last_30_days": dict(activity_by_type),
    }


@router.post("/events", status_code=status.HTTP_201_CREATED)
async def log_event(
    body: LogEventRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[any, Depends(get_db)],
) -> dict:
    """Log an analytics event for the current user."""
    valid_types = {"read", "chat", "quiz", "flashcard", "note"}
    if body.event_type not in valid_types:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid event_type. Must be one of: {', '.join(valid_types)}",
        )

    book_uuid = str(body.book_id) if body.book_id else None

    event = AnalyticsEvent(
        user_id=current_user.id,
        event_type=body.event_type,
        book_id=book_uuid,
        event_metadata=body.metadata,
        duration_seconds=body.duration_seconds or 0,
    )
    await db.analytics_events.insert_one(event.to_dict())

    return {
        "id": str(event.id),
        "event_type": event.event_type,
        "created_at": event.created_at.isoformat(),
    }


@router.get("/reading-streak")
async def get_reading_streak(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[any, Depends(get_db)],
) -> dict:
    """
    Calculate the current reading streak (consecutive days with read events).
    Returns current streak, longest streak, and per-day reading data for the last 60 days.
    """
    sixty_days_ago = datetime.utcnow() - timedelta(days=60)

    events_cursor = db.analytics_events.find({
        "user_id": current_user.id,
        "event_type": "read",
        "created_at": {"$gte": sixty_days_ago}
    }).sort("created_at", 1)
    
    timestamps = []
    async for e in events_cursor:
        created_at_val = e.get("created_at")
        if isinstance(created_at_val, datetime):
            timestamps.append(created_at_val)
        elif isinstance(created_at_val, str):
            timestamps.append(datetime.fromisoformat(created_at_val.replace("Z", "+00:00")))

    # Deduplicate by date
    read_dates = sorted({ts.date() for ts in timestamps})

    # Compute current streak
    current_streak = 0
    today = datetime.utcnow().date()
    check_date = today

    for d in reversed(read_dates):
        if d == check_date or d == check_date - timedelta(days=1):
            current_streak += 1
            check_date = d
        else:
            break

    # Compute longest streak
    longest_streak = 0
    run = 0
    prev = None
    for d in read_dates:
        if prev is None or (d - prev).days == 1:
            run += 1
        else:
            run = 1
        longest_streak = max(longest_streak, run)
        prev = d

    # Daily minutes per day (last 60 days)
    pipeline = [
        {"$match": {
            "user_id": current_user.id,
            "event_type": "read",
            "created_at": {"$gte": sixty_days_ago}
        }},
        {"$project": {
            "day": {"$dateToString": {"format": "%Y-%m-%d", "date": "$created_at"}},
            "duration_seconds": 1
        }},
        {"$group": {
            "_id": "$day",
            "seconds": {"$sum": "$duration_seconds"}
        }},
        {"$sort": {"_id": 1}}
    ]
    cursor = db.analytics_events.aggregate(pipeline)
    daily_data = []
    async for doc in cursor:
        daily_data.append({
            "date": doc["_id"],
            "minutes": round(doc["seconds"] / 60, 1)
        })

    return {
        "current_streak": current_streak,
        "longest_streak": longest_streak,
        "total_days_read": len(read_dates),
        "daily_reading": daily_data,
    }
