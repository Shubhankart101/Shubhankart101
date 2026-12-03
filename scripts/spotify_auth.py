"""One-time local OAuth helper to obtain a Spotify refresh token for Netlify."""

import argparse
import base64
from http.server import BaseHTTPRequestHandler, HTTPServer
import json
import secrets
import sys
import urllib.error
import urllib.parse
import urllib.request
import webbrowser


DEFAULT_REDIRECT_URI = "http://127.0.0.1:8888/callback"
SCOPES = "user-read-currently-playing user-read-recently-played user-top-read"
AUTH_URL = "https://accounts.spotify.com/authorize"
TOKEN_URL = "https://accounts.spotify.com/api/token"


def build_authorize_url(client_id, redirect_uri, state, scopes=SCOPES):
    """Build the Spotify OAuth consent URL."""
    params = urllib.parse.urlencode(
        {
            "response_type": "code",
            "client_id": client_id,
            "scope": scopes,
            "redirect_uri": redirect_uri,
            "state": state,
            "show_dialog": "true",
        }
    )
    return f"{AUTH_URL}?{params}"


def exchange_code_for_tokens(client_id, client_secret, code, redirect_uri):
    """Exchange an authorization code for access and refresh tokens."""
    credentials = base64.b64encode(f"{client_id}:{client_secret}".encode("utf-8")).decode("ascii")
    body = urllib.parse.urlencode(
        {
            "grant_type": "authorization_code",
            "code": code,
            "redirect_uri": redirect_uri,
        }
    ).encode("utf-8")
    request = urllib.request.Request(
        TOKEN_URL,
        data=body,
        headers={
            "Authorization": f"Basic {credentials}",
            "Content-Type": "application/x-www-form-urlencoded",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            return json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as error:
        detail = error.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"Spotify token exchange failed ({error.code}): {detail}") from error


def capture_auth_code(client_id, redirect_uri):
    """Start a local HTTP listener to capture the OAuth callback code."""
    parsed = urllib.parse.urlparse(redirect_uri)
    host = parsed.hostname or "127.0.0.1"
    port = parsed.port or 8888
    expected_path = parsed.path or "/callback"
    expected_state = secrets.token_urlsafe(24)
    result = {"code": None, "error": None}

    class CallbackHandler(BaseHTTPRequestHandler):
        def do_GET(self):
            req_url = urllib.parse.urlparse(self.path)
            if req_url.path != expected_path:
                self.send_response(404)
                self.end_headers()
                return

            query = urllib.parse.parse_qs(req_url.query)
            if query.get("state", [None])[0] != expected_state:
                result["error"] = "OAuth state mismatch."
                status, body = 400, "State mismatch. Close this tab and retry."
            elif "error" in query:
                result["error"] = query["error"][0]
                status, body = 400, f"Spotify authorization failed: {result['error']}"
            elif "code" in query:
                result["code"] = query["code"][0]
                status, body = 200, "Authorization complete. Return to your terminal."
            else:
                result["error"] = "Missing authorization code."
                status, body = 400, "Missing code parameter."

            self.send_response(status)
            self.send_header("Content-Type", "text/plain; charset=utf-8")
            self.end_headers()
            self.wfile.write(body.encode("utf-8"))

        def log_message(self, format, *args):
            return

    server = HTTPServer((host, port), CallbackHandler)
    auth_url = build_authorize_url(client_id, redirect_uri, expected_state)
    print(f"Open this URL in your browser if it does not open automatically:\n{auth_url}\n")
    webbrowser.open(auth_url)

    while result["code"] is None and result["error"] is None:
        server.handle_request()
    server.server_close()

    if result["error"]:
        raise RuntimeError(result["error"])
    return result["code"]


def main(argv=None):
    parser = argparse.ArgumentParser(description="Generate a Spotify OAuth refresh token.")
    parser.add_argument("--client-id", required=True, help="Spotify App Client ID")
    parser.add_argument("--client-secret", required=True, help="Spotify App Client Secret")
    parser.add_argument(
        "--redirect-uri",
        default=DEFAULT_REDIRECT_URI,
        help=f"Registered Redirect URI (default: {DEFAULT_REDIRECT_URI})",
    )
    args = parser.parse_args(argv)

    code = capture_auth_code(args.client_id, args.redirect_uri)
    tokens = exchange_code_for_tokens(
        args.client_id, args.client_secret, code, args.redirect_uri
    )
    refresh_token = tokens.get("refresh_token")
    if not refresh_token:
        raise RuntimeError("Spotify response did not include a refresh_token.")

    print("\nSuccess! Add these environment variables in Netlify Site Configuration:")
    print(f"  SPOTIFY_CLIENT_ID={args.client_id}")
    print("  SPOTIFY_CLIENT_SECRET=<your client secret>")
    print(f"  SPOTIFY_REFRESH_TOKEN={refresh_token}")


if __name__ == "__main__":
    try:
        main()
    except (OSError, RuntimeError, ValueError) as exc:
        print(f"Spotify auth failed: {exc}", file=sys.stderr)
        raise SystemExit(1) from exc
