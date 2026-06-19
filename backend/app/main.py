"""
BookBuddy AI — FastAPI application entry point.
"""

import logging
import os
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.config import settings
from app.database import init_db
from app.routers import admin, analytics, auth, books, chat, flashcards, notes, quiz
from app.services.vector_store import init_vector_store

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)-8s | %(name)s | %(message)s",
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application startup and shutdown lifecycle."""
    logger.info("BookBuddy AI starting up…")

    # Ensure upload directory exists
    upload_dir = Path(settings.UPLOAD_DIR)
    upload_dir.mkdir(parents=True, exist_ok=True)
    logger.info(f"Upload directory ready: {upload_dir.resolve()}")

    # Ensure ChromaDB directory exists
    chroma_dir = Path(settings.CHROMA_PERSIST_DIRECTORY)
    chroma_dir.mkdir(parents=True, exist_ok=True)
    logger.info(f"ChromaDB directory ready: {chroma_dir.resolve()}")

    # Initialise database (create tables)
    try:
        await init_db()
        logger.info("Database tables verified/created.")
    except Exception as exc:
        logger.error(f"Database init failed: {exc}")

    # Initialise vector store (ensure collection exists)
    try:
        init_vector_store()
        logger.info("Vector store ready.")
    except Exception as exc:
        logger.warning(f"Vector store init failed (non-fatal): {exc}")

    logger.info("BookBuddy AI is ready to serve requests.")
    yield

    logger.info("BookBuddy AI shutting down.")


app = FastAPI(
    title="BookBuddy AI",
    description=(
        "AI-powered reading companion: upload PDFs, ask questions, "
        "generate quizzes & flashcards, track progress."
    ),
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

# ─── CORS ─────────────────────────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── Routers ──────────────────────────────────────────────────────────────────
app.include_router(auth.router)
app.include_router(books.router)
app.include_router(chat.router)
app.include_router(quiz.router)
app.include_router(flashcards.router)
app.include_router(notes.router)
app.include_router(analytics.router)
app.include_router(admin.router)

# ─── Static files (uploaded PDFs) ─────────────────────────────────────────────
upload_path = Path(settings.UPLOAD_DIR)
upload_path.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=str(upload_path)), name="uploads")


# ─── Health check ─────────────────────────────────────────────────────────────
@app.get("/health", tags=["health"])
async def health_check() -> dict:
    """Simple liveness probe."""
    return {
        "status": "healthy",
        "service": "BookBuddy AI",
        "version": "1.0.0",
    }


@app.get("/", tags=["root"])
async def root() -> dict:
    """API root."""
    return {
        "message": "Welcome to BookBuddy AI API",
        "docs": "/docs",
        "health": "/health",
    }
