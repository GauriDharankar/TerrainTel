from __future__ import annotations

import asyncio
import time

import httpx
from fastapi import HTTPException

from app.models.schemas import LocationResult

NOMINATIM_URL = "https://nominatim.openstreetmap.org"
USER_AGENT = "TerrainTelAcademicPrototype/0.2 (geospatial demo)"
_nominatim_lock = asyncio.Lock()
_last_nominatim_request = 0.0
_reverse_cache: dict[tuple[float, float], str] = {}


async def _respect_public_rate_limit() -> None:
    global _last_nominatim_request
    async with _nominatim_lock:
        delay = 1.0 - (time.monotonic() - _last_nominatim_request)
        if delay > 0:
            await asyncio.sleep(delay)
        _last_nominatim_request = time.monotonic()


async def reverse_geocode(latitude: float, longitude: float) -> str:
    cache_key = (round(latitude, 4), round(longitude, 4))
    if cache_key in _reverse_cache:
        return _reverse_cache[cache_key]
    try:
        await _respect_public_rate_limit()
        async with httpx.AsyncClient(timeout=12) as client:
            response = await client.get(
                f"{NOMINATIM_URL}/reverse",
                params={"lat": latitude, "lon": longitude, "format": "jsonv2", "zoom": 14},
                headers={"User-Agent": USER_AGENT},
            )
            response.raise_for_status()
            label = response.json().get("display_name") or f"{latitude:.5f}, {longitude:.5f}"
            if len(_reverse_cache) >= 500:
                _reverse_cache.clear()
            _reverse_cache[cache_key] = label
            return label
    except (httpx.HTTPError, ValueError):
        return f"{latitude:.5f}, {longitude:.5f}"


async def search_locations(query: str) -> list[LocationResult]:
    try:
        await _respect_public_rate_limit()
        async with httpx.AsyncClient(timeout=12) as client:
            response = await client.get(
                f"{NOMINATIM_URL}/search",
                params={"q": query, "format": "jsonv2", "limit": 5},
                headers={"User-Agent": USER_AGENT},
            )
            response.raise_for_status()
            records = response.json()
            return [
                LocationResult(
                    latitude=float(item["lat"]),
                    longitude=float(item["lon"]),
                    label=item.get("display_name", query),
                )
                for item in records
                if -85 <= float(item["lat"]) <= 85
            ]
    except (httpx.HTTPError, ValueError, KeyError) as error:
        raise HTTPException(status_code=502, detail="Place search is unavailable. You can still select a point on the map.") from error
