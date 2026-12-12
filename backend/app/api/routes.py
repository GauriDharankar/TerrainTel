from fastapi import APIRouter, Query

from app.services.analysis import analyze_area
from app.services.geocoding import reverse_geocode, search_places

router = APIRouter(prefix="/api")


@router.get("/health")
def health():
    return {"status": "ok", "service": "TerrainTel API"}


@router.get("/geocode/search")
async def geocode_search(q: str = Query(..., min_length=3, max_length=120)):
    return await search_places(q)


@router.get("/geocode")
async def geocode(
    lat: float = Query(..., ge=-85, le=85),
    lon: float = Query(..., ge=-180, le=180),
):
    return await reverse_geocode(lat, lon)


@router.get("/analyze")
async def analyze(
    lat: float = Query(..., ge=-85, le=85),
    lon: float = Query(..., ge=-180, le=180),
    radius_m: int = Query(900, ge=250, le=5000),
):
    return await analyze_area(lat, lon, radius_m)