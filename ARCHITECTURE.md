# Krikbuzz Live - System Architecture

## Architecture Diagram

    Users (Mobile / Desktop)
              |
       React + Vite
              |
       HTTPS / WebSocket
              |
        FastAPI Backend
         /     |     \
        /      |      \
    Database   |    Gemini AI
               |
       WebSocket Manager
               |
        Match Simulator

## Technology Stack

- Frontend: React, Vite, CSS, Axios
- Backend: Python, FastAPI
- Database: SQLite and PostgreSQL
- ORM: SQLAlchemy
- Authentication: JWT and Argon2
- Real-time communication: WebSockets
- AI: Google Gemini
- Planned deployment: Vercel and Railway

## Data Model

| Entity | Responsibility |
|---|---|
| User | Identity, password hash and role |
| Match | Teams, innings and cumulative scores |
| Ball | Delivery details and sequence number |
| Prediction | Predicted runs and awarded points |
| ChatMessage | Accepted fan messages |

## Relationships

- User to Prediction: One to Many
- User to ChatMessage: One to Many
- Match to Ball: One to Many
- Match to Prediction: One to Many
- Match to ChatMessage: One to Many

## Real-Time Data Flow

1. Simulator generates a delivery.
2. Database stores the delivery and updated match state.
3. Database transaction commits.
4. WebSocket manager broadcasts the delivery.
5. React updates the live scoreboard.
6. Background AI may enrich the commentary.

## WebSocket Reconnection

The frontend tracks the last received sequence number.
After reconnection, the server replays missed deliveries
in sequence order before delivering queued live events.

An asynchronous lock coordinates the simulator and
WebSocket subscription operations.

## Prediction System

Fans predict runs for an upcoming over.

- Buckets: 0-5, 6-10 and 11+ runs.
- Correct prediction: 10 points.
- Adjacent bucket: 3 points.
- Incorrect prediction: 0 points.

## AI Grounding

Gemini selects commentary from verified alternatives.
Match questions are classified into supported intents.
Numerical answers are calculated from stored match data.

Chat moderation rejects abusive messages and fails
closed when the AI service is unavailable.

## Security

- JWT authentication
- Argon2 password hashing
- Server-side role authorization
- Environment-based secrets
- Chat rate limiting
- Configurable CORS origins

## Engineering Tradeoffs

| Decision | Benefit | Limitation |
|---|---|---|
| Single worker | Consistent broadcasts | Limited scaling |
| WebSockets | Real-time delivery | Connection management |
| PostgreSQL | Persistent storage | Hosting dependency |
| Background AI | Nonblocking delivery | Fallback commentary |
| Grounded answers | Factual consistency | Limited question scope |
| Scorecard polling | Simple implementation | Database overhead |
| Simulated cricket | Continuous demonstration | Simplified cricket rules |

## Scaling to 100000 Fans

Current bottlenecks:

- Single-worker WebSocket manager
- Historical delivery replay
- Database polling
- AI request quotas
- Connection memory usage

Proposed improvements:

- Redis Pub/Sub
- Dedicated simulator service
- Distributed locking
- Horizontally scaled WebSocket gateways
- Cached scorecard aggregates
- Distributed rate limiting
- Production monitoring and load testing

These scaling improvements are not yet implemented.
