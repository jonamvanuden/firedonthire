#!/usr/bin/env bash
# Runs on the server after GitHub Actions uploaded a fresh build.
# Database migrations are NOT run automatically (Payload prompts interactively).
# After schema changes run manually:  cd /srv/firedonthire && npx payload migrate
set -euo pipefail
cd /srv/firedonthire

chown -R www-data:www-data /srv/firedonthire

if systemctl cat firedonthire.service >/dev/null 2>&1; then
  systemctl restart firedonthire
  sleep 4
  if systemctl is-active --quiet firedonthire; then
    echo "✅ firedonthire restarted"
  else
    journalctl -u firedonthire -n 40 --no-pager
    exit 1
  fi
else
  echo "⚠️  firedonthire.service not installed yet — see README → Deployment"
fi
