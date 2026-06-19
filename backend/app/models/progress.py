import uuid
from datetime import datetime

class ReadingProgress:
    def __init__(self, **kwargs):
        self.id = str(kwargs.get("id") or kwargs.get("_id") or uuid.uuid4())
        self.user_id = str(kwargs.get("user_id"))
        self.book_id = str(kwargs.get("book_id"))
        self.current_page = kwargs.get("current_page", 1)
        self.completion_pct = kwargs.get("completion_pct", 0.0)
        self.total_reading_seconds = kwargs.get("total_reading_seconds", 0)
        self.last_read_at = kwargs.get("last_read_at") or datetime.utcnow()
        self.created_at = kwargs.get("created_at") or datetime.utcnow()

    def to_dict(self) -> dict:
        return {
            "_id": self.id,
            "user_id": self.user_id,
            "book_id": self.book_id,
            "current_page": self.current_page,
            "completion_pct": self.completion_pct,
            "total_reading_seconds": self.total_reading_seconds,
            "last_read_at": self.last_read_at,
            "created_at": self.created_at,
        }
