@echo off
REM Backend (REST API, port 8000) and frontend (the game, port 5173) run separately.
cd /d "%~dp0backend"
python -m pip install -q -r requirements.txt 2>nul || python -m pip install -q Django djangorestframework djangorestframework-simplejwt
python manage.py migrate --noinput
python manage.py seed_kites
start "Patang API" python manage.py runserver 127.0.0.1:8000
start "Patang game" python "%~dp0tools\serve.py"
timeout /t 3 >nul
start "" http://127.0.0.1:5173/
