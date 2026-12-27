from datetime import datetime, timezone
from sqlalchemy import (
    Column, Integer, String, Boolean,
    DateTime, ForeignKey, Text,
    UniqueConstraint
)
from .database import Base


def utc_now():
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True)
    name = Column(String(100), nullable=False)
    email = Column(String(255), unique=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(20), default="fan", nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now)


class Match(Base):
    __tablename__ = "matches"

    id = Column(String(50), primary_key=True)
    team_a = Column(String(100), nullable=False)
    team_b = Column(String(100), nullable=False)
    status = Column(String(20), default="live")
    innings = Column(Integer, default=1)
    runs = Column(Integer, default=0)
    wickets = Column(Integer, default=0)
    legal_balls = Column(Integer, default=0)
    last_seq = Column(Integer, default=0)


class Ball(Base):
    __tablename__ = "balls"

    id = Column(Integer, primary_key=True)
    match_id = Column(
        String(50), ForeignKey("matches.id"), nullable=False
    )
    seq = Column(Integer, nullable=False)
    innings = Column(Integer, nullable=False)
    over = Column(Integer, nullable=False)
    ball_number = Column(Integer, nullable=False)
    batsman = Column(String(100), nullable=False)
    bowler = Column(String(100), nullable=False)
    runs = Column(Integer, default=0)
    extras = Column(Integer, default=0)
    is_wicket = Column(Boolean, default=False)
    is_legal = Column(Boolean, default=True)
    total_runs = Column(Integer, default=0)
    total_wickets = Column(Integer, default=0)
    legal_balls = Column(Integer, default=0)
    commentary = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now)

    __table_args__ = (
        UniqueConstraint("match_id", "seq"),
    )


class Prediction(Base):
    __tablename__ = "predictions"

    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    match_id = Column(
        String(50), ForeignKey("matches.id"), nullable=False
    )
    innings = Column(Integer, nullable=False)
    over = Column(Integer, nullable=False)
    bucket = Column(String(10), nullable=False)
    points = Column(Integer, default=0)
    scored = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), default=utc_now)

    __table_args__ = (
        UniqueConstraint("user_id", "match_id", "innings", "over"),
    )


class ChatMessage(Base):
    __tablename__ = "chat_messages"

    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    match_id = Column(
        String(50), ForeignKey("matches.id"), nullable=False
    )
    text = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now)
