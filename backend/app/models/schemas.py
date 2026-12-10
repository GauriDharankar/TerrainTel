from typing import Literal

from pydantic import BaseModel, Field


class Coordinate(BaseModel):
    latitude: float = Field(ge=-85, le=85)
    longitude: float = Field(ge=-180, le=180)


class LocationResult(Coordinate):
    label: str


class ImageryMetadata(BaseModel):
    source: str
    captured_window: str
    cloud_filter_max_percent: int | None = None
    fallback_note: str | None = None


class TerrainMetrics(BaseModel):
    mean_brightness: float
    edge_density: float
    green_pixel_share: float
    blue_pixel_share: float
    contrast: float
    directional_edge_share: float
    valid_pixel_share: float


class IntelligenceReport(BaseModel):
    report_id: str
    generated_at: str
    latitude: float
    longitude: float
    location: str
    radius_m: int
    imagery: ImageryMetadata
    image_data_url: str
    metrics: TerrainMetrics
    surface_features: list[str]
    observations: list[str]
    review_priority: Literal["Low", "Moderate", "High"]
    measurement_quality: int = Field(ge=0, le=100)
    recommendation: str
    method_note: str
    limitations: list[str]


class HealthResponse(BaseModel):
    status: Literal["ok"]
    service: str
    version: str
