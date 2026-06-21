"""
Books router: upload, list, retrieve, delete, progress, file serve.
"""

import os
import uuid
import shutil
import asyncio
from pathlib import Path
from typing import Annotated
from datetime import datetime

import aiofiles
from fastapi import (
    APIRouter, BackgroundTasks, Depends, File, Form,
    HTTPException, UploadFile, status,
)
from fastapi.responses import FileResponse
from pydantic import BaseModel

from app.config import settings
from app.database import get_db
from app.middleware.auth import get_current_user, get_current_admin
from app.models.book import Book
from app.models.progress import ReadingProgress
from app.models.user import User
from app.services import rag_pipeline
from app.services.vector_store import delete_book as chroma_delete_book

router = APIRouter(prefix="/api/books", tags=["books"])

ALLOWED_CONTENT_TYPES = {"application/pdf"}


# ─── Schemas ──────────────────────────────────────────────────────────────────

class ProgressUpdate(BaseModel):
    current_page: int
    total_pages: int | None = None


def _book_dict(book: Book, progress: ReadingProgress | None = None) -> dict:
    created_at_val = book.created_at
    if isinstance(created_at_val, datetime):
        created_at_str = created_at_val.isoformat()
    else:
        created_at_str = str(created_at_val)

    data = {
        "id": str(book.id),
        "title": book.title,
        "author": book.author,
        "filename": book.filename,
        "total_pages": book.total_pages,
        "uploaded_by": str(book.uploaded_by),
        "category": book.category,
        "cover_color": book.cover_color,
        "description": book.description,
        "is_indexed": book.is_indexed,
        "created_at": created_at_str,
    }
    if progress:
        last_read_at_val = progress.last_read_at
        if isinstance(last_read_at_val, datetime):
            last_read_at_str = last_read_at_val.isoformat()
        else:
            last_read_at_str = str(last_read_at_val)
        data["progress"] = {
            "current_page": progress.current_page,
            "completion_pct": round(progress.completion_pct, 1),
            "last_read_at": last_read_at_str,
        }
    else:
        data["progress"] = None
    return data


async def _index_book_background(book_id: str, file_path: str, title: str) -> None:
    """Background task: run RAG indexing and update book.is_indexed."""
    try:
        result = await rag_pipeline.process_and_index_pdf(
            book_id=book_id, file_path=file_path, title=title
        )
        db = get_db()
        update_fields = {"is_indexed": True}
        if result.get("total_pages"):
            update_fields["total_pages"] = result["total_pages"]
        if result.get("author"):
            update_fields["author"] = result["author"]
        await db.books.update_one({"_id": book_id}, {"$set": update_fields})
    except Exception as exc:
        import logging
        logging.getLogger(__name__).error(f"Background indexing failed for {book_id}: {exc}")


# ─── Routes ───────────────────────────────────────────────────────────────────

@router.get("/")
async def list_books(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[any, Depends(get_db)],
) -> list[dict]:
    """List all books with the current user's reading progress."""
    books_cursor = db.books.find().sort("created_at", -1)
    books = [Book(**b) for b in await books_cursor.to_list(None)]

    progress_cursor = db.reading_progress.find({"user_id": current_user.id})
    progress_map = {p["book_id"]: ReadingProgress(**p) for p in await progress_cursor.to_list(None)}

    return [_book_dict(b, progress_map.get(b.id)) for b in books]


@router.post("/upload", status_code=status.HTTP_201_CREATED)
async def upload_book(
    background_tasks: BackgroundTasks,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[any, Depends(get_db)],
    file: UploadFile = File(...),
    title: str = Form(default=""),
    category: str = Form(default=""),
    cover_color: str = Form(default="#6366f1"),
    description: str = Form(default=""),
) -> dict:
    """Upload a PDF book and kick off background RAG indexing."""
    if file.content_type not in ALLOWED_CONTENT_TYPES:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail="Only PDF files are accepted.",
        )

    # Read and size-check
    content = await file.read()
    if len(content) > settings.MAX_FILE_SIZE:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File too large. Maximum size is {settings.MAX_FILE_SIZE // 1024 // 1024} MB.",
        )

    book_id = str(uuid.uuid4())
    upload_dir = Path(settings.UPLOAD_DIR)
    upload_dir.mkdir(parents=True, exist_ok=True)

    safe_filename = f"{book_id}_{file.filename.replace(' ', '_')}"
    file_path = upload_dir / safe_filename

    async with aiofiles.open(str(file_path), "wb") as f:
        await f.write(content)

    # Derive title
    effective_title = title.strip() or Path(file.filename).stem

    book = Book(
        id=book_id,
        title=effective_title,
        filename=file.filename,
        file_path=str(file_path),
        uploaded_by=current_user.id,
        category=category or None,
        cover_color=cover_color,
        description=description or None,
        total_pages=0,
        is_indexed=False,
    )
    await db.books.insert_one(book.to_dict())

    # Queue background indexing
    background_tasks.add_task(
        _index_book_background,
        str(book_id),
        str(file_path),
        effective_title,
    )

    return _book_dict(book)


@router.get("/{book_id}")
async def get_book(
    book_id: str,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[any, Depends(get_db)],
) -> dict:
    """Get book details and current user's reading progress."""
    book_doc = await db.books.find_one({"_id": str(book_id)})
    if not book_doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Book not found.")

    book = Book(**book_doc)
    prog_doc = await db.reading_progress.find_one(
        {"user_id": current_user.id, "book_id": str(book_id)}
    )
    progress = ReadingProgress(**prog_doc) if prog_doc else None
    return _book_dict(book, progress)


@router.delete("/{book_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_book(
    book_id: str,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[any, Depends(get_db)],
) -> None:
    """Delete a book (uploader or admin only)."""
    book_doc = await db.books.find_one({"_id": str(book_id)})
    if not book_doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Book not found.")

    book = Book(**book_doc)
    if book.uploaded_by != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Permission denied.")

    # Remove file
    try:
        Path(book.file_path).unlink(missing_ok=True)
    except Exception:
        pass

    # Remove ChromaDB chunks
    chroma_delete_book(str(book_id))

    await db.books.delete_one({"_id": str(book_id)})


@router.put("/{book_id}/progress")
async def update_progress(
    book_id: str,
    body: ProgressUpdate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[any, Depends(get_db)],
) -> dict:
    """Create or update reading progress for the current user."""
    book_doc = await db.books.find_one({"_id": str(book_id)})
    if not book_doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Book not found.")

    book = Book(**book_doc)

    prog_doc = await db.reading_progress.find_one(
        {"user_id": current_user.id, "book_id": str(book_id)}
    )
    progress = ReadingProgress(**prog_doc) if prog_doc else None

    total = body.total_pages or book.total_pages or 1
    pct = min(100.0, (body.current_page / total) * 100)
    last_read_at = datetime.utcnow()

    if progress:
        await db.reading_progress.update_one(
            {"_id": progress.id},
            {
                "$set": {
                    "current_page": body.current_page,
                    "completion_pct": pct,
                    "last_read_at": last_read_at,
                }
            }
        )
    else:
        progress = ReadingProgress(
            user_id=current_user.id,
            book_id=str(book_id),
            current_page=body.current_page,
            completion_pct=pct,
            last_read_at=last_read_at,
        )
        await db.reading_progress.insert_one(progress.to_dict())

    return {
        "book_id": str(book_id),
        "current_page": body.current_page,
        "completion_pct": round(pct, 1),
        "last_read_at": last_read_at.isoformat(),
    }


from fastapi import Request
from app.middleware.auth import verify_token

@router.get("/{book_id}/file")
async def serve_book_file(
    book_id: str,
    request: Request,
    db: Annotated[any, Depends(get_db)],
    token: str | None = None,
) -> FileResponse:
    """Serve the raw PDF file for in-browser reading."""
    auth_header = request.headers.get("Authorization")
    if auth_header and auth_header.startswith("Bearer "):
        token_to_verify = auth_header.split(" ")[1]
    else:
        token_to_verify = token

    if not token_to_verify:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated")
    
    payload = verify_token(token_to_verify)
    if not payload:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")

    book_doc = await db.books.find_one({"_id": str(book_id)})
    if not book_doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Book not found.")

    book = Book(**book_doc)
    file_path = Path(book.file_path)
    if not file_path.exists():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="PDF file not found on server."
        )

    return FileResponse(
        path=str(file_path),
        media_type="application/pdf",
        filename=book.filename,
    )
