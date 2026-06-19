"""
Admin router: platform management endpoints (admin-only).
"""

import uuid
from typing import Annotated
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, status

from app.database import get_db
from app.middleware.auth import get_current_admin
from app.models.analytics import AnalyticsEvent
from app.models.book import Book
from app.models.flashcard import Flashcard
from app.models.note import Note
from app.models.quiz import Quiz
from app.models.user import User
from app.services.vector_store import delete_book as chroma_delete, rebuild_all

router = APIRouter(prefix="/api/admin", tags=["admin"])


# ─── Routes ───────────────────────────────────────────────────────────────────

@router.get("/books")
async def admin_list_books(
    admin: Annotated[User, Depends(get_current_admin)],
    db: Annotated[any, Depends(get_db)],
) -> list[dict]:
    """List all books with uploader info and index status."""
    pipeline = [
        {"$lookup": {
            "from": "users",
            "localField": "uploaded_by",
            "foreignField": "_id",
            "as": "uploader"
        }},
        {"$unwind": "$uploader"},
        {"$sort": {"created_at": -1}}
    ]
    cursor = db.books.aggregate(pipeline)
    books = []
    async for doc in cursor:
        created_at_val = doc.get("created_at")
        if isinstance(created_at_val, datetime):
            created_at_str = created_at_val.isoformat()
        else:
            created_at_str = str(created_at_val)
        books.append({
            "id": doc["_id"],
            "title": doc["title"],
            "author": doc["author"],
            "filename": doc["filename"],
            "total_pages": doc["total_pages"],
            "category": doc["category"],
            "is_indexed": doc["is_indexed"],
            "created_at": created_at_str,
            "uploader": {
                "id": doc["uploader"]["_id"],
                "name": doc["uploader"]["name"],
                "email": doc["uploader"]["email"],
            }
        })
    return books


@router.delete("/books/{book_id}", status_code=status.HTTP_204_NO_CONTENT)
async def admin_delete_book(
    book_id: str,
    admin: Annotated[User, Depends(get_current_admin)],
    db: Annotated[any, Depends(get_db)],
) -> None:
    """Force-delete any book and all associated data."""
    book_doc = await db.books.find_one({"_id": str(book_id)})
    if not book_doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Book not found.")

    book = Book(**book_doc)

    # Remove PDF file
    from pathlib import Path
    try:
        Path(book.file_path).unlink(missing_ok=True)
    except Exception:
        pass

    # Remove ChromaDB chunks
    chroma_delete(str(book_id))

    await db.books.delete_one({"_id": str(book_id)})


@router.post("/rebuild-embeddings")
async def admin_rebuild_embeddings(
    admin: Annotated[User, Depends(get_current_admin)],
    db: Annotated[any, Depends(get_db)],
) -> dict:
    """
    Rebuild the entire ChromaDB embedding index from scratch.
    Re-indexes all books that have file_path present.
    This is a long-running operation — returns immediately and runs in background.
    """
    from fastapi import BackgroundTasks
    from app.services import rag_pipeline

    # Reset the collection
    rebuild_result = rebuild_all()

    # Fetch all books
    books_cursor = db.books.find()
    books = [Book(**b) for b in await books_cursor.to_list(None)]

    async def _reindex_all() -> None:
        from app.database import get_db as get_db_background
        db_bg = get_db_background()
        for b in books:
            try:
                result = await rag_pipeline.process_and_index_pdf(
                    book_id=b.id,
                    file_path=b.file_path,
                    title=b.title,
                )
                await db_bg.books.update_one({"_id": b.id}, {"$set": {"is_indexed": True}})
            except Exception as exc:
                import logging
                logging.getLogger(__name__).error(f"Re-index failed for {b.id}: {exc}")

    import asyncio
    asyncio.create_task(_reindex_all())

    return {
        "status": "rebuild_started",
        "books_queued": len(books),
        **rebuild_result,
    }


@router.get("/users")
async def admin_list_users(
    admin: Annotated[User, Depends(get_current_admin)],
    db: Annotated[any, Depends(get_db)],
) -> list[dict]:
    """List all registered users."""
    cursor = db.users.find().sort("created_at", -1)
    users = [User(**u) for u in await cursor.to_list(None)]
    return [
        {
            "id": str(u.id),
            "email": u.email,
            "name": u.name,
            "role": u.role,
            "avatar_url": u.avatar_url,
            "created_at": u.created_at.isoformat() if isinstance(u.created_at, datetime) else str(u.created_at),
        }
        for u in users
    ]


@router.get("/stats")
async def admin_platform_stats(
    admin: Annotated[User, Depends(get_current_admin)],
    db: Annotated[any, Depends(get_db)],
) -> dict:
    """Platform-wide statistics."""
    total_users = await db.users.count_documents({})
    total_books = await db.books.count_documents({})
    indexed_books = await db.books.count_documents({"is_indexed": True})
    total_quizzes = await db.quizzes.count_documents({})
    total_flashcards = await db.flashcards.count_documents({})
    total_notes = await db.notes.count_documents({})
    total_events = await db.analytics_events.count_documents({})

    # Event breakdown
    pipeline = [
        {"$group": {
            "_id": "$event_type",
            "count": {"$sum": 1}
        }}
    ]
    cursor = db.analytics_events.aggregate(pipeline)
    event_breakdown = {}
    async for doc in cursor:
        event_breakdown[doc["_id"]] = doc["count"]

    return {
        "total_users": total_users,
        "total_books": total_books,
        "indexed_books": indexed_books,
        "total_quizzes": total_quizzes,
        "total_flashcards": total_flashcards,
        "total_notes": total_notes,
        "total_analytics_events": total_events,
        "events_by_type": event_breakdown,
    }
