from __future__ import annotations

from dataclasses import dataclass
from typing import Any


@dataclass(frozen=True)
class TrackedInstance:
    track_id: int
    bbox: tuple[float, float, float, float]
    confidence: float
    center: tuple[float, float]
    keypoints: Any | None = None


class TrackerProtocol:
    algorithm: str

    def update(self, detections: list, frame_index: int) -> list[TrackedInstance]:
        raise NotImplementedError

    def reset(self) -> None:
        raise NotImplementedError
