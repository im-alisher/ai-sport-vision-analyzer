from __future__ import annotations

import math

from app.tracking.models import TrackedInstance


def build_histories(
    frames_instances: list[list[TrackedInstance]],
) -> dict[int, list[tuple[int, TrackedInstance]]]:
    histories: dict[int, list[tuple[int, TrackedInstance]]] = {}
    for frame_index, instances in enumerate(frames_instances):
        for instance in instances:
            histories.setdefault(instance.track_id, []).append((frame_index, instance))
    return dict(sorted(histories.items()))


def serialize_keypoints(keypoints) -> list[dict[str, float]]:
    return [
        {
            "x": round(float(kp[0]), 1),
            "y": round(float(kp[1]), 1),
            "confidence": round(float(kp[2]), 3),
        }
        for kp in keypoints
    ]


def thin_entries(
    entries: list[tuple[int, TrackedInstance]], max_samples: int
) -> list[tuple[int, TrackedInstance]]:
    if max_samples <= 0 or len(entries) <= max_samples:
        return entries
    step = math.ceil(len(entries) / max_samples)
    picked = entries[::step]
    if picked[-1][0] != entries[-1][0]:
        picked.append(entries[-1])
    return picked


def build_tracking_section(
    histories: dict[int, list[tuple[int, TrackedInstance]]],
    fps: float,
    algorithm: str,
    max_samples: int,
) -> dict[str, object]:
    tracks: list[dict[str, object]] = []

    for track_id, entries in histories.items():
        first_frame = entries[0][0]
        last_frame = entries[-1][0]
        samples = [
            {
                "frame": frame_index,
                "timestamp": round(frame_index / fps, 3),
                "position": {
                    "x": round(instance.center[0], 1),
                    "y": round(instance.center[1], 1),
                },
                **(
                    {"keypoints": serialize_keypoints(instance.keypoints)}
                    if instance.keypoints is not None
                    else {}
                ),
            }
            for frame_index, instance in thin_entries(entries, max_samples)
        ]
        tracks.append(
            {
                "trackId": track_id,
                "label": "player",
                "firstFrame": first_frame,
                "lastFrame": last_frame,
                "sampleCount": len(entries),
                "samples": samples,
            }
        )

    return {"algorithm": algorithm, "totalTracks": len(tracks), "tracks": tracks}
