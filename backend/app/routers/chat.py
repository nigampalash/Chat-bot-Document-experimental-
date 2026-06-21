"""
Chat router: RAG queries, session management, message history.
"""

import uuid
from typing import Annotated
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel

from app.database import get_db
from app.middleware.auth import get_current_user
from app.models.chat import ChatSession, ChatMessage
from app.models.user import User
from app.services import rag_pipeline

router = APIRouter(prefix="/api/chat", tags=["chat"])

VALID_MODES = {"simple", "genz", "exam", "interview", "revision"}


# ─── Schemas ──────────────────────────────────────────────────────────────────

class AskRequest(BaseModel):
    question: str
    book_ids: list[str] = []
    mode: str = "simple"
    session_id: str | None = None


class CreateSessionRequest(BaseModel):
    book_id: str | None = None
    mode: str = "simple"
    title: str | None = None


def _session_dict(s: ChatSession) -> dict:
    created_at_val = s.created_at
    if isinstance(created_at_val, datetime):
        created_at_str = created_at_val.isoformat()
    else:
        created_at_str = str(created_at_val)
    return {
        "id": str(s.id),
        "user_id": str(s.user_id),
        "book_id": str(s.book_id) if s.book_id else None,
        "title": s.title,
        "mode": s.mode,
        "created_at": created_at_str,
    }


def _message_dict(m: ChatMessage) -> dict:
    created_at_val = m.created_at
    if isinstance(created_at_val, datetime):
        created_at_str = created_at_val.isoformat()
    else:
        created_at_str = str(created_at_val)
    return {
        "id": str(m.id),
        "session_id": str(m.session_id),
        "role": m.role,
        "content": m.content,
        "citations": m.citations,
        "created_at": created_at_str,
    }


# ─── Routes ───────────────────────────────────────────────────────────────────

@router.post("/ask")
async def ask(
    body: AskRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[any, Depends(get_db)],
) -> dict:
    """
    Main RAG endpoint. Runs semantic search + Claude generation.
    Optionally logs messages to an existing or new chat session.
    """
    mode = body.mode if body.mode in VALID_MODES else "simple"

    if not body.question.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Question cannot be empty."
        )

    # Resolve or create session
    session: ChatSession | None = None
    if body.session_id:
        sess_doc = await db.chat_sessions.find_one(
            {"_id": str(body.session_id), "user_id": current_user.id}
        )
        if sess_doc:
            session = ChatSession(**sess_doc)

    if session is None:
        book_id_val = body.book_ids[0] if body.book_ids else None
        session = ChatSession(
            user_id=current_user.id,
            book_id=book_id_val,
            mode=mode,
            title=body.question[:100],
        )
        await db.chat_sessions.insert_one(session.to_dict())

    # Save user message
    user_msg = ChatMessage(
        session_id=session.id,
        role="user",
        content=body.question,
    )
    await db.chat_messages.insert_one(user_msg.to_dict())

    # Run RAG
    try:
        from fastapi.concurrency import run_in_threadpool
        response = await run_in_threadpool(
            rag_pipeline.query_rag,
            question=body.question,
            book_ids=body.book_ids,
            mode=mode,
            user_id=str(current_user.id),
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"AI generation failed: {str(exc)}",
        )

    # Save assistant message
    assistant_msg = ChatMessage(
        session_id=session.id,
        role="assistant",
        content=response["answer"],
        citations={"citations": response.get("citations", [])},
    )
    await db.chat_messages.insert_one(assistant_msg.to_dict())

    return {
        "session_id": str(session.id),
        "answer": response["answer"],
        "citations": response.get("citations", []),
        "sources": response.get("sources", []),
        "mode": mode,
        "user_message_id": str(user_msg.id),
        "assistant_message_id": str(assistant_msg.id),
    }


@router.get("/sessions")
async def list_sessions(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[any, Depends(get_db)],
) -> list[dict]:
    """List all chat sessions for the current user."""
    cursor = db.chat_sessions.find({"user_id": current_user.id}).sort("created_at", -1)
    sessions = [ChatSession(**s) for s in await cursor.to_list(None)]
    return [_session_dict(s) for s in sessions]


@router.post("/sessions", status_code=status.HTTP_201_CREATED)
async def create_session(
    body: CreateSessionRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[any, Depends(get_db)],
) -> dict:
    """Create a new chat session."""
    mode = body.mode if body.mode in VALID_MODES else "simple"
    book_id = body.book_id if body.book_id else None

    session = ChatSession(
        user_id=current_user.id,
        book_id=book_id,
        mode=mode,
        title=body.title,
    )
    await db.chat_sessions.insert_one(session.to_dict())
    return _session_dict(session)


@router.get("/sessions/{session_id}/messages")
async def get_session_messages(
    session_id: str,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[any, Depends(get_db)],
) -> list[dict]:
    """Return all messages for a session (must belong to current user)."""
    sess_doc = await db.chat_sessions.find_one({"_id": str(session_id), "user_id": current_user.id})
    if not sess_doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found.")

    cursor = db.chat_messages.find({"session_id": str(session_id)}).sort("created_at", 1)
    messages = [ChatMessage(**m) for m in await cursor.to_list(None)]
    return [_message_dict(m) for m in messages]


@router.delete("/sessions/{session_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_session(
    session_id: str,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[any, Depends(get_db)],
) -> None:
    """Delete a chat session and all its messages."""
    sess_doc = await db.chat_sessions.find_one({"_id": str(session_id), "user_id": current_user.id})
    if not sess_doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found.")

    await db.chat_messages.delete_many({"session_id": str(session_id)})
    await db.chat_sessions.delete_one({"_id": str(session_id)})
