import uuid
from datetime import datetime

class Quiz:
    def __init__(self, **kwargs):
        self.id = str(kwargs.get("id") or kwargs.get("_id") or uuid.uuid4())
        self.user_id = str(kwargs.get("user_id"))
        self.book_id = str(kwargs.get("book_id"))
        self.title = kwargs.get("title")
        self.questions = kwargs.get("questions")
        self.difficulty = kwargs.get("difficulty", "medium")
        self.total_questions = kwargs.get("total_questions", 0)
        self.score = kwargs.get("score")
        self.completed_at = kwargs.get("completed_at")
        self.created_at = kwargs.get("created_at") or datetime.utcnow()

    def to_dict(self) -> dict:
        return {
            "_id": self.id,
            "user_id": self.user_id,
            "book_id": self.book_id,
            "title": self.title,
            "questions": self.questions,
            "difficulty": self.difficulty,
            "total_questions": self.total_questions,
            "score": self.score,
            "completed_at": self.completed_at,
            "created_at": self.created_at,
        }
