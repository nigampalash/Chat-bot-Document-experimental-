import logging
import re
from pathlib import Path
from typing import Optional
import fitz  # PyMuPDF

logger = logging.getLogger(__name__)


def extract_text_from_pdf(file_path: str) -> dict:
    """
    Extract full text, metadata, and chapter info from a PDF.
    Returns a dict with title, author, total_pages, chapters, full_text, pages.
    """
    try:
        doc = fitz.open(file_path)
        metadata = doc.metadata or {}

        title = metadata.get("title", "") or Path(file_path).stem
        author = metadata.get("author", "Unknown Author")
        total_pages = len(doc)

        pages = []
        full_text_parts = []
        chapters = []

        # Extract table of contents if available
        toc = doc.get_toc()
        for toc_item in toc:
            level, chapter_title, page_num = toc_item
            if level == 1:  # Top-level chapters
                chapters.append({"title": chapter_title, "page": page_num})

        # Extract text page by page
        for page_num in range(total_pages):
            page = doc[page_num]
            text = page.get_text("text")
            text = _clean_text(text)
            pages.append({"page_num": page_num + 1, "text": text})
            if text:
                full_text_parts.append(f"[Page {page_num + 1}]\n{text}")

        doc.close()

        return {
            "title": title,
            "author": author,
            "total_pages": total_pages,
            "chapters": chapters,
            "pages": pages,
            "full_text": "\n\n".join(full_text_parts),
        }
    except Exception as e:
        logger.error(f"Error extracting PDF text: {e}")
        raise


def _clean_text(text: str) -> str:
    """Clean extracted PDF text."""
    if not text:
        return ""
    # Remove excessive whitespace
    text = re.sub(r'\n{3,}', '\n\n', text)
    text = re.sub(r'[ \t]+', ' ', text)
    # Remove common PDF artifacts
    text = re.sub(r'(?<=[a-z])-\n(?=[a-z])', '', text)  # hyphenation
    return text.strip()


def chunk_text(text: str, chunk_size: int = 1000, overlap: int = 200) -> list[dict]:
    """
    Split text into overlapping chunks with metadata.
    Returns list of {text, chunk_index, char_start, char_end}.
    """
    if not text:
        return []

    chunks = []
    start = 0
    chunk_index = 0
    text_len = len(text)

    while start < text_len:
        end = min(start + chunk_size, text_len)

        # Try to break at sentence boundary
        if end < text_len:
            # Look for sentence ending in the last 200 chars of chunk
            search_area = text[max(start, end - 200):end]
            for punct in ['. ', '.\n', '! ', '? ']:
                last_punct = search_area.rfind(punct)
                if last_punct != -1:
                    end = max(start, end - 200) + last_punct + len(punct)
                    break

        chunk_text = text[start:end].strip()
        if chunk_text:
            chunks.append({
                "text": chunk_text,
                "chunk_index": chunk_index,
                "char_start": start,
                "char_end": end,
            })
            chunk_index += 1

        start = end - overlap if end < text_len else text_len

    return chunks


def chunk_pdf_by_pages(pages: list[dict], chunk_size: int = 1000, overlap: int = 200) -> list[dict]:
    """
    Create chunks from page-by-page extracted text, preserving page references.
    Returns chunks with page_num metadata.
    """
    chunks = []

    for page_data in pages:
        page_num = page_data["page_num"]
        page_text = page_data["text"]

        if not page_text or len(page_text) < 50:
            continue

        # If page text is small enough, keep as single chunk
        if len(page_text) <= chunk_size:
            chunks.append({
                "text": page_text,
                "page_num": page_num,
                "chunk_index": len(chunks),
            })
        else:
            # Split large pages into multiple chunks
            page_chunks = chunk_text(page_text, chunk_size, overlap)
            for pc in page_chunks:
                chunks.append({
                    "text": pc["text"],
                    "page_num": page_num,
                    "chunk_index": len(chunks),
                })

    return chunks


def extract_page_text(file_path: str, page_num: int) -> str:
    """Extract text from a specific page (1-indexed)."""
    try:
        doc = fitz.open(file_path)
        if page_num < 1 or page_num > len(doc):
            return ""
        page = doc[page_num - 1]
        text = page.get_text("text")
        doc.close()
        return _clean_text(text)
    except Exception as e:
        logger.error(f"Error extracting page {page_num}: {e}")
        return ""


def get_pdf_metadata(file_path: str) -> dict:
    """Extract PDF metadata."""
    try:
        doc = fitz.open(file_path)
        meta = doc.metadata or {}
        page_count = doc.page_count
        doc.close()
        return {
            "title": meta.get("title", ""),
            "author": meta.get("author", ""),
            "subject": meta.get("subject", ""),
            "creator": meta.get("creator", ""),
            "total_pages": page_count,
        }
    except Exception as e:
        logger.error(f"Error reading PDF metadata: {e}")
        return {}


def determine_chapter_for_page(page_num: int, chapters: list[dict]) -> Optional[str]:
    """Find which chapter a page belongs to."""
    if not chapters:
        return None
    current_chapter = None
    for chapter in chapters:
        if chapter["page"] <= page_num:
            current_chapter = chapter["title"]
        else:
            break
    return current_chapter
