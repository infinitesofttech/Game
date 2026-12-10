# Deploying the backend to PythonAnywhere

1. Push `backend/` to a private GitHub repo. Open a PythonAnywhere Bash console and `git clone` it.
2. `mkvirtualenv pkc --python=python3.11 && pip install -r requirements.txt` (use a Python version your plan supports).
3. **Databases** tab: create a MySQL database. Note host (`yourname.mysql.pythonanywhere-services.com`), name (`yourname$pkc`), user, password.
4. **Web** tab: Add new web app → Manual configuration → same Python version. Set virtualenv path.
5. WSGI file: replace contents with
   ```python
   import os, sys
   sys.path.insert(0, "/home/YOURNAME/backend")
   os.environ["DJANGO_SETTINGS_MODULE"] = "config.settings"
   os.environ["DJANGO_SECRET_KEY"] = "<long random string>"
   os.environ["DJANGO_DEBUG"] = "0"
   os.environ["ALLOWED_HOSTS"] = "YOURNAME.pythonanywhere.com"
   os.environ["DB_ENGINE"] = "mysql"
   os.environ["DB_NAME"] = "YOURNAME$pkc"
   os.environ["DB_USER"] = "YOURNAME"
   os.environ["DB_PASSWORD"] = "<db password>"
   os.environ["DB_HOST"] = "YOURNAME.mysql.pythonanywhere-services.com"
   from django.core.wsgi import get_wsgi_application
   application = get_wsgi_application()
   ```
6. In the console (with the same env vars exported): `python manage.py migrate && python manage.py seed_kites && python manage.py createsuperuser`.
7. Reload the web app. Test `https://YOURNAME.pythonanywhere.com/api/v1/kites/` (needs a token) and `/admin/`.
8. **Tasks** tab: schedule `python /home/YOURNAME/backend/manage.py end_season` weekly (same env vars) to pay weekly prizes and reset points.
9. Unity: set `BackendClient.baseUrl = "https://YOURNAME.pythonanywhere.com/api/v1/"`.

Google Play coin packs: install `google-api-python-client google-auth`, upload a service-account JSON **outside the repo**, set `GOOGLE_PLAY_PACKAGE` and `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON`. Until then `shop/iap/verify/` returns 503 (safe: nothing is credited).

PythonAnywhere is for this REST API only. Do not route real-time kite movement through it.

## Online battles
Run `python manage.py migrate` after updating (adds the room tables). Each player in a match calls the server about 6 times a second, so a free PythonAnywhere web app (one worker) will lag or stall with real players: use a paid plan, and load-test before publishing.

## Frontend (separate from the API)
1. Put the full API address in `frontend/config.js`, e.g. `API_URL: "https://YOURNAME.pythonanywhere.com"`.
2. Upload the `frontend/` folder to any static host.
3. On the API server set `CORS_ORIGINS` to that site's address (comma-separated for several), e.g. `os.environ["CORS_ORIGINS"] = "https://your-site.example"`. With `DJANGO_DEBUG=0` and no `CORS_ORIGINS`, browsers are refused.
4. For an Android app, wrap `frontend/` with Capacitor and add `https://localhost` to `CORS_ORIGINS`.
