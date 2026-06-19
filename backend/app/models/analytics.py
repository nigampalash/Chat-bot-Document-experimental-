import uuid
from datetime import datetime

class AnalyticsEvent:
    def __init__(self, **kwargs):
        self.id = str(kwargs.get("id") or kwargs.get("_id") or uuid.uuid4())
        self.user_id = str(kwargs.get("user_id"))
        self.event_type = kwargs.get("event_type")
        self.book_id = str(kwargs.get("book_id")) if kwargs.get("book_id") else None
        self.event_metadata = kwargs.get("event_metadata") or kwargs.get("metadata")
        self.duration_seconds = kwargs.get("duration_seconds", 0)
        self.created_at = kwargs.get("created_at") or datetime.utcnow()

    def to_dict(self) -> dict:
        return {
            "_id": self.id,
            "user_id": self.user_id,
            "event_type": self.event_type,
            "book_id": self.book_id,
            "event_metadata": self.event_metadata,
            "duration_seconds": self.duration_seconds,
            "created_at": self.created_at,
        }
