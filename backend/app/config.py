from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "RoastCraft API"
    app_version: str = "2.1.0"
    database_url: str = "sqlite:///./roastcraft.db"

    jwt_secret_key: str = "roastcraft-dev-signing-key-change-in-production"
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = 720

    auth0_domain: str = ""
    auth0_audience: str = "https://api.roastcraft.app"
    auth0_algorithms: str = "RS256"
    jwks_cache_ttl_seconds: int = 3600

    cors_origins: str = "http://localhost:3000,http://127.0.0.1:3000"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def normalized_database_url(self) -> str:
        url = self.database_url
        if url.startswith("postgres://"):
            return url.replace("postgres://", "postgresql+psycopg://", 1)
        if url.startswith("postgresql://") and "+psycopg" not in url:
            return url.replace("postgresql://", "postgresql+psycopg://", 1)
        return url

    @property
    def cors_origins_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def auth0_algorithms_list(self) -> list[str]:
        return [alg.strip() for alg in self.auth0_algorithms.split(",") if alg.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
