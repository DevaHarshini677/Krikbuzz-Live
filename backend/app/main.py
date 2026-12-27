import asyncio
from contextlib import asynccontextmanager, suppress

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .database import Base, engine
from .config import CORS_ORIGINS
from . import models
from .routes import auth, matches, predictions, chat, ask
from .services.simulator import ensure_demo, run_simulator


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    ensure_demo()

    simulator_task = asyncio.create_task(run_simulator())

    yield

    simulator_task.cancel()

    with suppress(asyncio.CancelledError):
        await simulator_task


app = FastAPI(
    title="Krikbuzz Live API",
    description="Real-time cricket match centre with AI",
    version="1.0.0",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)

app.include_router(auth.router)
app.include_router(matches.router)
app.include_router(predictions.router)
app.include_router(chat.router)
app.include_router(ask.router)


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.get("/")
def root():
    return {
        "message": "Welcome to Krikbuzz Live API",
        "docs": "/docs"
    }



