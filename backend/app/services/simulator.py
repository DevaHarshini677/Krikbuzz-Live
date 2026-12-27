import asyncio
import random
import logging

from ..database import SessionLocal
from ..models import Match, Ball
from ..config import BALL_INTERVAL
from .websocket import manager
from .commentary import schedule_commentary
from .scoring import (
    run_rate, format_overs, score_over
)


logger = logging.getLogger(__name__)

INDIA = [
    "Rohit Sharma", "Virat Kohli",
    "Shubman Gill", "Suryakumar Yadav",
    "Hardik Pandya", "Rishabh Pant",
    "Ravindra Jadeja", "Axar Patel",
    "Kuldeep Yadav", "Jasprit Bumrah",
    "Mohammed Siraj"
]

AUSTRALIA = [
    "Travis Head", "Mitchell Marsh",
    "Steve Smith", "Glenn Maxwell",
    "Marcus Stoinis", "Tim David",
    "Matthew Wade", "Pat Cummins",
    "Mitchell Starc", "Adam Zampa",
    "Josh Hazlewood"
]


def ensure_demo():
    with SessionLocal() as db:
        if not db.get(Match, "demo"):
            db.add(Match(
                id="demo",
                team_a="India",
                team_b="Australia",
                status="live",
                innings=1,
                runs=0,
                wickets=0,
                legal_balls=0,
                last_seq=0
            ))
            db.commit()


def serialize_match(match):
    return {
        "id": match.id,
        "team_a": match.team_a,
        "team_b": match.team_b,
        "status": match.status,
        "innings": match.innings,
        "batting_team": (
            match.team_a if match.innings % 2
            else match.team_b
        ),
        "runs": match.runs,
        "wickets": match.wickets,
        "legal_balls": match.legal_balls,
        "overs": format_overs(match.legal_balls),
        "run_rate": run_rate(
            match.runs, match.legal_balls
        ),
        "last_seq": match.last_seq
    }


def serialize_ball(ball):
    return {
        "type": "ball",
        "match_id": ball.match_id,
        "seq": ball.seq,
        "innings": ball.innings,
        "over": ball.over,
        "ball_number": ball.ball_number,
        "batsman": ball.batsman,
        "bowler": ball.bowler,
        "runs": ball.runs,
        "extras": ball.extras,
        "is_wicket": ball.is_wicket,
        "is_legal": ball.is_legal,
        "total_runs": ball.total_runs,
        "total_wickets": ball.total_wickets,
        "legal_balls": ball.legal_balls,
        "overs": format_overs(ball.legal_balls),
        "run_rate": run_rate(
            ball.total_runs, ball.legal_balls
        ),
        "commentary": ball.commentary,
        "created_at": ball.created_at.isoformat()
    }


async def simulate_ball(match_id="demo"):
    async with manager.lock:
        with SessionLocal() as db:
            match = db.get(Match, match_id)

            if not match:
                return None

            if match.legal_balls >= 120 or match.wickets >= 10:
                match.innings += 1
                match.runs = 0
                match.wickets = 0
                match.legal_balls = 0

            over = match.legal_balls // 6 + 1
            ball_number = match.legal_balls % 6 + 1

            batting = INDIA if match.innings % 2 else AUSTRALIA
            bowling = AUSTRALIA if match.innings % 2 else INDIA

            batsman = batting[min(match.wickets, 10)]
            bowler = bowling[-1 - ((over - 1) % 5)]

            outcome = random.choices(
                [0, 1, 2, 3, 4, 6, "W", "WD", "NB"],
                weights=[25, 28, 13, 2, 16, 7, 5, 3, 1],
                k=1
            )[0]

            is_wicket = outcome == "W"
            is_legal = outcome not in ["WD", "NB"]
            extras = 0 if is_legal else 1
            runs = outcome if isinstance(outcome, int) else 0

            match.runs += runs + extras
            match.wickets += int(is_wicket)
            match.legal_balls += int(is_legal)
            match.last_seq += 1

            if is_wicket:
                commentary = f"Wicket! {batsman} is dismissed."
            elif extras:
                commentary = f"{bowler} concedes an extra."
            elif runs == 0:
                commentary = f"Dot ball to {batsman}."
            else:
                commentary = f"{batsman} scores {runs} run(s)."

            ball = Ball(
                match_id=match_id,
                seq=match.last_seq,
                innings=match.innings,
                over=over,
                ball_number=ball_number,
                batsman=batsman,
                bowler=bowler,
                runs=runs,
                extras=extras,
                is_wicket=is_wicket,
                is_legal=is_legal,
                total_runs=match.runs,
                total_wickets=match.wickets,
                legal_balls=match.legal_balls,
                commentary=commentary
            )

            db.add(ball)
            db.flush()

            over_finished = (
                is_legal and match.legal_balls % 6 == 0
            )

            innings_finished = (
                match.legal_balls >= 120 or match.wickets >= 10
            )

            if over_finished or innings_finished:
                score_over(db, match_id, match.innings, over)

            db.commit()
            db.refresh(ball)

            message = serialize_ball(ball)
            manager.broadcast(match_id, message)
            schedule_commentary(message)

            if over_finished or innings_finished:
                manager.broadcast(match_id, {
                    "type": "leaderboard_update"
                })

            return message


async def run_simulator():
    while True:
        started = asyncio.get_running_loop().time()

        try:
            await simulate_ball("demo")
        except Exception:
            logger.exception("Simulator error")

        elapsed = asyncio.get_running_loop().time() - started
        await asyncio.sleep(max(0, BALL_INTERVAL - elapsed))

