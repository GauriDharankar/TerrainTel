from __future__ import annotations

from dataclasses import dataclass
from io import BytesIO

import numpy as np
from fastapi import HTTPException
from PIL import Image, UnidentifiedImageError

try:
    import cv2
except ImportError:  # Keep the prototype usable with the NumPy fallback before optional image extras are installed.
    cv2 = None

from app.models.schemas import TerrainMetrics


@dataclass
class ImageAnalysis:
    metrics: TerrainMetrics
    mime_type: str


def analyze_image(image_bytes: bytes) -> ImageAnalysis:
    try:
        with Image.open(BytesIO(image_bytes)) as source:
            image_format = source.format.lower() if source.format else "png"
            image = source.convert("RGBA").resize((256, 256))
    except (UnidentifiedImageError, OSError) as error:
        raise HTTPException(status_code=502, detail="The selected image could not be decoded for analysis.") from error

    rgba = np.asarray(image, dtype=np.float32)
    rgb = rgba[:, :, :3]
    valid = rgba[:, :, 3] > 0
    valid_share = float(np.mean(valid) * 100)
    if np.count_nonzero(valid) < 256:
        raise HTTPException(status_code=422, detail="No usable image pixels cover this location. Try another point or date.")

    red, green, blue = rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2]
    gray = 0.299 * red + 0.587 * green + 0.114 * blue
    pixels = gray[valid]
    gray_u8 = np.clip(gray, 0, 255).astype(np.uint8)
    if cv2 is not None:
        edge_map = cv2.Canny(gray_u8, 60, 140) > 0
        gradient_x = cv2.Sobel(gray_u8, cv2.CV_32F, 1, 0, ksize=3)
        gradient_y = cv2.Sobel(gray_u8, cv2.CV_32F, 0, 1, ksize=3)
    else:
        gradient_y, gradient_x = np.gradient(gray)
        edge_map = np.hypot(gradient_x, gradient_y) > 32
    magnitude = np.hypot(gradient_x, gradient_y)
    valid_edges = valid & np.roll(valid, 1, axis=0) & np.roll(valid, 1, axis=1)
    valid_edges[0, :] = False
    valid_edges[:, 0] = False
    edge_pixels = valid_edges & edge_map
    edge_density = float(np.count_nonzero(edge_pixels) / max(1, np.count_nonzero(valid_edges)) * 100)

    if np.any(edge_pixels):
        angles = np.mod(np.arctan2(gradient_y[edge_pixels], gradient_x[edge_pixels]), np.pi)
        bins = np.histogram(angles, bins=12, range=(0, np.pi))[0].astype(np.float64)
        distribution = bins / max(1, bins.sum())
        nonzero = distribution[distribution > 0]
        entropy = -np.sum(nonzero * np.log(nonzero)) / np.log(12)
        directional_edge_share = float((1 - entropy) * 100)
    else:
        directional_edge_share = 0.0

    green_share = float(np.mean((green[valid] > red[valid] * 1.08) & (green[valid] > blue[valid] * 1.03) & (green[valid] > 35)) * 100)
    blue_share = float(np.mean((blue[valid] > red[valid] * 1.1) & (blue[valid] > green[valid] * 1.05) & (blue[valid] > 35)) * 100)
    metrics = TerrainMetrics(
        mean_brightness=round(float(np.mean(pixels) / 255 * 100), 1),
        edge_density=round(edge_density, 1),
        green_pixel_share=round(green_share, 1),
        blue_pixel_share=round(blue_share, 1),
        contrast=round(float(np.std(pixels) / 255 * 100), 1),
        directional_edge_share=round(directional_edge_share, 1),
        valid_pixel_share=round(valid_share, 1),
    )
    return ImageAnalysis(metrics=metrics, mime_type=f"image/{image_format}")
