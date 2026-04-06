#!/bin/bash

# =============================================================================
# microfrontend-admin — Stop Script
# Kills all processes on ports 3000–3003.
# =============================================================================

set -e

PORTS=(3000 3001 3002 3003 3004)

echo ">>> Stopping all microfrontend apps..."

for PORT in "${PORTS[@]}"; do
  PID=$(lsof -ti :$PORT 2>/dev/null || true)
  if [ -n "$PID" ]; then
    echo "    Killing PID $PID on port $PORT..."
    kill -9 $PID 2>/dev/null || true
  else
    echo "    Port $PORT — nothing running"
  fi
done

echo ">>> All done."
