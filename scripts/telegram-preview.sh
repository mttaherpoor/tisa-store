#!/usr/bin/env bash
# Isolated test accounts only. No Bot API calls or production credentials.
set -euo pipefail
cd "$(dirname "$0")/../backend"
directory=$(mktemp -d)
trap 'rm -f "$directory/db.sqlite3" "$directory/db.sqlite3-journal"; rmdir "$directory"' EXIT
export TISA_E2E=1 TISA_E2E_DB="$directory/db.sqlite3" DJANGO_SETTINGS_MODULE=config.setting.test
.venv/bin/python manage.py migrate --noinput
.venv/bin/python manage.py seed_e2e
echo "Open http://localhost:8102/accounts/login/ and request a code for 09120000001."
.venv/bin/python manage.py runserver 127.0.0.1:8102 --noreload
