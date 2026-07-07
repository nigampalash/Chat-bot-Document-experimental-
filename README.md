# BookBuddy AI — RAG-Powered Conversational Learning Platform"

<div align="center">
  <h3>🤖 AI-Powered Learning Platform</h3>
  <p>Transform your PDF books into an interactive educational experience powered by Claude AI</p>
</div>

---

## ✨ Features

| Feature | Description |
|---------|-------------|
| 📖 **Kindle-style Reader** | Beautiful PDF reader with dark mode, zoom, bookmarks, highlights |
| 🤖 **AI Chatbot** | Closed-knowledge RAG chatbot — answers ONLY from your books |
| 🧠 **5 AI Modes** | Simple, Gen-Z, Exam, Interview, Revision |
| 🃏 **Flashcards** | AI-generated flashcards with flip animations |
| 📝 **Quizzes** | MCQ, True/False, Fill-in-blank, Short answer |
| 📓 **Smart Notes** | AI-generated chapter summaries & notes |
| 📊 **Analytics** | Reading time, quiz scores, weak/strong areas |
| 👑 **Admin Panel** | Upload PDFs, manage books, rebuild embeddings |
| 🌙 **Dark Mode** | Premium dark/light mode with glassmorphism |
| 🔒 **Secure Reader** | Authenticated PDF viewer preventing unauthorized access |

---

## 🏗️ Tech Stack

### Frontend
- **Next.js 15** — React framework
- **TypeScript** — Type safety
- **Tailwind CSS** — Styling
- **ShadCN UI** — Component library
- **Framer Motion** — Animations
- **PDF.js / react-pdf** — PDF rendering
- **Recharts** — Analytics charts

### Backend
- **FastAPI** — Python web framework
- **SQLAlchemy** — ORM (async)
- **PostgreSQL** — Relational database
- **ChromaDB** — Vector database for RAG
- **PyMuPDF** — PDF text extraction
- **Anthropic Claude** — AI responses

---

## 🚀 Quick Start (Docker)

### Prerequisites
- Docker & Docker Compose installed
- Anthropic API key

### 1. Clone / Setup
```bash
# Navigate to project
cd bookbuddy-ai

# Copy environment file
cp .env.example .env

# Edit .env with your values
# Set ANTHROPIC_API_KEY, SECRET_KEY, database passwords
```

### 2. Start All Services
```bash
docker-compose up -d
```

This starts:
- 🐘 PostgreSQL on port 5432
- 🔍 ChromaDB on port 8001
- ⚡ FastAPI backend on port 8000
- ⚛️ Next.js frontend on port 3000

### 3. Open Browser
```
http://localhost:3000
```

---

## 🛠️ Local Development Setup

### Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv

# Activate (Windows)
venv\Scripts\activate
# Activate (Mac/Linux)
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Setup PostgreSQL locally or use Docker:
docker run -d \
  --name bookbuddy_postgres \
  -e POSTGRES_USER=bookbuddy \
  -e POSTGRES_PASSWORD=bookbuddy_secret \
  -e POSTGRES_DB=bookbuddy_db \
  -p 5432:5432 \
  postgres:16-alpine

# Setup ChromaDB:
docker run -d \
  --name bookbuddy_chroma \
  -p 8001:8000 \
  chromadb/chroma:latest

# Copy and configure env
cp .env.example .env
# Edit .env with your ANTHROPIC_API_KEY

# Run database migrations
python -c "from app.main import create_tables; import asyncio; asyncio.run(create_tables())"

# Start backend
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Copy env
cp .env.example .env.local

# Start development server
npm run dev
```

Open http://localhost:3000

---

## 📡 API Documentation

Once the backend is running, visit:
- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc

### Key Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/auth/register` | Create account |
| POST | `/auth/login` | Get JWT token |
| GET | `/books/` | List all books |
| POST | `/books/upload` | Upload PDF |
| DELETE | `/books/{id}` | Delete book |
| POST | `/chat/ask` | RAG query |
| GET | `/chat/sessions` | Chat history |
| POST | `/quiz/generate` | Generate quiz |
| POST | `/flashcards/generate` | Generate flashcards |
| POST | `/notes/generate` | Generate notes |
| GET | `/analytics/dashboard` | User analytics |

---

## 🔒 Environment Variables

### Backend `.env`

```env
SECRET_KEY=your-super-secret-key-min-32-chars
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=10080

DATABASE_URL=postgresql+asyncpg://user:pass@localhost:5432/bookbuddy_db
ANTHROPIC_API_KEY=your-anthropic-api-key

CHROMA_HOST=localhost
CHROMA_PORT=8001
CHROMA_PERSIST_DIRECTORY=./chroma_storage

UPLOAD_DIR=./uploads
MAX_FILE_SIZE=52428800
```

### Frontend `.env.local`

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_APP_NAME=BookBuddy AI
```

---

## 🧠 RAG Architecture

```
PDF Upload → PyMuPDF Text Extraction → Chunking (1000 chars, 200 overlap)
          → ChromaDB Embeddings → Semantic Search (Top 5 chunks)
          → Claude Sonnet API (Strict system prompt)
          → Grounded Response + Citations
```

**The AI NEVER answers outside the uploaded books.** If information isn't found, it responds:
> "This information is not available in the uploaded books."

---

## 🎨 AI Chat Modes

| Mode | Style |
|------|-------|
| 🟢 **Simple** | Clear explanations for beginners |
| 🟣 **Gen-Z** | Modern examples, emojis, relatable language |
| 🔵 **Exam** | University-style answers (2/5/10 marks) |
| 🟠 **Interview** | Interview preparation format |
| 🔴 **Revision** | Short, quick-recall bullet points |

---

## 📂 Project Structure

```
bookbuddy-ai/
├── frontend/                    # Next.js 15 app
│   ├── src/
│   │   ├── app/                 # Pages (App Router)
│   │   │   ├── page.tsx         # Landing page
│   │   │   ├── (auth)/          # Login, Register
│   │   │   └── (dashboard)/     # All dashboard pages
│   │   ├── components/          # React components
│   │   ├── lib/                 # API client, utilities
│   │   ├── hooks/               # Custom React hooks
│   │   └── types/               # TypeScript types
│   ├── tailwind.config.ts
│   └── package.json
│
├── backend/                     # FastAPI app
│   ├── app/
│   │   ├── main.py              # FastAPI entry point
│   │   ├── config.py            # Settings
│   │   ├── database.py          # DB connection
│   │   ├── models/              # SQLAlchemy models
│   │   ├── routers/             # API routes
│   │   ├── services/            # Business logic
│   │   │   ├── pdf_processor.py # PyMuPDF
│   │   │   ├── vector_store.py  # ChromaDB
│   │   │   ├── claude_service.py# Claude AI
│   │   │   └── rag_pipeline.py  # RAG orchestration
│   │   └── middleware/          # Auth middleware
│   └── requirements.txt
│
├── docker-compose.yml
├── .env.example
└── README.md
```

---

## 🧪 Testing

### Backend Tests
```bash
cd backend
pip install pytest pytest-asyncio httpx
pytest tests/ -v
```

### Manual Testing Checklist
- [ ] Register a new user
- [ ] Upload a PDF book
- [ ] Ask a question about the book → verify grounded response with citations
- [ ] Ask an out-of-scope question → verify refusal message
- [ ] Generate a quiz from a book
- [ ] Generate flashcards
- [ ] Test all 5 AI chat modes
- [ ] Check analytics dashboard
- [ ] Admin: upload, delete books, rebuild embeddings
- [ ] Dark/light mode toggle
- [ ] Mobile responsiveness

---

## 🚢 Deployment

### Vercel (Frontend)
```bash
cd frontend
npx vercel --prod
# Set NEXT_PUBLIC_API_URL to your Railway backend URL
```

### Railway (Backend)
1. Connect your repository to Railway
2. Set all environment variables in Railway dashboard
3. Deploy backend service
4. Update `NEXT_PUBLIC_API_URL` in Vercel with Railway URL

---

## ⚠️ Important Notes

- **API Key Security**: Never commit `.env` files to git. The `.gitignore` already excludes them.
- **Closed Knowledge**: The AI is strictly restricted to uploaded book content only.
- **File Size Limit**: Default max PDF size is 50MB (configurable via `MAX_FILE_SIZE`)
- **Supported Formats**: PDF only (`.pdf` extension)

---

## 📄 License

MIT License — Built for educational purposes.

---

<div align="center">
  <p>Built with ❤️ by BookBuddy AI Team</p>
  <p><strong>Learn smarter, not harder. 📚🤖</strong></p>
</div>
