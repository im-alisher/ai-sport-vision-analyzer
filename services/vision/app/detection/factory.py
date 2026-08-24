from __future__ import annotations

from app.config import VisionSettings
from app.detection.yolo_pose import YoloPoseDetector


def build_detector(settings: VisionSettings, confidence_override: float) -> YoloPoseDetector:
    threshold = confidence_override if confidence_override > 0 else settings.detection_confidence
    return YoloPoseDetector(
        weights=settings.yolo_model,
        confidence_threshold=threshold,
        device=settings.yolo_device,
    )
