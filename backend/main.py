#!/usr/bin/env python3
"""
DocMind AI – FastAPI Backend
Intelligent Multimodal Document Understanding Platform
"""
import os
import time
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import JSONResponse
from loguru import logger
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded

from database.db import init_db
from routers import auth, documents, ocr, layout, embedding, knowledge_graph, ai_insights, mindmap, analytics, export
from config import settings

# Rate limiter
limiter = Limiter(key_func=get_remote_address)

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup and shutdown events."""
    logger.info("🚀 DocMind AI Backend starting up...")
    await init_db()
    logger.info("✅ Database initialized")
    logger.info(f"🤖 AI Mode: {'Heavy' if settings.USE_HEAVY_MODELS else 'Light (fast)'}")
    logger.info(f"🔑 Gemini API: {'Connected' if settings.GEMINI_API_KEY else 'Mock Mode'}")
    yield
    logger.info("🛑 DocMind AI Backend shutting down...")

app = FastAPI(
    title="DocMind AI",
    description="Intelligent Multimodal Document Understanding Platform",
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/api/docs",
    redoc_url="/api/redoc",
)

# Rate limiting
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_middleware(GZipMiddleware, minimum_size=1000)

# Request timing middleware
@app.middleware("http")
async def add_process_time_header(request: Request, call_next):
    start = time.time()
    response = await call_next(request)
    process_time = time.time() - start
    response.headers["X-Process-Time"] = str(process_time)
    response.headers["X-Powered-By"] = "DocMind AI"
    return response

# Global error handler
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error(f"Unhandled error: {exc}")
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal server error", "error": str(exc)[:200]},
    )

# Routers
app.include_router(auth.router, prefix="/api/auth", tags=["Authentication"])
app.include_router(documents.router, prefix="/api/documents", tags=["Documents"])
app.include_router(ocr.router, prefix="/api/ocr", tags=["OCR"])
app.include_router(layout.router, prefix="/api/layout", tags=["Layout"])
app.include_router(embedding.router, prefix="/api/embedding", tags=["Embedding"])
app.include_router(knowledge_graph.router, prefix="/api/knowledge-graph", tags=["Knowledge Graph"])
app.include_router(ai_insights.router, prefix="/api/ai", tags=["AI Insights"])
app.include_router(mindmap.router, prefix="/api/mindmap", tags=["Mind Map"])
app.include_router(analytics.router, prefix="/api/analytics", tags=["Analytics"])
app.include_router(export.router, prefix="/api/export", tags=["Export"])

@app.get("/health", tags=["Health"])
async def health_check():
    """Health check endpoint for deployment monitoring."""
    return {
        "status": "healthy",
        "version": "1.0.0",
        "service": "DocMind AI",
        "timestamp": time.time(),
        "ai_mode": "heavy" if settings.USE_HEAVY_MODELS else "light",
        "gemini": bool(settings.GEMINI_API_KEY),
        "groq": bool(settings.GROQ_API_KEY),
    }

@app.get("/", tags=["Root"])
async def root():
    return {
        "message": "DocMind AI Backend API",
        "docs": "/api/docs",
        "health": "/health",
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=int(os.getenv("PORT", 8000)),
        reload=settings.DEBUG,
        log_level="info",
    )
