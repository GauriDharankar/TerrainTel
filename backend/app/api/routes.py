from __future__ import annotations

import base64
from datetime import datetime, timezone
from uuid import uuid4

from fastapi import APIRouter, HTTPException, Query

from app.models.schemas import HealthResponse, IntelligenceReport, LocationResult
from app.services.geocoding import reverse_geocode, search_locations
from app.services.image_analysis import analyze_image
from app.services.intelligence import generate_intelligence
from app.services.satellite import retrieve_scene

router = APIRouter()


@router.get("/health", response_model=HealthResponse, tags=["system"])
async def health() -> HealthResponse:
    return HealthResponse(status="ok", service="TerrainTel API", version="0.2.0")


@router.get("/geocode", response_model=LocationResult, tags=["locations"])
async def geocode(lat: float = Query(ge=-90, le=90), lon: float = Query(ge=-180, le=180)) -> LocationResult:
    label = await reverse_geocode(lat, lon)
    return LocationResult(latitude=lat, longitude=lon, label=label)


@router.get("/geocode/search", response_model=list[LocationResult], tags=["locations"])
async def geocode_search(q: str = Query(min_length=2, max_length=160)) -> list[LocationResult]:
    return await search_locations(q)


@router.get("/analyze", response_model=IntelligenceReport, tags=["analysis"])
async def analyze_location(
    lat: float = Query(ge=-85, le=85),
    lon: float = Query(ge=-180, le=180),
    radius_m: int = Query(default=900, ge=250, le=5000),
) -> IntelligenceReport:
    try:
        scene = await retrieve_scene(lat, lon, radius_m)
        analysis = analyze_image(scene.image_bytes)
    except HTTPException:
        raise
    except Exception as error:
        raise HTTPException(status_code=502, detail="The selected area could not be analyzed. Try another location.") from error

    location = await reverse_geocode(lat, lon)
    intelligence = generate_intelligence(analysis.metrics)
    encoded_image = base64.b64encode(scene.image_bytes).decode("ascii")
    return IntelligenceReport(
        report_id=f"TT-{uuid4().hex[:10].upper()}",
        generated_at=datetime.now(timezone.utc).isoformat(),
        latitude=lat,
        longitude=lon,
        location=location,
        radius_m=radius_m,
        imagery=scene.metadata,
        image_data_url=f"data:{analysis.mime_type};base64,{encoded_image}",
        metrics=analysis.metrics,
        surface_features=intelligence.surface_features,
        observations=intelligence.observations,
        review_priority=intelligence.review_priority,
        measurement_quality=intelligence.measurement_quality,
        recommendation=intelligence.recommendation,
        method_note=intelligence.method_note,
        limitations=intelligence.limitations,
    )
