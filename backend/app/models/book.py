import uuid
from datetime import datetime

class Book:
    def __init__(self, **kwargs):
        self.id = str(kwargs.get("id") or kwargs.get("_id") or uuid.uuid4())
        self.title = kwargs.get("title")
        self.author = kwargs.get("author") or "Unknown"
        self.filename = kwargs.get("filename")
        self.file_path = kwargs.get("file_path")
        self.total_pages = kwargs.get("total_pages", 0)
        self.description = kwargs.get("description")
        self.category = kwargs.get("category")
        self.cover_color = kwargs.get("cover_color", "indigo")
        self.chunk_count = kwargs.get("chunk_count", 0)
        self.processing_status = kwargs.get("processing_status", "pending")
        self.uploaded_by = str(kwargs.get("uploaded_by"))
        self.is_indexed = kwargs.get("is_indexed", False)
        self.created_at = kwargs.get("created_at") or datetime.utcnow()
        self.updated_at = kwargs.get("updated_at") or datetime.utcnow()

    def to_dict(self) -> dict:
        return {
            "_id": self.id,
            "title": self.title,
            "author": self.author,
            "filename": self.filename,
            "file_path": self.file_path,
            "total_pages": self.total_pages,
            "description": self.description,
            "category": self.category,
            "cover_color": self.cover_color,
            "chunk_count": self.chunk_count,
            "processing_status": self.processing_status,
            "uploaded_by": self.uploaded_by,
            "is_indexed": self.is_indexed,
            "created_at": self.created_at,
            "updated_at": self.updated_at,
        }
