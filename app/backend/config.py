"""Application configuration management."""
import os
from typing import Optional


class Config:
    """Base configuration class."""
    
    # Flask
    DEBUG = os.getenv("DEBUG", "False").lower() == "true"
    SECRET_KEY = os.getenv("SECRET_KEY", "dev-secret-key-change-in-production")
    APP_PORT = int(os.getenv("APP_PORT", 8080))
    
    # TMDB API
    TMDB_API_KEY = os.getenv("API_KEY")
    TMDB_BASE_URL = "https://api.themoviedb.org/3"
    TMDB_IMAGE_BASE_URL = "https://image.tmdb.org/t/p"
    TMDB_REQUEST_TIMEOUT = 10  # seconds
    
    # MongoDB
    MONGODB_DATABASE = os.getenv("MONGODB_DATABASE", "cineindex")
    MONGODB_HOST = os.getenv("MONGODB_HOST", "localhost")
    MONGODB_PORT = int(os.getenv("MONGODB_PORT", 27017))
    MONGODB_USERNAME = os.getenv("MONGODB_USERNAME", "")
    MONGODB_PASSWORD = os.getenv("MONGODB_PASSWORD", "")
    
    @property
    def MONGODB_URI(self) -> str:
        """Build MongoDB connection URI."""
        if self.MONGODB_USERNAME and self.MONGODB_PASSWORD:
            return f'mongodb://{self.MONGODB_USERNAME}:{self.MONGODB_PASSWORD}@{self.MONGODB_HOST}:{self.MONGODB_PORT}/{self.MONGODB_DATABASE}?authSource=admin'
        return f'mongodb://{self.MONGODB_HOST}:{self.MONGODB_PORT}/{self.MONGODB_DATABASE}'
    
    # Redis
    REDIS_HOST = os.getenv("REDIS_HOST", "localhost")
    REDIS_PORT = int(os.getenv("REDIS_PORT", 6379))
    REDIS_DB = int(os.getenv("REDIS_DB", 0))
    REDIS_PASSWORD = os.getenv("REDIS_PASSWORD")
    REDIS_MAX_CONNECTIONS = int(os.getenv("REDIS_MAX_CONNECTIONS", 50))
    
    # Cache TTLs (in seconds)
    CACHE_TTL_SEARCH = 3600  # 1 hour
    CACHE_TTL_ACTOR_DETAILS = 86400  # 24 hours
    CACHE_TTL_MOVIE_DETAILS = 86400  # 24 hours
    CACHE_TTL_TRENDING = 3600  # 1 hour
    CACHE_TTL_POPULAR = 21600  # 6 hours
    
    # Logging
    LOG_LEVEL = os.getenv("LOG_LEVEL", "INFO")
    LOG_FILE = os.getenv("LOG_FILE", "app.log")
    
    # Rate Limiting
    RATE_LIMIT_ENABLED = os.getenv("RATE_LIMIT_ENABLED", "True").lower() == "true"
    RATE_LIMIT_DEFAULT = os.getenv("RATE_LIMIT_DEFAULT", "100 per hour")

    # OpenTelemetry
    OTEL_SERVICE_NAME = os.getenv("OTEL_SERVICE_NAME", "cineindex-backend")
    OTEL_EXPORTER_OTLP_ENDPOINT = os.getenv("OTEL_EXPORTER_OTLP_ENDPOINT", "http://localhost:4318")
    OTEL_ENVIRONMENT = os.getenv("OTEL_ENVIRONMENT", "development")
    
    @classmethod
    def validate(cls) -> list[str]:
        """Validate required configuration."""
        errors = []
        
        if not cls.TMDB_API_KEY:
            errors.append("TMDB_API_KEY (API_KEY) environment variable is required")
        
        return errors


# Create config instance
config = Config()
