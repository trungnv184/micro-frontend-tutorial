#!/bin/bash

# =============================================================================
# microfrontend-admin — Start Script
# Kills any processes on ports 3000–3004, then starts all 5 apps.
# =============================================================================

set -e

PORTS=(3000 3001 3002 3003 3004)

echo ">>> Checking for processes on ports ${PORTS[*]}..."

for PORT in "${PORTS[@]}"; do
  PID=$(lsof -ti :$PORT 2>/dev/null || true)
  if [ -n "$PID" ]; then
    echo "    Port $PORT is in use (PID $PID) — killing..."
    kill -9 $PID 2>/dev/null || true
  else
    echo "    Port $PORT is free"
  fi
done

echo ""
echo ">>> Starting all 5 apps..."
npm start
