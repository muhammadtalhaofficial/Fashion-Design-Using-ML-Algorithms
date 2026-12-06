"""Server-side admin auth (stdlib only: hmac + hashlib + base64).

Replaces the browser-only demo gate. The password is verified on the server and
a short-lived HMAC-signed token is issued; protected endpoints require it. Not a
full user system — one admin account from config — but the trust boundary is now
server-side, not a client flag.
"""

from __future__ import annotations

import base64
import hashlib
import hmac
import time

from ..config import settings


def _b64(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).decode().rstrip("=")


def _unb64(s: str) -> bytes:
    pad = "=" * (-len(s) % 4)
    return base64.urlsafe_b64decode(s + pad)


def _sign(payload: str) -> str:
    sig = hmac.new(settings.auth_secret.encode(), payload.encode(), hashlib.sha256).digest()
    return _b64(sig)


def verify_credentials(user: str, password: str) -> bool:
    """Constant-time credential check against the configured admin account."""
    u_ok = hmac.compare_digest((user or "").strip().lower(), settings.admin_user.lower())
    p_ok = hmac.compare_digest(password or "", settings.admin_password)
    return u_ok and p_ok


def make_token(user: str) -> str:
    exp = int(time.time()) + settings.token_ttl_seconds
    payload = _b64(f"{user}:{exp}".encode())
    return f"{payload}.{_sign(payload)}"


def verify_token(token: str | None) -> str | None:
    """Return the user if the token is valid and unexpired, else None."""
    if not token:
        return None
    try:
        payload, sig = token.split(".", 1)
        if not hmac.compare_digest(sig, _sign(payload)):
            return None
        user, exp = _unb64(payload).decode().rsplit(":", 1)
        if int(exp) < int(time.time()):
            return None
        return user
    except Exception:
        return None
