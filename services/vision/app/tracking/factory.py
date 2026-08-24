from __future__ import annotations

from app.config import VisionSettings
from app.tracking.byte_track import ByteTrackWrapper, supervision_available
from app.tracking.iou_fallback import SimpleIoUTracker


def build_tracker(settings: VisionSettings, fps: float):
    if supervision_available():
        return ByteTrackWrapper(fps)
    return SimpleIoUTracker()
