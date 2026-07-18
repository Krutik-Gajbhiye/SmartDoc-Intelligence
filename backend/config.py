import os
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    # App
    PROJECT_NAME: str = "DocMind AI"
    DEBUG: bool = True
    ALLOWED_ORIGINS: list = ["*"]
    
    # Auth
    JWT_SECRET: str = os.getenv("JWT_SECRET", "super-secret-docmind-key-change-in-production")
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24
    
    # DB
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./docmind.db")
    
    # AI Engine Configurations
    USE_HEAVY_MODELS: bool = os.getenv("USE_HEAVY_MODELS", "false").lower() == "true"
    
    # API Keys
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")
    GROQ_API_KEY: str = os.getenv("GROQ_API_KEY", "")
    OPENAI_API_KEY: str = os.getenv("OPENAI_API_KEY", "")
    
    # Cloudinary Config
    CLOUDINARY_URL: str = os.getenv("CLOUDINARY_URL", "")

settings = Settings()
