import uuid
from datetime import datetime

class User:
    def __init__(self, **kwargs):
        self.id = str(kwargs.get("id") or kwargs.get("_id") or uuid.uuid4())
        self.email = kwargs.get("email")
        self.name = kwargs.get("name")
        self.password_hash = kwargs.get("password_hash")
        self.role = kwargs.get("role", "user")
        self.avatar_url = kwargs.get("avatar_url")
        self.is_active = kwargs.get("is_active", True)
        self.created_at = kwargs.get("created_at") or datetime.utcnow()
        self.updated_at = kwargs.get("updated_at") or datetime.utcnow()

    def to_dict(self) -> dict:
        return {
            "_id": self.id,
            "email": self.email,
            "name": self.name,
            "password_hash": self.password_hash,
            "role": self.role,
            "avatar_url": self.avatar_url,
            "is_active": self.is_active,
            "created_at": self.created_at,
            "updated_at": self.updated_at,
        }
