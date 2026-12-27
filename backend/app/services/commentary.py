import asyncio

from ..database import SessionLocal
from ..models import Ball
from .ai_service import generate_commentary
from .websocket import manager


tasks = set()


async def enrich_commentary(ball):
    commentary = await generate_commentary(ball)

    if not commentary:
        return

    async with manager.lock:
        with SessionLocal() as db:
            stored = db.query(Ball).filter_by(
                match_id=ball["match_id"],
                seq=ball["seq"]
            ).first()

            if stored is None:
                return

            stored.commentary = commentary
            db.commit()

        manager.broadcast(ball["match_id"], {
            "type": "commentary",
            "seq": ball["seq"],
            "commentary": commentary
        })


def schedule_commentary(ball):
    if len(tasks) >= 1:
        return
    task = asyncio.create_task(enrich_commentary(ball))
    tasks.add(task)
    task.add_done_callback(tasks.discard)

