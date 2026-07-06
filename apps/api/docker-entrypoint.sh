#!/bin/sh
# Apply pending migrations, then start the API. Idempotent on every boot.
set -e

echo "Running database migrations…"
npx prisma migrate deploy

echo "Starting AutomationHub API…"
exec node dist/main.js
