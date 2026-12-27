# Krikbuzz Live

AI-powered real-time cricket match centre built for the AccioJob India AI Open Full Stack Developer Build challenge.

## Features

- JWT authentication with fan and admin roles
- Continuous cricket match simulation
- Real-time WebSocket scoreboard
- Detailed batting and bowling scorecards
- Ball-by-ball AI commentary
- Automatic reconnection and missed delivery replay
- Over predictions and live leaderboard
- AI-moderated fan chat
- Grounded match question answering
- Mobile-responsive interface

## Technology Stack

- Frontend: React, Vite, CSS, Axios
- Backend: Python, FastAPI
- Database: SQLite locally, PostgreSQL in production
- ORM: SQLAlchemy
- Authentication: JWT and Argon2
- Real-time communication: WebSockets
- Artificial Intelligence: Google Gemini
- Deployment: Railway and Vercel (planned)

## Local Installation

### Backend

1. Run: python -m venv venv
2. Activate: .\venv\Scripts\Activate.ps1
3. Run: pip install -r backend/requirements.txt
4. Copy .env.example to .env
5. Configure JWT_SECRET and GEMINI_API_KEY
6. Run: python -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000

Swagger API documentation:
http://127.0.0.1:8000/docs

### Frontend

1. Open a separate terminal.
2. Run: cd frontend
3. Run: npm ci
4. Copy .env.example to .env
5. Run: npm run dev

Open http://localhost:5173

## Environment Variables

Backend:
- DATABASE_URL
- JWT_SECRET
- GEMINI_API_KEY
- GEMINI_MODEL
- BALL_INTERVAL
- CORS_ORIGINS

Frontend:
- VITE_API_URL

Never commit actual environment files or credentials.

## Test Accounts

Local fan account used during testing:
- Email: fan@example.com
- Password: DemoFan123!

Fans can also register through the signup interface.

Admin accounts are provisioned using create_admin.py.
Production test accounts must be created separately.

## Feature Status

| Feature | Status |
|---|---|
| Authentication | Implemented |
| Match simulator | Implemented |
| Live scoreboard | Locally verified |
| Detailed scorecards | Locally verified |
| WebSocket reconnection | Locally verified |
| Predictions | Locally verified |
| Leaderboard | Locally verified |
| Fan chat | Locally verified |
| AI moderation | Locally verified |
| AI commentary | Implemented with fallback |
| Ask the Match | Locally verified |
| Redis scaling | Not implemented |
| PWA | Not implemented |
| Push notifications | Not implemented |

## Testing

See TESTING.md for observed test results.

Local WebSocket concurrency test:
- Clients: 50
- Successful clients: 50
- Failed clients: 0
- Delivery spread: 38.13 milliseconds

Delivery spread is not an end-to-end latency measurement.

## AI Usage Log

ChatGPT assisted with:
- Architecture planning
- Backend and frontend implementation
- Database design
- WebSocket implementation
- Debugging
- Testing
- Documentation
- Deployment guidance

The developer executed and tested the application locally.

Google Gemini provides runtime AI capabilities:
- Commentary selection from verified alternatives
- Match question intent classification
- Fan chat moderation

Numerical answers are calculated from stored match data.

## Limitations

- Match data is simulated.
- Cricket strike rotation is simplified.
- Target-based match completion is not implemented.
- The simulator continuously alternates innings.
- AI commentary has deterministic fallback.
- Gemini availability depends on API quotas.
- Single-worker backend architecture.
- Detailed scorecards refresh every three seconds.
- Production-scale load testing is pending.
- Frontend lint warnings remain.

## Architecture

See ARCHITECTURE.md for system design and tradeoffs.
