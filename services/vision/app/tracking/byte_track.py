from __future__ import annotations

import importlib.util

import numpy as np

from app.detection.models import Detection
from app.tracking.models import TrackedInstance


def supervision_available() -> bool:
    return importlib.util.find_spec("supervision") is not None


def _make_byte_tracker(fps: float):
    import supervision as sv

    frame_rate = max(1, int(fps))
    try:
        return sv.ByteTrack(
            track_activation_threshold=0.25,
            lost_track_buffer=30,
            minimum_matching_threshold=0.8,
            minimum_consecutive_frames=1,
            frame_rate=frame_rate,
        )
    except TypeError:
        pass
    try:
        return sv.ByteTrack(
            track_thresh=0.25,
            track_buffer=30,
            match_thresh=0.8,
            frame_rate=frame_rate,
        )
    except TypeError:
        return sv.ByteTrack()


class ByteTrackWrapper:
    algorithm = "bytetrack"

    def __init__(self, fps: float) -> None:
        self._tracker = _make_byte_tracker(fps)

    def reset(self) -> None:
        return None

    def update(self, detections: list[Detection], frame_index: int) -> list[TrackedInstance]:
        import supervision as sv

        if not detections:
            empty = sv.Detections.empty()
            self._apply_update(empty)
            return []

        boxes = np.array([d.bbox for d in detections], dtype=float)
        confidences = np.array([d.confidence for d in detections], dtype=float)
        sv_detections = sv.Detections(
            xyxy=boxes,
            confidence=confidences,
            class_id=np.zeros(len(boxes), dtype=int),
        )

        tracker_ids = self._apply_update(sv_detections)

        results: list[TrackedInstance] = []
        count = min(len(tracker_ids), len(detections))
        for i in range(count):
            track_id = int(tracker_ids[i])
            if track_id < 0:
                continue
            results.append(_to_instance(track_id, detections[i]))
        del frame_index
        return results

    def _apply_update(self, sv_detections):
        result = self._tracker.update_with_detections(sv_detections)
        if isinstance(result, tuple):
            detections_out = result[0]
            if len(result) > 1 and result[1] is not None:
                return np.asarray(result[1])
            return getattr(detections_out, "tracker_id", [])
        return getattr(result, "tracker_id", [])


def _to_instance(track_id: int, detection: Detection) -> TrackedInstance:
    x1, y1, x2, y2 = detection.bbox
    return TrackedInstance(
        track_id=track_id,
        bbox=detection.bbox,
        confidence=detection.confidence,
        center=((x1 + x2) / 2.0, (y1 + y2) / 2.0),
        keypoints=detection.keypoints,
    )
