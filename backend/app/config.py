from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    frontend_origin: str = "http://localhost:5173"
    cache_dir: str = "./cache"
    cron_secret: str = ""
    gemini_api_key: str = ""
    firebase_service_account_json: str = ""
    firebase_service_account_path: str = ""
    test_mode: bool = False
    http_timeout_seconds: float = 10.0

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    def cors_origins(self) -> list[str]:
        """Parse comma-separated FRONTEND_ORIGIN values."""
        return [o.strip() for o in self.frontend_origin.split(",") if o.strip()]


settings = Settings()
