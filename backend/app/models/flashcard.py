import uuid
from datetime import datetime

class Flashcard:
    def __init__(self, **kwargs):
        self.id = str(kwargs.get("id") or kwargs.get("_id") or uuid.uuid4())
        self.user_id = str(kwargs.get("user_id"))
        self.book_id = str(kwargs.get("book_id"))
        self.question = kwargs.get("question")
        self.answer = kwargs.get("answer")
        self.difficulty = kwargs.get("difficulty", "medium")
        self.topic = kwargs.get("topic")
        self.mastered = kwargs.get("mastered", False)
        self.created_at = kwargs.get("created_at") or datetime.utcnow()

    def to_dict(self) -> dict:
        return {
            "_id": self.id,
            "user_id": self.user_id,
            "book_id": self.book_id,
            "question": self.question,
            "answer": self.answer,
            "difficulty": self.difficulty,
            "topic": self.topic,
            "mastered": self.mastered,
            "created_at": self.created_at,
        }
