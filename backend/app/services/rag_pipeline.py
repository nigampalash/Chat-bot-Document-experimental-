import logging
from typing import Optional
from app.services.pdf_processor import (
    extract_text_from_pdf,
    chunk_pdf_by_pages,
    determine_chapter_for_page,
)
from app.services.vector_store import add_book_chunks, search_similar
from app.services.claude_service import generate_response

logger = logging.getLogger(__name__)


async def process_and_index_pdf(
    book_id: str,
    file_path: str,
    title: str,
) -> dict:
    """
    Full RAG pipeline: Extract PDF → Chunk → Embed → Store in ChromaDB.
    Returns {success, chunk_count, total_pages, title, author}.
    """
    try:
        logger.info(f"Starting PDF processing for book {book_id}: {title}")

        # Step 1: Extract text from PDF
        pdf_data = extract_text_from_pdf(file_path)
        total_pages = pdf_data["total_pages"]
        chapters = pdf_data.get("chapters", [])
        pages = pdf_data.get("pages", [])

        logger.info(f"Extracted {total_pages} pages from {title}")

        # Step 2: Create chunks with page metadata
        raw_chunks = chunk_pdf_by_pages(pages, chunk_size=1000, overlap=200)

        # Step 3: Enrich chunks with chapter info
        enriched_chunks = []
        for chunk in raw_chunks:
            chapter = determine_chapter_for_page(chunk["page_num"], chapters)
            enriched_chunks.append({
                **chunk,
                "chapter": chapter or "",
            })

        logger.info(f"Created {len(enriched_chunks)} chunks for {title}")

        # Step 4: Store in ChromaDB (embeddings generated automatically)
        chunk_count = add_book_chunks(book_id, title, enriched_chunks)

        logger.info(f"Indexed {chunk_count} chunks for book {book_id}")

        return {
            "success": True,
            "chunk_count": chunk_count,
            "total_pages": total_pages,
            "title": pdf_data.get("title", title),
            "author": pdf_data.get("author", "Unknown"),
            "chapters": chapters,
        }

    except Exception as e:
        logger.error(f"Error processing PDF {book_id}: {e}")
        return {
            "success": False,
            "error": str(e),
            "chunk_count": 0,
            "total_pages": 0,
        }


def query_rag(
    question: str,
    book_ids: Optional[list[str]] = None,
    mode: str = "simple",
    n_results: int = 5,
    user_id: Optional[str] = None,
) -> dict:
    """
    Full RAG query: Embed question → Search ChromaDB → Send to Claude → Return grounded response.
    Returns {answer, citations, mode, context_used}.
    """
    try:
        # Step 1: Semantic search for relevant chunks
        context_chunks = search_similar(
            query=question,
            book_ids=book_ids,
            n_results=n_results,
        )

        logger.info(f"Found {len(context_chunks)} relevant chunks for query: {question[:50]}...")

        # Step 2: Generate response with Claude
        result = generate_response(
            query=question,
            context_chunks=context_chunks,
            mode=mode,
        )

        return {
            **result,
            "context_chunks_count": len(context_chunks),
        }

    except Exception as e:
        logger.error(f"Error in RAG query: {e}")
        return {
            "answer": "I encountered an error while searching the books. Please try again.",
            "citations": [],
            "mode": mode,
            "context_chunks_count": 0,
        }
