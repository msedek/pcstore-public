from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    # Database
    database_url: str = "postgresql+asyncpg://pcstore:pcstore_dev@postgres:5432/pcstore"
    database_url_sync: str = "postgresql://pcstore:pcstore_dev@postgres:5432/pcstore"

    # Redis
    redis_url: str = "redis://redis:6379/0"

    # Solotodo
    solotodo_api_url: str = "https://publicapi.solotodo.com"
    solotodo_country_id: int = 1

    # Ollama
    ollama_url: str = "http://localhost:11434"
    ollama_model: str = "qwen2.5:7b"

    # Qdrant
    qdrant_url: str = "http://localhost:6333"
    qdrant_collection: str = "pcstore_prods"

    # App
    app_host: str = "0.0.0.0"
    app_port: int = 3961
    log_level: str = "INFO"

    class Config:
        env_file = ".env"


settings = Settings()
