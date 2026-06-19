"""
Notes router: AI generate, list, create manual, update, delete.
"""

import uuid
from typing import Annotated
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field

from app.database import get_db
from app.middleware.auth import get_current_user
from app.models.book import Book
from app.models.note import Note
from app.models.user import User
from app.services import claude_service
from app.services.vector_store import search_similar

router = APIRouter(prefix="/api/notes", tags=["notes"])


# ─── Schemas ──────────────────────────────────────────────────────────────────

class GenerateNotesRequest(BaseModel):
    book_id: str = Field(alias="bookId")
    chapter_hint: str | None = Field(default=None, alias="topic")
    style: str | None = None

    class Config:
        populate_by_name = True
        allow_population_by_field_name = True


class CreateNoteRequest(BaseModel):
    book_id: str
    content: str = Field(min_length=1)
    page_ref: int | None = None
    chapter_ref: str | None = None


class UpdateNoteRequest(BaseModel):
    content: str | None = None
    page_ref: int | None = None
    chapter_ref: str | None = None


def _note_dict(n: Note) -> dict:
    created_at_str = None
    if n.created_at:
        if isinstance(n.created_at, datetime):
            created_at_str = n.created_at.isoformat()
        else:
            created_at_str = str(n.created_at)

    updated_at_str = None
    if n.updated_at:
        if isinstance(n.updated_at, datetime):
            updated_at_str = n.updated_at.isoformat()
        else:
            updated_at_str = str(n.updated_at)

    return {
        "id": str(n.id),
        "user_id": str(n.user_id),
        "book_id": str(n.book_id),
        "content": n.content,
        "page_ref": n.page_ref,
        "chapter_ref": n.chapter_ref,
        "created_at": created_at_str,
        "updated_at": updated_at_str,
    }


# ─── Routes ───────────────────────────────────────────────────────────────────

@router.post("/generate", status_code=status.HTTP_201_CREATED)
async def generate_notes(
    body: GenerateNotesRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[any, Depends(get_db)],
) -> dict:
    """
    AI-generate structured study notes for a book (or specific chapter).
    Saves the raw notes as a single Note record and returns the structured output.
    """
    book_doc = await db.books.find_one({"_id": body.book_id})
    if not book_doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Book not found.")

    book = Book(**book_doc)
    query = body.chapter_hint or f"main concepts and summary of {book.title}"
    context_chunks = search_similar(query=query, book_ids=[body.book_id], n_results=12)

    if not context_chunks:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Book has not been indexed yet. Please wait for processing to complete.",
        )

    try:
        notes_data = claude_service.generate_notes(
            context_chunks=context_chunks,
            book_title=book.title,
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Notes generation failed: {str(exc)}",
        )

    # Build a markdown string from the structured output to persist
    sections = notes_data.get("sections", [])
    md_parts = [f"# {notes_data.get('title', book.title)}\n"]
    for section in sections:
        heading = section.get("heading", "")
        content = section.get("content", "")
        page_refs = section.get("page_refs", [])
        ref_str = f" (Pages: {', '.join(str(p) for p in page_refs)})" if page_refs else ""
        md_parts.append(f"\n## {heading}{ref_str}\n\n{content}")

    note = Note(
        user_id=current_user.id,
        book_id=body.book_id,
        content="\n".join(md_parts),
        chapter_ref=body.chapter_hint,
    )
    await db.notes.insert_one(note.to_dict())

    return {
        "note": _note_dict(note),
        "structured": notes_data,
    }


@router.get("/")
async def list_notes(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[any, Depends(get_db)],
    book_id: str | None = None,
) -> list[dict]:
    """List notes for the current user, optionally filtered by book."""
    query = {"user_id": current_user.id}
    if book_id:
        query["book_id"] = book_id

    cursor = db.notes.find(query).sort("created_at", -1)
    notes = [Note(**n) for n in await cursor.to_list(None)]
    return [_note_dict(n) for n in notes]


@router.post("/", status_code=status.HTTP_201_CREATED)
async def create_note(
    body: CreateNoteRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[any, Depends(get_db)],
) -> dict:
    """Create a manual note."""
    book_doc = await db.books.find_one({"_id": body.book_id})
    if not book_doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Book not found.")

    note = Note(
        user_id=current_user.id,
        book_id=body.book_id,
        content=body.content,
        page_ref=body.page_ref,
        chapter_ref=body.chapter_ref,
    )
    await db.notes.insert_one(note.to_dict())
    return _note_dict(note)


@router.put("/{note_id}")
async def update_note(
    note_id: str,
    body: UpdateNoteRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[any, Depends(get_db)],
) -> dict:
    """Update a note's content or references."""
    note_doc = await db.notes.find_one({"_id": str(note_id), "user_id": current_user.id})
    if not note_doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Note not found.")

    note = Note(**note_doc)
    update_fields = {}
    if body.content is not None:
        note.content = body.content
        update_fields["content"] = body.content
    if body.page_ref is not None:
        note.page_ref = body.page_ref
        update_fields["page_ref"] = body.page_ref
    if body.chapter_ref is not None:
        note.chapter_ref = body.chapter_ref
        update_fields["chapter_ref"] = body.chapter_ref

    if update_fields:
        update_fields["updated_at"] = datetime.utcnow()
        await db.notes.update_one({"_id": str(note_id)}, {"$set": update_fields})
        note.updated_at = update_fields["updated_at"]

    return _note_dict(note)


@router.delete("/{note_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_note(
    note_id: str,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[any, Depends(get_db)],
) -> None:
    """Delete a note belonging to the current user."""
    note_doc = await db.notes.find_one({"_id": str(note_id), "user_id": current_user.id})
    if not note_doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Note not found.")
    await db.notes.delete_one({"_id": str(note_id)})
