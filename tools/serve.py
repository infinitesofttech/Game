"""Serves the frontend folder while developing: python tools/serve.py [port]

Python's own `-m http.server` queues only 5 connections, so a page made of many files can fail to load.
"""
import functools
import http.server
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent / "frontend"


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map,
                      ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".mp3": "audio/mpeg"}

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")  # always check for a newer file
        super().end_headers()


class Server(http.server.ThreadingHTTPServer):
    request_queue_size = 128


port = int(sys.argv[1]) if len(sys.argv) > 1 else 5173
print(f"Game: http://127.0.0.1:{port}/", flush=True)
Server(("127.0.0.1", port), functools.partial(Handler, directory=str(ROOT))).serve_forever()
