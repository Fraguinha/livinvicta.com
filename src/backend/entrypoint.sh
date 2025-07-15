#!/bin/sh
set -e
node scripts/database.js
if [ "$NODE_ENV" = "development" ]; then
  node scripts/dev-database.js
fi
exec node dist/server.js
