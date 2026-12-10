from dataclasses import dataclass
import os


@dataclass(frozen=True)
class Settings:
    sentinel_hub_client_id: str | None = os.getenv("SENTINEL_HUB_CLIENT_ID")
    sentinel_hub_client_secret: str | None = os.getenv("SENTINEL_HUB_CLIENT_SECRET")
    sentinel_days_back: int = int(os.getenv("SENTINEL_DAYS_BACK", "90"))
    sentinel_max_cloud_percent: int = int(os.getenv("SENTINEL_MAX_CLOUD_PERCENT", "70"))
    imagery_timeout_seconds: float = float(os.getenv("IMAGERY_TIMEOUT_SECONDS", "45"))
    cors_origins: tuple[str, ...] = tuple(
        origin.strip()
        for origin in os.getenv("TERRAINTEL_CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",")
        if origin.strip()
    )


settings = Settings()
