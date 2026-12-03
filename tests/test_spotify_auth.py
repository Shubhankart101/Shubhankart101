import io
import json
import sys
import unittest
import urllib.parse
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from scripts.spotify_auth import (
    DEFAULT_REDIRECT_URI,
    SCOPES,
    build_authorize_url,
    exchange_code_for_tokens,
)


class SpotifyAuthHelperTests(unittest.TestCase):
    def test_build_authorize_url_includes_required_scopes_and_state(self):
        url = build_authorize_url("cid123", DEFAULT_REDIRECT_URI, "state-xyz")
        parsed = urllib.parse.urlparse(url)
        params = urllib.parse.parse_qs(parsed.query)

        self.assertEqual(parsed.netloc, "accounts.spotify.com")
        self.assertEqual(params["client_id"], ["cid123"])
        self.assertEqual(params["redirect_uri"], [DEFAULT_REDIRECT_URI])
        self.assertEqual(params["state"], ["state-xyz"])
        self.assertEqual(params["scope"], [SCOPES])

    def test_exchange_code_for_tokens_sends_basic_auth_and_parses_refresh_token(self):
        payload = io.BytesIO(
            json.dumps({"access_token": "acc", "refresh_token": "ref123"}).encode("utf-8")
        )
        with patch("urllib.request.urlopen", return_value=payload) as mocked_open:
            tokens = exchange_code_for_tokens("cid", "csec", "auth-code", DEFAULT_REDIRECT_URI)

        self.assertEqual(tokens["refresh_token"], "ref123")
        req = mocked_open.call_args.args[0]
        self.assertTrue(req.get_header("Authorization").startswith("Basic "))
        self.assertIn(b"grant_type=authorization_code", req.data)


if __name__ == "__main__":
    unittest.main()
