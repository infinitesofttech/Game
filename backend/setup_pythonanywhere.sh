#!/bin/bash
# Run once in a PythonAnywhere Bash console, AFTER creating the web app on the Web tab:
#     bash ~/pkc/backend/setup_pythonanywhere.sh 3.11        (the same Python version as the web app)
# Safe to run again: it keeps the database and the secret key.
set -e
PY=${1:-3.11}
APP="$(cd "$(dirname "$0")" && pwd)"
VENV="$HOME/.virtualenvs/pkc"
WSGI="/var/www/$(echo "$USER" | tr 'A-Z' 'a-z')_pythonanywhere_com_wsgi.py"
HOST="$(echo "$USER" | tr 'A-Z' 'a-z').pythonanywhere.com"
[ -f "$WSGI" ] || { echo "Create the web app first (Web tab -> Add a new web app -> Manual configuration -> Python $PY)."; exit 1; }

"python$PY" -m venv "$VENV"
"$VENV/bin/pip" install -q --upgrade pip
grep -v '^mysqlclient' "$APP/requirements.txt" > /tmp/req-$$.txt   # SQLite for now, so no MySQL driver
"$VENV/bin/pip" install -q -r /tmp/req-$$.txt && rm /tmp/req-$$.txt

[ -f "$HOME/.pkc_secret" ] || { "$VENV/bin/python" -c "import secrets;print(secrets.token_urlsafe(50))" > "$HOME/.pkc_secret"; chmod 600 "$HOME/.pkc_secret"; }
cd "$APP"
"$VENV/bin/python" manage.py migrate --noinput
"$VENV/bin/python" manage.py seed_kites

cat > "$WSGI" <<PY
import os, sys
sys.path.insert(0, "$APP")
os.environ["DJANGO_SETTINGS_MODULE"] = "config.settings"
os.environ["DJANGO_DEBUG"] = "0"
os.environ["DJANGO_SECRET_KEY"] = open("$HOME/.pkc_secret").read().strip()
os.environ["ALLOWED_HOSTS"] = "$HOST"
# the Android app (https://localhost) and the game running on your own computer
os.environ["CORS_ORIGINS"] = "https://localhost,http://127.0.0.1:5173,http://localhost:5173"
from django.core.wsgi import get_wsgi_application
application = get_wsgi_application()
PY
echo
echo "DONE. On the Web tab set Virtualenv to $VENV and press Reload."
