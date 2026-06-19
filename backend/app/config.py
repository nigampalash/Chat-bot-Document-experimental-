from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    # Application
    APP_NAME: str = "BookBuddy AI"
    DEBUG: bool = False
    SECRET_KEY: str = "bookbuddy-dev-secret-key-for-local-development-only"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 10080  # 7 days

    # Database
    DATABASE_URL: str = "sqlite+aiosqlite:///./bookbuddy.db"
    MONGODB_URI: str = "mongodb+srv://user:pass@cluster.mongodb.net/bookbuddy?retryWrites=true&w=majority"

    # Anthropic
    ANTHROPIC_API_KEY: str = ""

    # ChromaDB
    CHROMA_HOST: str = "localhost"
    CHROMA_PORT: int = 8001
    CHROMA_TOKEN: Optional[str] = None
    CHROMA_PERSIST_DIRECTORY: str = "./chroma_storage"
    USE_CHROMA_HTTP: bool = False  # True for Docker, False for local persistent

    # File Storage
    UPLOAD_DIR: str = "./uploads"
    MAX_FILE_SIZE: int = 52428800  # 50MB

    # CORS
    ALLOWED_ORIGINS: list = ["http://localhost:3000", "http://localhost:3001", "https://*.vercel.app"]

    class Config:
        env_file = ".env"
        case_sensitive = True
        extra = "ignore"


settings = Settings()
