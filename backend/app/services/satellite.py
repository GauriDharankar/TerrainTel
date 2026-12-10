from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from io import BytesIO
from math import cos, radians

import httpx
from fastapi import HTTPException
from PIL import Image, UnidentifiedImageError

from app.core.config import settings
from app.models.schemas import ImageryMetadata

ESRI_EXPORT_URL = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export"
SENTINEL_TOKEN_URL = "https://services.sentinel-hub.com/oauth/token"
SENTINEL_PROCESS_URL = "https://services.sentinel-hub.com/api/v1/process"


@dataclass
class SatelliteScene:
    image_bytes: bytes
    metadata: ImageryMetadata


def make_bbox(latitude: float, longitude: float, radius_m: int) -> list[float]:
    latitude_radius = radius_m / 111_320
    longitude_radius = radius_m / (111_320 * max(0.15, cos(radians(latitude))))
    return [
        max(-180, longitude - longitude_radius),
        max(-90, latitude - latitude_radius),
        min(180, longitude + longitude_radius),
        min(90, latitude + latitude_radius),
    ]


def _validate_image(content: bytes) -> str:
    try:
        with Image.open(BytesIO(content)) as image:
            image.verify()
            return image.format.lower() if image.format else "png"
    except (UnidentifiedImageError, OSError) as error:
        raise HTTPException(status_code=502, detail="The imagery provider returned an unreadable image.") from error


async def _sentinel_image(client: httpx.AsyncClient, bbox: list[float]) -> bytes:
    client_id = settings.sentinel_hub_client_id
    client_secret = settings.sentinel_hub_client_secret
    if not client_id or not client_secret:
        raise ValueError("Sentinel Hub credentials are not configured")

    token_response = await client.post(
        SENTINEL_TOKEN_URL,
        data={"grant_type": "client_credentials", "client_id": client_id, "client_secret": client_secret},
    )
    token_response.raise_for_status()
    token = token_response.json()["access_token"]
    end = datetime.now(timezone.utc)
    start = end - timedelta(days=settings.sentinel_days_back)
    evalscript = """//VERSION=3
function setup() {
  return { input: [{ bands: ["B02", "B03", "B04", "dataMask"] }],
           output: { bands: 4, sampleType: "UINT8" } };
}
function evaluatePixel(s) {
  return [s.B04 * 510, s.B03 * 510, s.B02 * 510, s.dataMask * 255];
}
"""
    response = await client.post(
        SENTINEL_PROCESS_URL,
        headers={"Authorization": f"Bearer {token}"},
        json={
            "input": {
                "bounds": {"bbox": bbox, "properties": {"crs": "http://www.opengis.net/def/crs/EPSG/0/4326"}},
                "data": [{"type": "sentinel-2-l2a", "dataFilter": {
                    "timeRange": {"from": start.isoformat(), "to": end.isoformat()},
                    "maxCloudCoverage": settings.sentinel_max_cloud_percent,
                }}],
            },
            "output": {"width": 512, "height": 512, "responses": [{"identifier": "default", "format": {"type": "image/png"}}]},
            "evalscript": evalscript,
        },
    )
    response.raise_for_status()
    _validate_image(response.content)
    with Image.open(BytesIO(response.content)) as image:
        alpha_max = image.convert("RGBA").getchannel("A").getextrema()[1]
        if alpha_max == 0:
            raise ValueError("Sentinel Hub returned no valid scene pixels")
    return response.content


async def _esri_image(client: httpx.AsyncClient, bbox: list[float]) -> bytes:
    response = await client.get(
        ESRI_EXPORT_URL,
        params={"bbox": ",".join(f"{value:.7f}" for value in bbox), "bboxSR": "4326", "imageSR": "4326",
                "size": "512,512", "format": "png32", "f": "image"},
    )
    response.raise_for_status()
    _validate_image(response.content)
    return response.content


async def retrieve_scene(latitude: float, longitude: float, radius_m: int) -> SatelliteScene:
    bbox = make_bbox(latitude, longitude, radius_m)
    timeout = httpx.Timeout(settings.imagery_timeout_seconds, connect=15)
    async with httpx.AsyncClient(timeout=timeout, follow_redirects=True) as client:
        if settings.sentinel_hub_client_id and settings.sentinel_hub_client_secret:
            try:
                image_bytes = await _sentinel_image(client, bbox)
                return SatelliteScene(
                    image_bytes=image_bytes,
                    metadata=ImageryMetadata(
                        source="Sentinel-2 L2A · Sentinel Hub",
                        captured_window=f"Available scenes from the last {settings.sentinel_days_back} days",
                        cloud_filter_max_percent=settings.sentinel_max_cloud_percent,
                    ),
                )
            except (httpx.HTTPError, KeyError, ValueError):
                fallback_note = "Sentinel Hub was unavailable; the report uses the clearly labeled Esri fallback."
        else:
            fallback_note = "Sentinel Hub credentials are not configured; this is not Sentinel-2 imagery."

        try:
            image_bytes = await _esri_image(client, bbox)
        except (httpx.HTTPError, UnidentifiedImageError, OSError) as error:
            raise HTTPException(status_code=502, detail="Could not retrieve imagery. Check your connection and try again.") from error
        return SatelliteScene(
            image_bytes=image_bytes,
            metadata=ImageryMetadata(
                source="Esri World Imagery · demo fallback",
                captured_window="Provider mosaic; capture date is not exposed by this endpoint",
                fallback_note=fallback_note,
            ),
        )
