#!/bin/sh
set -e

echo "Waiting for database..."
until node -e "
  const { PrismaClient } = require('@prisma/client');
  const p = new PrismaClient();
  p.\$connect().then(() => { p.\$disconnect(); process.exit(0); }).catch(() => process.exit(1));
" 2>/dev/null; do
  sleep 2
done

echo "Running database migrations..."
cd packages/database && npx prisma db push --skip-generate && cd ../..

echo "Starting server..."
exec node --import tsx apps/web/server.ts
