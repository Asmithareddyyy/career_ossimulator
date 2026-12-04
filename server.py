"""
CareerOS: Future-Self Simulator — Lightweight Zero-Dependency Server
Serves the static frontend and proxies /api/gemini requests when GEMINI_API_KEY
is configured in the environment (keeping secrets completely out of the repo).
"""

import json
import mimetypes
import os
import urllib.error
import urllib.request
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
PUBLIC_DIR = BASE_DIR / "public"

# Ensure modern web MIME types on Windows/Linux
mimetypes.add_type("application/javascript", ".js")
mimetypes.add_type("application/javascript", ".mjs")
mimetypes.add_type("text/css", ".css")
mimetypes.add_type("image/svg+xml", ".svg")
mimetypes.add_type("application/json", ".json")


def load_dotenv(env_path: Path) -> None:
    """Load key=value pairs from a local .env file if present."""
    if not env_path.exists():
        return
    for raw_line in env_path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        key = key.strip()
        value = value.strip().strip('"').strip("'")
        if key and key not in os.environ:
            os.environ[key] = value


load_dotenv(BASE_DIR / ".env")


class CareerOSHandler(SimpleHTTPRequestHandler):
    """HTTP handler serving public/ assets and /api/* endpoints."""

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(PUBLIC_DIR), **kwargs)

    def end_headers(self) -> None:
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def _send_json(self, status: int, payload: dict) -> None:
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self) -> None:
        if self.path == "/api/health":
            has_server_key = bool(os.environ.get("GEMINI_API_KEY", "").strip())
            self._send_json(
                200,
                {
                    "status": "ok",
                    "app": "CareerOS: Future-Self Simulator",
                    "serverGeminiConfigured": has_server_key,
                    "model": os.environ.get("GEMINI_MODEL", "gemini-2.5-flash"),
                },
            )
            return

        # SPA fallback to index.html for clean routes
        clean_path = self.path.split("?", 1)[0]
        if clean_path == "/":
            self.path = "/index.html"
        else:
            candidate = PUBLIC_DIR / clean_path.lstrip("/")
            if not candidate.exists():
                self.path = "/index.html"
        super().do_GET()

    def do_POST(self) -> None:
        if self.path != "/api/gemini":
            self._send_json(404, {"error": "Not found"})
            return

        content_length = int(self.headers.get("Content-Length", "0"))
        if content_length <= 0 or content_length > 2_000_000:
            self._send_json(400, {"error": "Invalid request payload size"})
            return

        try:
            raw_body = self.rfile.read(content_length)
            data = json.loads(raw_body.decode("utf-8"))
        except (ValueError, UnicodeDecodeError):
            self._send_json(400, {"error": "Invalid JSON body"})
            return

        api_key = os.environ.get("GEMINI_API_KEY", "").strip()
        if not api_key:
            self._send_json(
                503,
                {
                    "error": "SERVER_KEY_NOT_CONFIGURED",
                    "message": "No server GEMINI_API_KEY configured.",
                },
            )
            return

        model = data.get("model") or os.environ.get("GEMINI_MODEL", "gemini-2.5-flash")
        contents = data.get("contents")
        system_instruction = data.get("systemInstruction")
        generation_config = data.get("generationConfig", {})

        if not contents:
            self._send_json(400, {"error": "Missing contents"})
            return

        gemini_payload = {"contents": contents}
        if system_instruction:
            gemini_payload["systemInstruction"] = system_instruction
        if generation_config:
            gemini_payload["generationConfig"] = generation_config

        url = (
            f"https://generativelanguage.googleapis.com/v1beta/models/"
            f"{model}:generateContent?key={api_key}"
        )
        req = urllib.request.Request(
            url,
            data=json.dumps(gemini_payload).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )

        try:
            with urllib.request.urlopen(req, timeout=45) as resp:
                resp_body = resp.read().decode("utf-8")
                self._send_json(200, json.loads(resp_body))
        except urllib.error.HTTPError as exc:
            err_text = exc.read().decode("utf-8", errors="replace")
            self._send_json(
                exc.code,
                {"error": "GEMINI_API_ERROR", "details": err_text},
            )
        except Exception as exc:
            self._send_json(
                502,
                {"error": "GEMINI_UPSTREAM_FAILED", "details": str(exc)},
            )


def main() -> None:
    port = int(os.environ.get("PORT", "8080"))
    host = os.environ.get("HOST", "0.0.0.0")
    server = ThreadingHTTPServer((host, port), CareerOSHandler)
    print(f"CareerOS server listening on http://{host}:{port}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down CareerOS server.")
        server.server_close()


if __name__ == "__main__":
    main()
