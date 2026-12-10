"""Google Play in-app purchase verification (coin packs).

The Android app sends product_id + purchase_token from Google Play Billing. We NEVER credit coins on the
client's say-so: the token is verified with the Google Play Developer API, then credited through the ledger
using the token as the unique reference, so replaying a token cannot credit twice.

Needs: pip install google-api-python-client google-auth
Env:   GOOGLE_PLAY_PACKAGE=com.yourcompany.patangkapoche
       GOOGLE_PLAY_SERVICE_ACCOUNT_JSON=/path/to/service-account.json  (keep OUTSIDE the repo)
"""
import hashlib
import os

from django.conf import settings
from django.utils.module_loading import import_string

from .economy import EconomyError

COIN_PACKS = {"coins_500": 500, "coins_1200": 1200, "coins_3000": 3000}


def google_play_verify(product_id, purchase_token):
    """Return True only if Google says the purchase is valid (purchased state)."""
    package = os.environ.get("GOOGLE_PLAY_PACKAGE")
    key_file = os.environ.get("GOOGLE_PLAY_SERVICE_ACCOUNT_JSON")
    if not package or not key_file:
        raise EconomyError("iap_not_configured")
    from google.oauth2 import service_account  # lazy: only needed in production
    from googleapiclient.discovery import build
    creds = service_account.Credentials.from_service_account_file(
        key_file, scopes=["https://www.googleapis.com/auth/androidpublisher"])
    svc = build("androidpublisher", "v3", credentials=creds, cache_discovery=False)
    res = svc.purchases().products().get(packageName=package, productId=product_id, token=purchase_token).execute()
    return res.get("purchaseState") == 0


def token_reference(purchase_token):
    return hashlib.sha256(purchase_token.encode()).hexdigest()  # 64 chars, fits reference_id


def verifier():
    return import_string(getattr(settings, "IAP_VERIFIER", "game.iap.google_play_verify"))
