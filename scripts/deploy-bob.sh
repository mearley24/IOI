#!/usr/bin/env bash
set -euo pipefail

# IOI Deploy Script for Bob (Mac Mini M4)
# Usage: bash scripts/deploy-bob.sh [--seed]

COMPOSE_FILE="docker-compose.bob.yml"
SEED=false

for arg in "$@"; do
  case $arg in
    --seed) SEED=true ;;
  esac
done

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  IOI Deploy → Bob"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# 1. Pull latest
echo ""
echo "[1/6] Pulling latest from git..."
git pull --ff-only || echo "Warning: git pull failed, continuing with current code"

# 2. Build
echo ""
echo "[2/6] Building Docker images..."
docker compose -f "$COMPOSE_FILE" build

# 3. Start services
echo ""
echo "[3/6] Starting services..."
docker compose -f "$COMPOSE_FILE" up -d

# 4. Wait for health
echo ""
echo "[4/6] Waiting for API health check..."
MAX_WAIT=60
WAITED=0
until curl -sf http://localhost:3001/api/v1/health > /dev/null 2>&1; do
  sleep 2
  WAITED=$((WAITED + 2))
  if [ "$WAITED" -ge "$MAX_WAIT" ]; then
    echo "ERROR: API did not become healthy within ${MAX_WAIT}s"
    docker compose -f "$COMPOSE_FILE" logs ioi-api --tail 50
    exit 1
  fi
  printf "."
done
echo ""
echo "  ✓ API is healthy"

# 5. Run migrations
echo ""
echo "[5/6] Running database migrations..."
docker compose -f "$COMPOSE_FILE" exec ioi-api npx prisma db push --skip-generate

# 6. Optionally seed
if [ "$SEED" = true ]; then
  echo ""
  echo "[6/6] Seeding database..."
  docker compose -f "$COMPOSE_FILE" exec ioi-api npx tsx prisma/seed.ts
else
  echo ""
  echo "[6/6] Skipping seed (use --seed to seed)"
fi

# Status
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  IOI is running on Bob!"
echo "  API:       http://localhost:3001"
echo "  Dashboard: http://localhost:3001/dashboard"
echo "  Postgres:  localhost:5433"
echo "  Redis:     localhost:6380"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
docker compose -f "$COMPOSE_FILE" ps
