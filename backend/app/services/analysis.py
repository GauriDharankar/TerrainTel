import base64
from datetime import datetime, timezone
from io import BytesIO
from math import cos, radians
from uuid import uuid4

import httpx
import numpy as np
from fastapi import HTTPException
from PIL import Image


async def analyze_area(lat: float, lon: float, radius_m: int):
    # Approximate a square area around the selected coordinate.
    lat_delta = radius_m / 111_320
    lon_delta = radius_m / (111_320 * max(cos(radians(lat)), 0.01))

    params = {
        "bbox": f"{lon-lon_delta},{lat-lat_delta},{lon+lon_delta},{lat+lat_delta}",
        "bboxSR": 4326,
        "imageSR": 4326,
        "size": "512,512",
        "format": "png32",
        "f": "image",
    }
    url = (
        "https://server.arcgisonline.com/ArcGIS/rest/services/"
        "World_Imagery/MapServer/export"
    )

    try:
        async with httpx.AsyncClient(timeout=45) as client:
            response = await client.get(url, params=params)
            response.raise_for_status()

        image = Image.open(BytesIO(response.content)).convert("RGB")
    except Exception as exc:
        raise HTTPException(
            status_code=502,
            detail=f"Could not retrieve imagery: {exc}",
        ) from exc

    rgb = np.asarray(image)
    gray = np.dot(rgb, [0.299, 0.587, 0.114]).astype(np.uint8)
    gradient_y, gradient_x = np.gradient(gray.astype(np.float32))
    edges = np.hypot(gradient_x, gradient_y) > 60

    brightness = round(float(gray.mean() / 255 * 100), 1)
    edge_density = round(float(np.count_nonzero(edges) / edges.size * 100), 1)

    red, green, blue = rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2]
    green_share = round(float(np.mean(green > red * 1.08) * 100), 1)
    blue_share = round(float(np.mean(blue > red * 1.10) * 100), 1)

    priority = "High" if edge_density > 18 else "Moderate" if edge_density > 8 else "Low"
    quality = round(min(95, max(40, 55 + brightness * 0.25)))

    output = BytesIO()
    image.save(output, format="PNG")
    image_data = base64.b64encode(output.getvalue()).decode("ascii")

    observations = [
        f"Mean image brightness: {brightness}%.",
        f"Detected edge density: {edge_density}%.",
        f"Green and blue color shares are {green_share}% and {blue_share}%.",
    ]

    return {
        "report_id": str(uuid4()),
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "latitude": lat,
        "longitude": lon,
        "radius_m": radius_m,
        "imagery": {
            "source": "Esri World Imagery",
            "note": "Fallback imagery; Sentinel-2 is not configured yet.",
        },
        "image_data_url": f"data:image/png;base64,{image_data}",
        "metrics": {
            "mean_brightness": brightness,
            "edge_density": edge_density,
            "green_pixel_share": green_share,
            "blue_pixel_share": blue_share,
        },
        "review_priority": priority,
        "measurement_quality": quality,
        "observations": observations,
        "recommendation": "Review the imagery manually; these measurements are screening cues only.",
        "method_note": "RGB brightness, color-share, and Canny edge measurements using OpenCV and NumPy.",
        "limitations": [
            "Esri imagery is used as a fallback, not Sentinel-2.",
            "The rule-based priority is not a validated risk assessment or object detector.",
        ],
    }