import os
from dataclasses import dataclass


def _env_str(name: str, default: str) -> str:
    value = os.getenv(name)
    return value if value else default


def _env_int(name: str, default: int) -> int:
    try:
        return int(os.getenv(name, "").strip() or default)
    except ValueError:
        return default


def _env_float(name: str, default: float) -> float:
    try:
        return float(os.getenv(name, "").strip() or default)
    except ValueError:
        return default


@dataclass(frozen=True)
class VisionSettings:
    host: str
    port: int
    yolo_model: str
    yolo_device: str
    detection_confidence: float
    max_samples_per_track: int
    ffmpeg_timeout_seconds: int


def get_settings() -> VisionSettings:
    return VisionSettings(
        host=_env_str("VISION_HOST", "127.0.0.1"),
        port=_env_int("VISION_PORT", 8000),
        yolo_model=_env_str("YOLO_MODEL", "yolov8n-pose.pt"),
        yolo_device=_env_str("YOLO_DEVICE", "auto"),
        detection_confidence=_env_float("DETECTION_CONFIDENCE", 0.35),
        max_samples_per_track=_env_int("MAX_SAMPLES_PER_TRACK", 900),
        ffmpeg_timeout_seconds=_env_int("FFMPEG_TIMEOUT_SECONDS", 300),
    )
