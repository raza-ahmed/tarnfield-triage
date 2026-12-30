#!/bin/sh
# Vercel runs this for every deploy: update the database, then build the app.
set -e
if [ -n "$DATABASE_URL_UNPOOLED" ]; then
  npm run db:migrate
else
  echo "No database is connected to this deployment, so migrations were skipped."
fi
npm run build
