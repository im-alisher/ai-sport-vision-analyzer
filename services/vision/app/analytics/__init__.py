from __future__ import annotations

import math

from app.analytics.aggregate import (
    activity_metrics,
    boxing_metrics,
    movement_metrics,
    position_metrics,
)
from app.analytics.movement import TrackMotion, analyze_track
from app.tracking.models import TrackedInstance


def compute_analytics(
    histories: dict[int, list[tuple[int, TrackedInstance]]],
    fps: float,
    width: int,
    height: int,
    sport: str,
) -> dict[str, object]:
    frame_diagonal = math.hypot(width, height)
    duration_seconds = 0.0
    if histories and fps > 0:
        last_frame = max(entries[-1][0] for entries in histories.values())
        duration_seconds = last_frame / fps

    motions: list[TrackMotion] = [
        analyze_track(track_id, entries, fps) for track_id, entries in histories.items()
    ]
    primary_motion = max(motions, key=lambda m: m.entry_count) if motions else None

    movement = movement_metrics(motions, frame_diagonal)
    activity = activity_metrics(motions, duration_seconds, frame_diagonal)
    position = position_metrics(histories, width, height)

    sport_specific: dict[str, object] = {}
    if sport == "boxing":
        sport_specific["boxing"] = {
            **boxing_metrics(primary_motion),
            "centerControlScore": position.get("centerControlScore", 0.0),
        }

    return {
        "movement": movement,
        "activity": activity,
        "position": {
            "centroidNormalized": position["centroidNormalized"],
            "coverageRatio": position["coverageRatio"],
            "quadrants": position["quadrants"],
        },
        "sportSpecific": sport_specific,
    }
