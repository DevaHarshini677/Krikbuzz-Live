import asyncio

from fastapi import (
    APIRouter, Depends, HTTPException,
    WebSocket, WebSocketDisconnect, Query
)
from sqlalchemy.orm import Session

from ..database import get_db, SessionLocal
from ..models import Match, Ball, User
from ..routes.auth import require_admin
from ..services.websocket import manager
from ..services.simulator import (
    serialize_match, serialize_ball, simulate_ball
)


router = APIRouter(tags=["Matches"])


@router.get("/api/matches")
def get_matches(db: Session = Depends(get_db)):
    return [
        serialize_match(match)
        for match in db.query(Match).all()
    ]


@router.get("/api/matches/{match_id}/balls")
def get_balls(
    match_id: str,
    since: int = Query(0, ge=0),
    db: Session = Depends(get_db)
):
    if not db.get(Match, match_id):
        raise HTTPException(404, "Match not found")

    balls = db.query(Ball).filter(
        Ball.match_id == match_id,
        Ball.seq > since
    ).order_by(Ball.seq).all()

    return {"balls": [serialize_ball(b) for b in balls]}


@router.post("/api/matches/{match_id}/simulate")
async def simulate(
    match_id: str,
    admin: User = Depends(require_admin)
):
    ball = await simulate_ball(match_id)

    if ball is None:
        raise HTTPException(404, "Match not found")

    return ball


@router.websocket("/ws")
async def websocket_endpoint(
    websocket: WebSocket,
    matchId: str = "demo",
    since: int = 0
):
    await websocket.accept()
    queue = None

    try:
        async with manager.lock:
            with SessionLocal() as db:
                if not db.get(Match, matchId):
                    await websocket.close(code=1008)
                    return

                queue = manager.subscribe(matchId)

                balls = db.query(Ball).filter(
                    Ball.match_id == matchId,
                    Ball.seq > max(0, since)
                ).order_by(Ball.seq).all()

                replay = [serialize_ball(b) for b in balls]

        for ball in replay:
            await websocket.send_json(ball)

        while True:
            message = await queue.get()

            if message is None:
                await websocket.close(code=1013)
                break

            await asyncio.wait_for(
                websocket.send_json(message),
                timeout=5
            )

    except (WebSocketDisconnect, asyncio.TimeoutError):
        pass

    finally:
        if queue is not None:
            manager.unsubscribe(matchId, queue)


@router.get("/api/matches/{match_id}/scorecard")
def get_scorecard(
    match_id: str,
    db: Session = Depends(get_db)
):
    match = db.get(Match, match_id)

    if not match:
        raise HTTPException(404, "Match not found")

    first_innings = (
        match.innings if match.innings % 2
        else match.innings - 1
    )

    innings_cards = []

    for innings in range(first_innings, first_innings + 2):
        deliveries = (
            db.query(Ball)
            .filter(
                Ball.match_id == match_id,
                Ball.innings == innings
            )
            .order_by(Ball.seq)
            .all()
        )

        batting = {}
        bowling = {}

        for ball in deliveries:
            batter = batting.setdefault(ball.batsman, {
                "name": ball.batsman,
                "runs": 0,
                "balls": 0,
                "fours": 0,
                "sixes": 0,
                "out": False
            })

            batter["runs"] += ball.runs
            batter["balls"] += int(ball.is_legal)
            batter["fours"] += int(ball.runs == 4)
            batter["sixes"] += int(ball.runs == 6)

            if ball.is_wicket:
                batter["out"] = True

            bowler = bowling.setdefault(ball.bowler, {
                "name": ball.bowler,
                "balls": 0,
                "runs": 0,
                "wickets": 0
            })

            bowler["balls"] += int(ball.is_legal)
            bowler["runs"] += ball.runs + ball.extras
            bowler["wickets"] += int(ball.is_wicket)

        for batter in batting.values():
            batter["strike_rate"] = round(
                batter["runs"] * 100 / batter["balls"], 2
            ) if batter["balls"] else 0

        for bowler in bowling.values():
            balls = bowler["balls"]

            bowler["overs"] = (
                f"{balls // 6}.{balls % 6}"
            )

            bowler["economy"] = round(
                bowler["runs"] * 6 / balls, 2
            ) if balls else 0

        last = deliveries[-1] if deliveries else None

        innings_cards.append({
            "innings": innings,
            "team": (
                match.team_a if innings % 2
                else match.team_b
            ),
            "runs": last.total_runs if last else 0,
            "wickets": last.total_wickets if last else 0,
            "overs": (
                f"{last.legal_balls // 6}.{last.legal_balls % 6}"
                if last else "0.0"
            ),
            "extras": sum(b.extras for b in deliveries),
            "status": (
                "upcoming" if innings > match.innings
                else "completed" if innings < match.innings
                or (last and (
                    last.legal_balls >= 120
                    or last.total_wickets >= 10
                ))
                else "batting"
            ),
            "batting": list(batting.values()),
            "bowling": list(bowling.values())
        })

    return {
        "match_id": match_id,
        "current_innings": match.innings,
        "innings": innings_cards
    }
