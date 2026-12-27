from fastapi import APIRouter, HTTPException
from sqlalchemy import func

from ..database import SessionLocal
from ..models import Match, Ball
from ..schemas import AskRequest
from ..services.ai_service import classify_question
from ..services.scoring import run_rate, format_overs


router = APIRouter(
    prefix="/api/matches",
    tags=["Ask the Match"]
)


@router.post("/{match_id}/ask")
async def ask_match(match_id: str, data: AskRequest):
    intent = await classify_question(data.question)

    with SessionLocal() as db:
        match = db.get(Match, match_id)

        if not match:
            raise HTTPException(404, "Match not found")

        team = (
            match.team_a if match.innings % 2
            else match.team_b
        )

        if intent == "TOP_SCORER":
            total = func.sum(Ball.runs)

            top = (
                db.query(Ball.batsman, total.label("runs"))
                .filter(
                    Ball.match_id == match_id,
                    Ball.innings == match.innings
                )
                .group_by(Ball.batsman)
                .order_by(total.desc(), Ball.batsman)
                .first()
            )

            answer = (
                f"{top.batsman} is the current innings top "
                f"scorer with {top.runs} runs."
                if top else "No deliveries recorded yet."
            )

        elif intent == "SCORE":
            answer = (
                f"{team} are {match.runs}/{match.wickets} "
                f"after {format_overs(match.legal_balls)} overs."
            )

        elif intent == "RUN_RATE":
            rate = run_rate(match.runs, match.legal_balls)
            answer = f"The current run rate is {rate}."

        elif intent == "WICKETS":
            answer = (
                f"{team} have lost {match.wickets} wickets "
                "in the current innings."
            )

        elif intent == "OVERS":
            answer = (
                f"{format_overs(match.legal_balls)} overs "
                "have been bowled."
            )

        elif intent == "LAST_BALL":
            ball = (
                db.query(Ball)
                .filter_by(match_id=match_id)
                .order_by(Ball.seq.desc())
                .first()
            )

            answer = (
                (f"{ball.bowler} to {ball.batsman}: " f"{ball.runs} batting run(s), {ball.extras} extra(s)." + (" Wicket." if ball.is_wicket else ""))
                if ball else "No deliveries recorded yet."
            )

        else:
            answer = (
                "I cannot answer that from the available "
                "match data. Ask about the score, top scorer, "
                "run rate, wickets, overs or last ball."
            )

        return {
            "answer": answer,
            "source": "stored_match_data",
            "as_of_seq": match.last_seq
        }

