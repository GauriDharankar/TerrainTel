from __future__ import annotations

from dataclasses import dataclass

from app.models.schemas import TerrainMetrics


@dataclass
class IntelligenceSummary:
    surface_features: list[str]
    observations: list[str]
    review_priority: str
    measurement_quality: int
    recommendation: str
    method_note: str
    limitations: list[str]


def generate_intelligence(metrics: TerrainMetrics) -> IntelligenceSummary:
    """Generate a traceable, rule-based visual review note from image metrics."""
    features: list[str] = []
    observations: list[str] = []
    cues = 0

    if metrics.green_pixel_share >= 22:
        features.append("green color response")
        observations.append("A relatively high share of pixels is green-dominant; this is a color proxy, not a vegetation measurement.")
    if metrics.blue_pixel_share >= 18:
        features.append("blue-dominant surface patches")
        observations.append("Some pixels are blue-dominant; water, shadow, haze, roofs, and image artifacts can look similar in RGB imagery.")
    if metrics.edge_density >= 12:
        features.append("dense visual edges")
        observations.append("The image has many strong intensity transitions, which can reflect terrain texture, built surfaces, vegetation, or image artifacts.")
        cues += 1
    if metrics.directional_edge_share >= 35 and metrics.edge_density >= 8:
        features.append("directionally aligned edges")
        observations.append("Edges share preferred directions; this is a pattern cue only and does not identify roads, structures, or objects.")
        cues += 1
    if metrics.contrast >= 19:
        features.append("high image contrast")
        observations.append("The image has a broad brightness range; illumination, shadows, and surface differences may contribute.")
        cues += 1
    if metrics.mean_brightness >= 70:
        features.append("bright scene")

    if not observations:
        observations.append("The simple pixel scan found few strong visual cues at this scale.")

    priority = "High" if cues >= 3 else "Moderate" if cues >= 1 else "Low"
    # This describes image-signal quality, not confidence in an interpretation.
    quality = round(min(96, max(40, 42 + metrics.valid_pixel_share * 0.25 + metrics.contrast * 0.6)))
    return IntelligenceSummary(
        surface_features=features,
        observations=observations,
        review_priority=priority,
        measurement_quality=quality,
        recommendation="Review the image manually. Compare another date or source and add local context before making decisions.",
        method_note="Rule-based screening of RGB brightness, color ratios, and edge patterns. No trained model or validated hazard model is used.",
        limitations=[
            "Green and blue pixel shares are uncalibrated RGB color proxies, not spectral indices or land-cover classifications.",
            "Edge alignment can come from natural terrain, built surfaces, crops, shadows, or processing artifacts.",
            "Review priority is a triage label, not a probability, threat score, or risk assessment.",
            "No object detection, SAR analysis, terrain elevation model, or multi-date comparison is implemented.",
        ],
    )
