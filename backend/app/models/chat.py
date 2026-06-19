import uuid
from datetime import datetime

class ChatSession:
    def __init__(self, **kwargs):
        self.id = str(kwargs.get("id") or kwargs.get("_id") or uuid.uuid4())
        self.user_id = str(kwargs.get("user_id"))
        self.book_id = str(kwargs.get("book_id")) if kwargs.get("book_id") else None
        self.title = kwargs.get("title", "New Conversation")
        self.mode = kwargs.get("mode", "simple")
        self.created_at = kwargs.get("created_at") or datetime.utcnow()
        self.updated_at = kwargs.get("updated_at") or datetime.utcnow()

    def to_dict(self) -> dict:
        return {
            "_id": self.id,
            "user_id": self.user_id,
            "book_id": self.book_id,
            "title": self.title,
            "mode": self.mode,
            "created_at": self.created_at,
            "updated_at": self.updated_at,
        }

class ChatMessage:
    def __init__(self, **kwargs):
        self.id = str(kwargs.get("id") or kwargs.get("_id") or uuid.uuid4())
        self.session_id = str(kwargs.get("session_id"))
        self.role = kwargs.get("role")
        self.content = kwargs.get("content")
        self.citations = kwargs.get("citations")
        self.created_at = kwargs.get("created_at") or datetime.utcnow()

    def to_dict(self) -> dict:
        return {
            "_id": self.id,
            "session_id": self.session_id,
            "role": self.role,
            "content": self.content,
            "citations": self.citations,
            "created_at": self.created_at,
        }
