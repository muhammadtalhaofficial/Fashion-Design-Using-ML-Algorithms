import os

from pydantic import BaseModel


class Settings(BaseModel):
    app_name: str = "SELLA AI Fashion Store"
    environment: str = "development"
    demo_mode: bool = True

    # Admin auth. Credentials are verified server-side (not in the browser).
    # Override via env for a real deployment; the defaults are the demo creds.
    admin_user: str = os.environ.get("SELLA_ADMIN_USER", "admin")
    admin_password: str = os.environ.get("SELLA_ADMIN_PASSWORD", "sella2024")
    # Secret for signing session tokens. SET THIS in any real deployment.
    auth_secret: str = os.environ.get("SELLA_AUTH_SECRET", "sella-dev-secret-change-me")
    token_ttl_seconds: int = 60 * 60 * 8  # 8 hours


settings = Settings()
