from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "SuperScraper API"
    app_env: str = "development"
    database_url: str = "postgresql://superscraper:superscraper@localhost:5432/superscraper"
    redis_url: str = "redis://localhost:6379/0"
    cors_origins: str = "http://localhost:3000,http://127.0.0.1:3000,http://localhost:3010,http://127.0.0.1:3010"
    cache_ttl_seconds: int = 86400
    fetch_timeout_seconds: float = 20.0
    user_agent: str = "SuperScraper/0.1 (+https://localhost)"

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
