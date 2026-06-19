import logging
import chromadb
from chromadb.config import Settings as ChromaSettings
from typing import Optional
from app.config import settings

logger = logging.getLogger(__name__)

COLLECTION_NAME = "bookbuddy_books"


def get_chroma_client():
    """Get ChromaDB client - persistent local storage."""
    try:
        client = chromadb.PersistentClient(
            path=settings.CHROMA_PERSIST_DIRECTORY,
            settings=ChromaSettings(anonymized_telemetry=False),
        )
        return client
    except Exception as e:
        logger.error(f"Failed to connect to ChromaDB: {e}")
        raise


def get_collection():
    """Get or create the BookBuddy collection."""
    client = get_chroma_client()
    collection = client.get_or_create_collection(
        name=COLLECTION_NAME,
        metadata={"hnsw:space": "cosine"},
    )
    return collection


def add_book_chunks(book_id: str, book_title: str, chunks: list[dict]) -> int:
    """
    Add book text chunks to ChromaDB.
    Each chunk dict: {text, page_num, chunk_index, chapter (optional)}
    Returns number of chunks added.
    """
    if not chunks:
        return 0

    collection = get_collection()

    documents = []
    metadatas = []
    ids = []

    for chunk in chunks:
        chunk_id = f"{book_id}_chunk_{chunk['chunk_index']}"
        documents.append(chunk["text"])
        metadatas.append({
            "book_id": book_id,
            "book_title": book_title,
            "page_num": chunk.get("page_num", 0),
            "chunk_index": chunk.get("chunk_index", 0),
            "chapter": chunk.get("chapter", ""),
        })
        ids.append(chunk_id)

    # Add in batches of 100
    batch_size = 100
    total_added = 0
    for i in range(0, len(documents), batch_size):
        batch_docs = documents[i:i + batch_size]
        batch_metas = metadatas[i:i + batch_size]
        batch_ids = ids[i:i + batch_size]
        try:
            collection.add(
                documents=batch_docs,
                metadatas=batch_metas,
                ids=batch_ids,
            )
            total_added += len(batch_docs)
        except Exception as e:
            logger.error(f"Error adding batch to ChromaDB: {e}")

    logger.info(f"Added {total_added} chunks for book {book_id}")
    return total_added


def search_similar(
    query: str,
    book_ids: Optional[list[str]] = None,
    n_results: int = 5,
) -> list[dict]:
    """
    Semantic search for relevant chunks.
    If book_ids provided, filter by those books.
    Returns list of {text, book_id, book_title, page_num, chapter, score}.
    """
    try:
        collection = get_collection()

        # Build where clause for book filtering
        where = None
        if book_ids and len(book_ids) == 1:
            where = {"book_id": book_ids[0]}
        elif book_ids and len(book_ids) > 1:
            where = {"book_id": {"$in": book_ids}}

        query_params = {
            "query_texts": [query],
            "n_results": min(n_results, collection.count() or n_results),
            "include": ["documents", "metadatas", "distances"],
        }
        if where:
            query_params["where"] = where

        if collection.count() == 0:
            return []

        results = collection.query(**query_params)

        chunks = []
        if results and results["documents"]:
            for i, (doc, meta, dist) in enumerate(zip(
                results["documents"][0],
                results["metadatas"][0],
                results["distances"][0],
            )):
                chunks.append({
                    "text": doc,
                    "book_id": meta.get("book_id", ""),
                    "book_title": meta.get("book_title", ""),
                    "page_num": meta.get("page_num", 0),
                    "chapter": meta.get("chapter", ""),
                    "chunk_index": meta.get("chunk_index", 0),
                    "score": 1 - dist,  # Convert distance to similarity score
                })

        return chunks

    except Exception as e:
        logger.error(f"Error searching ChromaDB: {e}")
        return []


def delete_book(book_id: str) -> bool:
    """Delete all chunks for a specific book from ChromaDB."""
    try:
        collection = get_collection()
        # Get all IDs for this book
        results = collection.get(where={"book_id": book_id}, include=["metadatas"])
        if results and results["ids"]:
            collection.delete(ids=results["ids"])
            logger.info(f"Deleted {len(results['ids'])} chunks for book {book_id}")
        return True
    except Exception as e:
        logger.error(f"Error deleting book from ChromaDB: {e}")
        return False


def get_book_stats(book_id: str) -> dict:
    """Get chunk statistics for a book."""
    try:
        collection = get_collection()
        results = collection.get(where={"book_id": book_id}, include=["metadatas"])
        chunk_count = len(results["ids"]) if results and results["ids"] else 0
        return {"book_id": book_id, "chunk_count": chunk_count}
    except Exception as e:
        logger.error(f"Error getting book stats: {e}")
        return {"book_id": book_id, "chunk_count": 0}


def rebuild_all() -> dict:
    """Rebuild/Reset the entire vector store database."""
    try:
        client = get_chroma_client()
        try:
            client.delete_collection(COLLECTION_NAME)
        except Exception:
            pass
        get_collection()
        logger.info("ChromaDB vector store collection reset.")
        return {"status": "success", "message": "Collection cleared and re-initialized"}
    except Exception as e:
        logger.error(f"Error resetting vector store: {e}")
        return {"status": "error", "message": str(e)}


# Alias for main.py startup compatibility
init_vector_store = get_collection

