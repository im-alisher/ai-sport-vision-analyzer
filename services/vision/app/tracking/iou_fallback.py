from __future__ import annotations

from app.detection.models import Detection
from app.tracking.geometry import iou
from app.tracking.models import TrackedInstance

_TRACK_MATCH_THRESHOLD = 0.30
_MAX_LOST_FRAMES = 30


class SimpleIoUTracker:
    """Dependency-free overlap tracker used when supervision is unavailable."""

    algorithm = "iou-fallback"

    def __init__(
        self,
        match_threshold: float = _TRACK_MATCH_THRESHOLD,
        max_lost_frames: int = _MAX_LOST_FRAMES,
    ) -> None:
        self._match_threshold = match_threshold
        self._max_lost_frames = max_lost_frames
        self._boxes: dict[int, tuple[float, float, float, float]] = {}
        self._lost: dict[int, int] = {}
        self._next_id = 1

    def reset(self) -> None:
        self._boxes.clear()
        self._lost.clear()
        self._next_id = 1

    def update(self, detections: list[Detection], frame_index: int) -> list[TrackedInstance]:
        candidates: list[tuple[float, int, int]] = []
        for det_index, detection in enumerate(detections):
            for track_id, box in self._boxes.items():
                score = iou(box, detection.bbox)
                if score >= self._match_threshold:
                    candidates.append((score, track_id, det_index))

        candidates.sort(reverse=True)

        matched_tracks: set[int] = set()
        matched_detections: set[int] = set()
        assignments: list[tuple[int, int]] = []
        for score, track_id, det_index in candidates:
            if track_id in matched_tracks or det_index in matched_detections:
                continue
            matched_tracks.add(track_id)
            matched_detections.add(det_index)
            assignments.append((track_id, det_index))

        results: list[TrackedInstance] = []

        for track_id, det_index in assignments:
            detection = detections[det_index]
            self._boxes[track_id] = detection.bbox
            self._lost[track_id] = 0
            results.append(_to_instance(track_id, detection))

        for det_index, detection in enumerate(detections):
            if det_index in matched_detections:
                continue
            track_id = self._next_id
            self._next_id += 1
            self._boxes[track_id] = detection.bbox
            self._lost[track_id] = 0
            results.append(_to_instance(track_id, detection))

        for track_id in list(self._boxes.keys()):
            if track_id in matched_tracks:
                continue
            self._lost[track_id] = self._lost.get(track_id, 0) + 1
            if self._lost[track_id] > self._max_lost_frames:
                del self._boxes[track_id]
                del self._lost[track_id]

        del frame_index
        return results


def _to_instance(track_id: int, detection: Detection) -> TrackedInstance:
    x1, y1, x2, y2 = detection.bbox
    return TrackedInstance(
        track_id=track_id,
        bbox=detection.bbox,
        confidence=detection.confidence,
        center=((x1 + x2) / 2.0, (y1 + y2) / 2.0),
        keypoints=detection.keypoints,
    )
