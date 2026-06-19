import asyncio
import os
import sys
import uuid
from pathlib import Path

# Add backend to python path
sys.path.append(str(Path(__file__).parent))

from app.database import init_db, get_db
from app.models.user import User
from app.models.book import Book
from app.services.pdf_processor import get_pdf_metadata
from app.services.rag_pipeline import process_and_index_pdf
from app.services.claude_service import get_client as get_claude_client, generate_response
from app.services.vector_store import search_similar
from passlib.context import CryptContext

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

async def test_and_index():
    print("Initializing Database tables...")
    await init_db()
    
    db = get_db()
    
    # 1. Create a test admin user if it doesn't exist
    test_email = "test@bookbuddy.ai"
    user_doc = await db.users.find_one({"email": test_email})
    
    if not user_doc:
        print("Creating test user...")
        user = User(
            email=test_email,
            name="Test Admin",
            password_hash=pwd_context.hash("testpassword"),
            role="admin"
        )
        await db.users.insert_one(user.to_dict())
        print(f"Created test user: {user.email}")
    else:
        user = User(**user_doc)
        print(f"Using existing test user: {user.email}")
    
    # 2. Find uploaded PDFs in uploads folder
    uploads_dir = Path("uploads")
    pdf_files = list(uploads_dir.glob("*.pdf"))
    print(f"Found {len(pdf_files)} PDFs in uploads directory.")
    
    for pdf_path in pdf_files:
        # Check if already registered
        book_doc = await db.books.find_one({"filename": pdf_path.name})
        
        if not book_doc:
            print(f"\nProcessing & indexing: {pdf_path.name}...")
            try:
                # Get metadata
                metadata = get_pdf_metadata(str(pdf_path))
                book_id = str(uuid.uuid4())
                
                book = Book(
                    id=book_id,
                    title=metadata.get("title", pdf_path.stem),
                    author=metadata.get("author", "Unknown Author"),
                    filename=pdf_path.name,
                    file_path=str(pdf_path.resolve()),
                    total_pages=metadata.get("total_pages", 0),
                    uploaded_by=user.id,
                    category="General",
                    cover_color="#8b5cf6",
                    processing_status="pending"
                )
                await db.books.insert_one(book.to_dict())
                
                # Run RAG Indexing
                print(f"Starting vector indexing for '{book.title}'...")
                await process_and_index_pdf(str(book.id), book.file_path, book.title)
                
                # Mark as ready
                await db.books.update_one({"_id": book.id}, {"$set": {"processing_status": "ready"}})
                print(f"Successfully indexed '{book.title}' into ChromaDB!")
            except Exception as e:
                print(f"Failed to index {pdf_path.name}: {e}")
        else:
            book = Book(**book_doc)
            print(f"Book '{book.title}' already indexed in database.")
    
    # 3. Simulate Chatbot Query
    print("\n" + "="*50)
    print("SIMULATING CHATBOT QUERY (RAG WORKING TEST)...")
    print("="*50)
    
    test_query = "What is the core subject or theme of the document?"
    print(f"Question: '{test_query}'")
    
    # Search ChromaDB
    similar_chunks = search_similar(query=test_query, n_results=4)
    print(f"Retrieved {len(similar_chunks)} text fragments from ChromaDB.")
    
    if similar_chunks:
        # Print excerpt
        print(f"\nSample Context Fragment from Page {similar_chunks[0]['page_num']}:")
        print(f"\"...{similar_chunks[0]['text'][:300]}...\"")
        
        # Generate Claude Response
        print("\nGenerating response from Anthropic Claude...")
        try:
            # Try generating
            from app.services.claude_service import generate_response
            response = generate_response(
                query=test_query,
                context_chunks=similar_chunks,
                mode="simple"
            )
            print("\n" + "-"*30 + " AI RESPONSE " + "-"*30)
            print(response.get("answer"))
            print("\nCitations: ", response.get("citations"))
            print("-"*73)
        except Exception as e:
            print(f"Could not generate Claude response: {e}")
    else:
        print("No indexed text found. Please ensure Anthropic API key is set in .env to test LLM generation.")

if __name__ == "__main__":
    asyncio.run(test_and_index())
