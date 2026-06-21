"""
Flashcards router: generate, list, master, delete.
"""

import uuid
from typing import Annotated
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field

from app.database import get_db
from app.middleware.auth import get_current_user
from app.models.book import Book
from app.models.flashcard import Flashcard
from app.models.user import User
from app.services import claude_service
from app.services.vector_store import search_similar

router = APIRouter(prefix="/api/flashcards", tags=["flashcards"])


# ─── Schemas ──────────────────────────────────────────────────────────────────

class GenerateFlashcardsRequest(BaseModel):
    book_id: str = Field(alias="bookId")
    num_cards: int = Field(default=20, ge=5, le=50, alias="numCards")
    topic_hint: str | None = Field(default=None, alias="topic")

    class Config:
        populate_by_name = True
        allow_population_by_field_name = True


def _card_dict(c: Flashcard) -> dict:
    created_at_str = None
    if c.created_at:
        if isinstance(c.created_at, datetime):
            created_at_str = c.created_at.isoformat()
        else:
            created_at_str = str(c.created_at)

    return {
        "id": str(c.id),
        "user_id": str(c.user_id),
        "book_id": str(c.book_id),
        "question": c.question,
        "answer": c.answer,
        "difficulty": c.difficulty,
        "topic": c.topic,
        "mastered": c.mastered,
        "created_at": created_at_str,
    }


# ─── Routes ───────────────────────────────────────────────────────────────────

@router.post("/generate", status_code=status.HTTP_201_CREATED)
async def generate_flashcards(
    body: GenerateFlashcardsRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[any, Depends(get_db)],
) -> list[dict]:
    """Generate flashcards from book content using Claude."""
    book_doc = await db.books.find_one({"_id": body.book_id})
    if not book_doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Book not found.")

    book = Book(**book_doc)
    query = body.topic_hint or f"key concepts from {book.title}"
    context_chunks = search_similar(query=query, book_ids=[body.book_id], n_results=12)

    if not context_chunks:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Book has not been indexed yet. Please wait for processing to complete.",
        )

    try:
        card_data = claude_service.generate_flashcards(
            context_chunks=context_chunks,
            num_cards=body.num_cards,
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Flashcard generation failed: {str(exc)}",
        )

    created_cards: list[Flashcard] = []
    for item in card_data:
        card = Flashcard(
            user_id=current_user.id,
            book_id=body.book_id,
            question=str(item.get("question", ""))[:1000],
            answer=str(item.get("answer", ""))[:2000],
            difficulty=item.get("difficulty", "medium"),
            topic=item.get("topic"),
        )
        created_cards.append(card)

    if created_cards:
        for c in created_cards:
            await db.flashcards.insert_one(c.to_dict())

    return [_card_dict(c) for c in created_cards]


@router.get("/decks")
async def get_flashcard_decks(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[any, Depends(get_db)],
) -> list[dict]:
    """Get all flashcard decks (grouped by book) for the user."""
    cursor = db.flashcards.find({"user_id": current_user.id})
    cards = [Flashcard(**c) for c in await cursor.to_list(None)]
    
    decks_by_book = {}
    for c in cards:
        if c.book_id not in decks_by_book:
            decks_by_book[c.book_id] = []
        decks_by_book[c.book_id].append(c)
        
    result = []
    for book_id, book_cards in decks_by_book.items():
        book_doc = await db.books.find_one({"_id": book_id})
        book_title = book_doc.get("title", "Unknown Book") if book_doc else "Unknown Book"
        
        mastered = sum(1 for c in book_cards if c.mastered)
        total = len(book_cards)
        
        result.append({
            "id": book_id,
            "bookId": book_id,
            "bookTitle": book_title,
            "total": total,
            "mastered": mastered,
            "learning": total - mastered,
            "newCards": 0,
            "flashcards": [_card_dict(c) for c in book_cards]
        })
    return result


@router.get("/decks/{book_id}")
async def get_flashcard_deck(
    book_id: str,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[any, Depends(get_db)],
) -> dict:
    """Get a specific flashcard deck by book ID."""
    book_doc = await db.books.find_one({"_id": book_id})
    if not book_doc:
        raise HTTPException(status_code=404, detail="Book not found")
        
    cursor = db.flashcards.find({"user_id": current_user.id, "book_id": book_id})
    book_cards = [Flashcard(**c) for c in await cursor.to_list(None)]
    
    mastered = sum(1 for c in book_cards if c.mastered)
    total = len(book_cards)
    
    return {
        "id": book_id,
        "bookId": book_id,
        "bookTitle": book_doc.get("title", "Unknown Book"),
        "total": total,
        "mastered": mastered,
        "learning": total - mastered,
        "newCards": 0,
        "flashcards": [_card_dict(c) for c in book_cards]
    }


@router.get("/")
async def list_flashcards(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[any, Depends(get_db)],
    book_id: str | None = None,
    mastered: bool | None = None,
) -> list[dict]:
    """List all flashcards for the current user, optionally filtered by book or mastered status."""
    query = {"user_id": current_user.id}
    if book_id:
        query["book_id"] = book_id
    if mastered is not None:
        query["mastered"] = mastered

    cursor = db.flashcards.find(query).sort("created_at", -1)
    cards = [Flashcard(**c) for c in await cursor.to_list(None)]
    return [_card_dict(c) for c in cards]


@router.put("/{flashcard_id}/master")
async def master_flashcard(
    flashcard_id: str,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[any, Depends(get_db)],
) -> dict:
    """Toggle the mastered flag on a flashcard."""
    card_doc = await db.flashcards.find_one(
        {"_id": str(flashcard_id), "user_id": current_user.id}
    )
    if not card_doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Flashcard not found.")

    card = Flashcard(**card_doc)
    new_mastered = not card.mastered
    await db.flashcards.update_one(
        {"_id": str(flashcard_id)},
        {"$set": {"mastered": new_mastered}}
    )
    card.mastered = new_mastered
    return _card_dict(card)


@router.delete("/{flashcard_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_flashcard(
    flashcard_id: str,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[any, Depends(get_db)],
) -> None:
    """Delete a flashcard belonging to the current user."""
    card_doc = await db.flashcards.find_one(
        {"_id": str(flashcard_id), "user_id": current_user.id}
    )
    if not card_doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Flashcard not found.")
    await db.flashcards.delete_one({"_id": str(flashcard_id)})
