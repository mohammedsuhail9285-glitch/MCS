from __future__ import annotations

from sqlalchemy.orm import Session

from app.models.engagement import Notification


def notify(db: Session, *, user_id: str, type: str, title: str, body: str = "", link: str = "") -> Notification:
    n = Notification(user_id=user_id, type=type, title=title, body=body, link=link)
    db.add(n)
    return n
