import httpx
from fastapi import HTTPException

NOMINATIM = "https://nominatim.openstreetmap.org"
HEADERS = {"User-Agent": "TerrainTel/0.1 academic geospatial prototype"}


async def search_places(query: str):
    try:
        async with httpx.AsyncClient(timeout=15, headers=HEADERS) as client:
            response = await client.get(
                f"{NOMINATIM}/search",
                params={"q": query, "format": "jsonv2", "limit": 5},
            )
            response.raise_for_status()
            results = response.json()

        return [
            {
                "label": item["display_name"],
                "latitude": float(item["lat"]),
                "longitude": float(item["lon"]),
            }
            for item in results
        ]
    except httpx.HTTPError as exc:
        raise HTTPException(status_code=502, detail="Place search is unavailable.") from exc


async def reverse_geocode(latitude: float, longitude: float):
    try:
        async with httpx.AsyncClient(timeout=15, headers=HEADERS) as client:
            response = await client.get(
                f"{NOMINATIM}/reverse",
                params={
                    "lat": latitude,
                    "lon": longitude,
                    "format": "jsonv2",
                },
            )
            response.raise_for_status()
            result = response.json()

        return {"label": result.get("display_name", "Selected map location")}
    except httpx.HTTPError as exc:
        raise HTTPException(status_code=502, detail="Address lookup is unavailable.") from exc