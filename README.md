# IOI (In Out In)

A real-time physical awareness system that tracks objects moving through space using RFID/NFC readers and intelligent zone management.

## Concept

IOI stands for **In → Out → In** — the fundamental loop of object movement across thresholds. The system maintains a live, intelligent state of where important items are, what they're associated with (kits), and whether anything is missing, misplaced, or behaving abnormally.

Think of it as a **digital twin of real-world objects and their movement**.

## Architecture

```
raw read → tag resolution → movement interpretation → state projection → alert evaluation → websocket broadcast
```

### Layers

- **API Layer** — Fastify routes with Zod validation
- **Service Layer** — Business logic and orchestration
- **Repository Layer** — Prisma ORM database access
- **Event Pipeline** — In-process event bus for real-time processing
- **Alert Engine** — Rule evaluation with debounce logic
- **WebSocket Manager** — Real-time client broadcasts

### Tech Stack

- Node.js + TypeScript
- Fastify (HTTP + WebSocket)
- PostgreSQL + Prisma ORM
- Redis (event buffering + caching)
- Zod (validation)
- Pino (structured logging)
- Vitest (testing)
- Docker + Docker Compose

## Setup

### Prerequisites

- Node.js 20+
- PostgreSQL 16
- Redis 7
- Docker (optional)

### Quick Start with Docker

```bash
docker compose up -d
```

This starts PostgreSQL, Redis, and the API server. The API is available at `http://localhost:3000`.

### Manual Setup

1. Install dependencies:
```bash
npm install
```

2. Copy and configure environment:
```bash
cp .env.example .env
# Edit .env with your database and Redis URLs
```

3. Generate Prisma client and push schema:
```bash
npx prisma generate
npx prisma db push
```

4. Seed the database:
```bash
npm run db:seed
```

5. Start the dev server:
```bash
npm run dev
```

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `NODE_ENV` | `development` | Environment mode |
| `PORT` | `3000` | Server port |
| `HOST` | `0.0.0.0` | Server host |
| `LOG_LEVEL` | `info` | Pino log level |
| `DATABASE_URL` | — | PostgreSQL connection string |
| `REDIS_URL` | `redis://localhost:6379` | Redis connection string |
| `ALERT_DEBOUNCE_MS` | `300000` | Alert debounce window (ms) |

## API Endpoints

### Health
```bash
curl http://localhost:3000/api/v1/health
```

### Items
```bash
# List all items
curl http://localhost:3000/api/v1/items

# Get item by ID
curl http://localhost:3000/api/v1/items/{id}

# Get item state
curl http://localhost:3000/api/v1/items/{id}/state

# Create item
curl -X POST http://localhost:3000/api/v1/items \
  -H "Content-Type: application/json" \
  -d '{"name": "Phone", "priority": "HIGH", "householdId": "...", "tag": {"epc": "300833B2DDD9014000000099"}}'

# Update item
curl -X PATCH http://localhost:3000/api/v1/items/{id} \
  -H "Content-Type: application/json" \
  -d '{"priority": "ESSENTIAL"}'
```

### Read Events (IOI Pipeline)
```bash
# Ingest a raw read event — triggers full IOI pipeline
curl -X POST http://localhost:3000/api/v1/read-events \
  -H "Content-Type: application/json" \
  -d '{
    "readerId": "{reader-uuid}",
    "epc": "300833B2DDD9014000000001",
    "antennaPort": 1,
    "rssi": -47,
    "phase": 182.4,
    "directionHint": "out",
    "timestamp": "2026-03-18T15:30:00.000Z"
  }'
```

### Zones
```bash
curl http://localhost:3000/api/v1/zones

curl -X POST http://localhost:3000/api/v1/zones \
  -H "Content-Type: application/json" \
  -d '{"name": "Kitchen", "type": "STORAGE", "householdId": "..."}'
```

### Readers
```bash
curl http://localhost:3000/api/v1/readers

curl -X POST http://localhost:3000/api/v1/readers \
  -H "Content-Type: application/json" \
  -d '{"name": "Kitchen Reader", "type": "RFID_ZONE", "zoneId": "...", "householdId": "..."}'
```

### Kits
```bash
curl http://localhost:3000/api/v1/kits

curl -X POST http://localhost:3000/api/v1/kits \
  -H "Content-Type: application/json" \
  -d '{"name": "Travel Pack", "householdId": "...", "itemIds": ["...", "..."]}'
```

### Alerts
```bash
curl http://localhost:3000/api/v1/alerts
curl "http://localhost:3000/api/v1/alerts?severity=CRITICAL&limit=10"
```

### WebSocket
```bash
# Connect via wscat or similar
wscat -c ws://localhost:3000/api/v1/ws

# Subscribe to specific events
{"action": "subscribe", "events": ["alert"]}

# Unsubscribe
{"action": "unsubscribe", "events": ["movement"]}

# Check connection status
curl http://localhost:3000/api/v1/ws-status
```

## Simulation

Test the full IOI pipeline without hardware using the simulation scripts.

### Full Simulation

Runs a complete "day in the life" scenario — morning prep, leaving home, partial leave with alerts, coming home, and evening misplacement:

```bash
npm run simulate
```

Options:
- `--base-url URL` — target API (default: `http://localhost:3000`)
- `--speed N` — speed multiplier, e.g. `2` for 2x speed (default: `1`)
- `--interactive` — pause between phases, press Enter to advance

```bash
# Fast run against Bob deployment
npm run simulate -- --base-url http://localhost:3001 --speed 5

# Interactive mode
npm run simulate -- --interactive
```

### Quick Test

Fire a single read event to verify the pipeline is working end-to-end:

```bash
npm run quick-test
```

## Real-Time Dashboard

IOI includes a built-in dark-themed monitoring dashboard served at `/dashboard/`.

Open `http://localhost:3000/dashboard/` in your browser to see:
- **Item Status Grid** — live cards for each item with status, zone, and priority
- **Kit Status Panel** — kit completeness with missing item indicators
- **Live Event Feed** — scrolling feed of movements, alerts, and state changes
- **Alert Banners** — prominent notifications for CRITICAL and WARNING alerts

The dashboard connects via WebSocket and updates in real-time as events flow through the system.

## Bob Deployment (Mac Mini M4)

Production deployment config for running IOI on a Mac Mini M4 alongside other services (e.g., AI-Server).

Ports are offset to avoid conflicts:
| Service | Port |
|---------|------|
| IOI API | 3001 |
| PostgreSQL | 5433 |
| Redis | 6380 |

### Deploy

```bash
# First deployment (with seed data)
npm run deploy:bob -- --seed

# Subsequent deployments
npm run deploy:bob
```

The deploy script pulls latest code, builds Docker images, starts services, runs migrations, and optionally seeds.

### Manual Docker Compose

```bash
docker compose -f docker-compose.bob.yml up -d
```

## Testing

```bash
npm test
```

## IOI Pipeline Flow

1. **Raw Read Ingestion** — RFID reader sends tag detection event
2. **Tag Resolution** — EPC code maps to a registered tag/item
3. **Movement Interpretation** — Doorway readers detect IN/OUT; zone readers detect placement
4. **State Projection** — Item state updated (HOME, OUT, MISPLACED)
5. **Alert Evaluation** — Rules engine checks for missing essentials, misplaced items
6. **WebSocket Broadcast** — Real-time updates pushed to all connected clients

## Future Roadmap

- [x] Simulation scripts (full scenario + quick test)
- [x] Real-time monitoring dashboard
- [x] Production deployment config (Bob / Mac Mini M4)
- Hardware integrations (RFID/NFC reader protocols)
- Home Assistant / Control4 integration
- Mobile app (React Native)
- Cloud and edge deployment modes
- Machine learning for movement pattern detection
- Multi-household support
- Geofencing and GPS integration
