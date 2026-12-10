from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import router
from app.core.config import settings

app = FastAPI(
    title="TerrainTel Geospatial Intelligence API",
    description="A modular academic prototype for satellite image review and heuristic terrain summaries.",
    version="0.2.0",
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=list(settings.cors_origins),
    allow_methods=["GET"],
    allow_headers=["*"],
)
app.include_router(router, prefix="/api")
