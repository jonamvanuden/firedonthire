#!/usr/bin/env bash
# Runs on the server after GitHub Actions uploaded a fresh build.
set -euo pipefail
cd /srv/firedonthire

# Apply pending database migrations (needs .env with DATABASE_URI + PAYLOAD_SECRET).
if [ -d migrations ]; then
  npx --no-install payload migrate
fi

chown -R www-data:www-data /srv/firedonthire

if systemctl list-unit-files | grep -q '^firedonthire.service'; then
  systemctl restart firedonthire
  sleep 3
  systemctl is-active --quiet firedonthire && echo "✅ firedonthire restarted" || {
    journalctl -u firedonthire -n 40 --no-pager
    exit 1
  }
else
  echo "⚠️  firedonthire.service not installed yet — see README → Deployment"
fi
