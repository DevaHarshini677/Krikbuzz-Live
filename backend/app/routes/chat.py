from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db, SessionLocal
from ..models import Match, ChatMessage, User
from ..schemas import ChatRequest
from .auth import get_current_user
from ..services.websocket import manager
from ..services.ai_service import moderate_message


router = APIRouter(
    prefix="/api/matches",
    tags=["Fan Chat"]
)


@router.post("/{match_id}/chat", status_code=201)
async def send_chat(
    match_id: str,
    data: ChatRequest,
    user: User = Depends(get_current_user)
):
    text = data.text.strip()

    if not text:
        raise HTTPException(422, "Message cannot be empty")

    with SessionLocal() as db:
        if not db.get(Match, match_id):
            raise HTTPException(404, "Match not found")

    allowed = await moderate_message(text)

    if allowed is None:
        raise HTTPException(
            503, "Moderation temporarily unavailable"
        )

    if not allowed:
        raise HTTPException(
            422, "Message blocked by AI moderation"
        )

    async with manager.lock:
        with SessionLocal() as db:
            cutoff = datetime.now(timezone.utc) - timedelta(
                seconds=10
            )

            count = db.query(ChatMessage).filter(
                ChatMessage.user_id == user.id,
                ChatMessage.match_id == match_id,
                ChatMessage.created_at >= cutoff
            ).count()

            if count >= 5:
                raise HTTPException(
                    429, "Maximum 5 messages per 10 seconds"
                )

            message = ChatMessage(
                user_id=user.id,
                match_id=match_id,
                text=text
            )

            db.add(message)
            db.commit()
            db.refresh(message)

            result = {
                "type": "chat",
                "id": message.id,
                "user_id": user.id,
                "name": user.name,
                "text": message.text,
                "created_at": message.created_at.isoformat()
            }

            manager.broadcast(match_id, result)

            return result


@router.get("/{match_id}/chat")
def get_chat(
    match_id: str,
    db: Session = Depends(get_db)
):
    if not db.get(Match, match_id):
        raise HTTPException(404, "Match not found")

    rows = (
        db.query(ChatMessage, User.name)
        .join(User, User.id == ChatMessage.user_id)
        .filter(ChatMessage.match_id == match_id)
        .order_by(ChatMessage.id.desc())
        .limit(50)
        .all()
    )

    return {
        "messages": [
            {
                "type": "chat",
                "id": message.id,
                "user_id": message.user_id,
                "name": name,
                "text": message.text,
                "created_at": message.created_at.isoformat()
            }
            for message, name in reversed(rows)
        ]
    }
