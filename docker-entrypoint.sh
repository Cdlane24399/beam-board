#!/bin/sh
set -e

# Wait for database to be ready
echo "Waiting for database..."
sleep 5

# Run migrations
echo "Running database migrations..."
npx prisma db push --accept-data-loss || echo "Migration may have already been applied"

# Start the app
echo "Starting Beam..."
exec npm start
