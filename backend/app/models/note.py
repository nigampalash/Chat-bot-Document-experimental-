import uuid
from datetime import datetime

class Note:
    def __init__(self, **kwargs):
        self.id = str(kwargs.get("id") or kwargs.get("_id") or uuid.uuid4())
        self.user_id = str(kwargs.get("user_id"))
        self.book_id = str(kwargs.get("book_id"))
        self.title = kwargs.get("title", "Study Note")
        self.content = kwargs.get("content")
        self.note_type = kwargs.get("note_type", "manual")
        self.page_ref = kwargs.get("page_ref")
        self.chapter_ref = kwargs.get("chapter_ref")
        self.created_at = kwargs.get("created_at") or datetime.utcnow()
        self.updated_at = kwargs.get("updated_at") or datetime.utcnow()

    def to_dict(self) -> dict:
        return {
            "_id": self.id,
            "user_id": self.user_id,
            "book_id": self.book_id,
            "title": self.title,
            "content": self.content,
            "note_type": self.note_type,
            "page_ref": self.page_ref,
            "chapter_ref": self.chapter_ref,
            "created_at": self.created_at,
            "updated_at": self.updated_at,
        }
