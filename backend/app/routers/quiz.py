"""
Quiz router: generate, list, get, submit, delete.
"""

import uuid
from datetime import datetime, timezone
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field

from app.database import get_db
from app.middleware.auth import get_current_user
from app.models.book import Book
from app.models.quiz import Quiz
from app.models.user import User
from app.services import claude_service
from app.services.vector_store import search_similar

router = APIRouter(prefix="/api/quiz", tags=["quiz"])


# ─── Schemas ──────────────────────────────────────────────────────────────────

class GenerateQuizRequest(BaseModel):
    book_id: str = Field(alias="bookId")
    difficulty: str = Field(default="medium")
    question_types: list[str] = Field(default=["mcq", "true_false", "short_answer"], alias="questionTypes")
    num_questions: int = Field(default=10, ge=3, le=30, alias="numQuestions")
    topic_hint: str | None = Field(default=None, alias="topic")

    class Config:
        populate_by_name = True
        allow_population_by_field_name = True


class SubmitQuizRequest(BaseModel):
    answers: dict[int, str]  # {question_index: user_answer}


def _quiz_dict(q: Quiz) -> dict:
    completed_at_str = None
    if q.completed_at:
        if isinstance(q.completed_at, datetime):
            completed_at_str = q.completed_at.isoformat()
        else:
            completed_at_str = str(q.completed_at)

    created_at_str = None
    if q.created_at:
        if isinstance(q.created_at, datetime):
            created_at_str = q.created_at.isoformat()
        else:
            created_at_str = str(q.created_at)

    return {
        "id": str(q.id),
        "user_id": str(q.user_id),
        "book_id": str(q.book_id),
        "title": q.title,
        "questions": q.questions,
        "score": q.score,
        "total_questions": q.total_questions,
        "difficulty": q.difficulty,
        "completed_at": completed_at_str,
        "created_at": created_at_str,
    }


# ─── Routes ───────────────────────────────────────────────────────────────────

@router.post("/generate", status_code=status.HTTP_201_CREATED)
async def generate_quiz(
    body: GenerateQuizRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[any, Depends(get_db)],
) -> dict:
    """Generate a quiz from book content using Claude."""
    book_doc = await db.books.find_one({"_id": body.book_id})
    if not book_doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Book not found.")

    book = Book(**book_doc)
    query = body.topic_hint or f"key concepts from {book.title}"
    context_chunks = search_similar(query=query, book_ids=[body.book_id], n_results=10)

    if not context_chunks:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Book has not been indexed yet. Please wait for processing to complete.",
        )

    try:
        questions = claude_service.generate_quiz(
            context_chunks=context_chunks,
            difficulty=body.difficulty,
            question_types=body.question_types,
            num_questions=body.num_questions,
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Quiz generation failed: {str(exc)}",
        )

    quiz = Quiz(
        user_id=current_user.id,
        book_id=body.book_id,
        title=f"{book.title} — {body.difficulty.capitalize()} Quiz",
        questions=questions,
        total_questions=len(questions),
        difficulty=body.difficulty,
    )
    await db.quizzes.insert_one(quiz.to_dict())
    return _quiz_dict(quiz)


@router.get("/")
async def list_quizzes(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[any, Depends(get_db)],
) -> list[dict]:
    """List all quizzes for the current user."""
    cursor = db.quizzes.find({"user_id": current_user.id}).sort("created_at", -1)
    quizzes = [Quiz(**q) for q in await cursor.to_list(None)]
    return [_quiz_dict(q) for q in quizzes]


@router.get("/{quiz_id}")
async def get_quiz(
    quiz_id: str,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[any, Depends(get_db)],
) -> dict:
    """Get a specific quiz (must belong to current user)."""
    quiz_doc = await db.quizzes.find_one({"_id": str(quiz_id), "user_id": current_user.id})
    if not quiz_doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Quiz not found.")
    return _quiz_dict(Quiz(**quiz_doc))


@router.post("/{quiz_id}/submit")
async def submit_quiz(
    quiz_id: str,
    body: SubmitQuizRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[any, Depends(get_db)],
) -> dict:
    """
    Submit answers for a quiz and calculate the score.
    For MCQ and True/False, answers are compared case-insensitively.
    Short-answer questions get a partial match credit.
    """
    quiz_doc = await db.quizzes.find_one({"_id": str(quiz_id), "user_id": current_user.id})
    if not quiz_doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Quiz not found.")

    quiz = Quiz(**quiz_doc)
    if quiz.completed_at is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT, detail="Quiz already submitted."
        )

    questions = quiz.questions
    correct = 0
    graded: list[dict] = []

    for idx, question in enumerate(questions):
        user_answer = body.answers.get(idx, "").strip().lower()
        correct_answer = str(question.get("correct_answer", "")).strip().lower()
        q_type = question.get("type", "mcq")

        if q_type in ("mcq", "true_false"):
            is_correct = user_answer == correct_answer
        else:
            # Short answer: check if key words are present
            is_correct = correct_answer in user_answer or user_answer in correct_answer

        if is_correct:
            correct += 1

        graded.append(
            {
                "question": question.get("question"),
                "user_answer": body.answers.get(idx, ""),
                "correct_answer": question.get("correct_answer"),
                "is_correct": is_correct,
                "explanation": question.get("explanation", ""),
            }
        )

    score = round((correct / len(questions)) * 100, 1) if questions else 0.0
    completed_at = datetime.utcnow()

    await db.quizzes.update_one(
        {"_id": str(quiz_id)},
        {"$set": {"score": score, "completed_at": completed_at}}
    )

    return {
        "quiz_id": str(quiz_id),
        "score": score,
        "correct": correct,
        "total": len(questions),
        "graded": graded,
        "completed_at": completed_at.isoformat(),
    }


@router.delete("/{quiz_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_quiz(
    quiz_id: str,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[any, Depends(get_db)],
) -> None:
    """Delete a quiz belonging to the current user."""
    quiz_doc = await db.quizzes.find_one({"_id": str(quiz_id), "user_id": current_user.id})
    if not quiz_doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Quiz not found.")
    await db.quizzes.delete_one({"_id": str(quiz_id)})
