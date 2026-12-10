"""Lets a frontend served from another address call the API (browsers require it; native apps don't care).

Safe with this API because it logs in with a Bearer token, never with cookies.
"""
from django.conf import settings
from django.http import HttpResponse


class CorsMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        origin = request.headers.get("Origin")
        allowed = bool(origin) and request.path.startswith("/api/") and (
            "*" in settings.CORS_ORIGINS or origin in settings.CORS_ORIGINS)
        preflight = allowed and request.method == "OPTIONS"
        response = HttpResponse(status=204) if preflight else self.get_response(request)
        if allowed:
            response["Access-Control-Allow-Origin"] = origin
            response["Vary"] = "Origin"
            response["Access-Control-Allow-Methods"] = "GET, POST, PATCH, OPTIONS"
            response["Access-Control-Allow-Headers"] = "Authorization, Content-Type"
            response["Access-Control-Max-Age"] = "86400"
        return response
