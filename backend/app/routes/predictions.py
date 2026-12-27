from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from ..database import get_db, SessionLocal
from ..models import Match, Ball, Prediction, User
from ..schemas import PredictionRequest
from .auth import get_current_user
from ..services.websocket import manager


router = APIRouter(
    prefix="/api/matches",
    tags=["Predictions"]
)


@router.post("/{match_id}/predictions", status_code=201)
async def create_prediction(
    match_id: str,
    data: PredictionRequest,
    user: User = Depends(get_current_user)
):
    async with manager.lock:
        with SessionLocal() as db:
            match = db.get(Match, match_id)

            if not match:
                raise HTTPException(404, "Match not found")

            innings_finished = (
                match.legal_balls >= 120
                or match.wickets >= 10
            )

            expected_innings = match.innings
            expected_over = match.legal_balls // 6 + 1

            if innings_finished:
                expected_innings += 1
                expected_over = 1
            else:
                current_started = db.query(Ball).filter_by(
                    match_id=match_id,
                    innings=match.innings,
                    over=expected_over
                ).first()

                if current_started:
                    expected_over += 1

                if expected_over > 20:
                    expected_innings += 1
                    expected_over = 1

            if (
                data.innings != expected_innings
                or data.over != expected_over
            ):
                raise HTTPException(
                    409,
                    "Prediction locked or not for next over"
                )

            started = db.query(Ball).filter_by(
                match_id=match_id,
                innings=data.innings,
                over=data.over
            ).first()

            if started:
                raise HTTPException(
                    409, "Over already started"
                )

            existing = db.query(Prediction).filter_by(
                user_id=user.id,
                match_id=match_id,
                innings=data.innings,
                over=data.over
            ).first()

            if existing:
                raise HTTPException(
                    409, "Prediction already submitted"
                )

            prediction = Prediction(
                user_id=user.id,
                match_id=match_id,
                innings=data.innings,
                over=data.over,
                bucket=data.bucket
            )

            db.add(prediction)

            try:
                db.commit()
            except IntegrityError:
                db.rollback()
                raise HTTPException(
                    409, "Prediction already submitted"
                )

            db.refresh(prediction)

            return {
                "id": prediction.id,
                "innings": prediction.innings,
                "over": prediction.over,
                "bucket": prediction.bucket,
                "points": prediction.points,
                "scored": prediction.scored,
                "message": "Prediction submitted"
            }


@router.get("/{match_id}/leaderboard")
def leaderboard(
    match_id: str,
    db: Session = Depends(get_db)
):
    if not db.get(Match, match_id):
        raise HTTPException(404, "Match not found")

    total_points = func.sum(Prediction.points)

    results = (
        db.query(
            User.id,
            User.name,
            total_points.label("points"),
            func.count(Prediction.id).label("predictions")
        )
        .join(Prediction, Prediction.user_id == User.id)
        .filter(
            Prediction.match_id == match_id,
            Prediction.scored == True
        )
        .group_by(User.id, User.name)
        .order_by(total_points.desc(), User.id.asc())
        .all()
    )

    return {
        "leaderboard": [
            {
                "rank": index + 1,
                "user_id": row.id,
                "name": row.name,
                "points": int(row.points or 0),
                "predictions": row.predictions
            }
            for index, row in enumerate(results)
        ]
    }


@router.get("/{match_id}/predictions/me")
def my_predictions(
    match_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    predictions = db.query(Prediction).filter_by(
        match_id=match_id,
        user_id=user.id
    ).order_by(Prediction.id.desc()).all()

    return {
        "predictions": [
            {
                "innings": p.innings,
                "over": p.over,
                "bucket": p.bucket,
                "points": p.points,
                "scored": p.scored
            }
            for p in predictions
        ]
    }
