from __future__ import annotations

import math

from app.analytics.movement import TrackMotion, analyze_track
from app.tracking.models import TrackedInstance

ACTIVITY_MOVING_SPEED_FACTOR = 0.05
POSITION_OCCUPANCY_GRID = (32, 18)


def movement_metrics(motions: list[TrackMotion], frame_diagonal: float) -> dict[str, object]:
    all_speeds = [speed for motion in motions for speed in motion.speeds_pixels_per_second]
    total_weight = len(all_speeds)

    average_speed = (sum(all_speeds) / total_weight) if total_weight else 0.0
    peak = max(all_speeds) if all_speeds else 0.0
    moving_threshold = frame_diagonal * ACTIVITY_MOVING_SPEED_FACTOR
    moving_ratio = (
        sum(1 for speed in all_speeds if speed > moving_threshold) / total_weight
        if total_weight
        else 0.0
    )

    return {
        "distancePixels": round(sum(m.distance_pixels for m in motions), 1),
        "averageSpeedPixelsPerSecond": round(average_speed, 2),
        "peakSpeedPixelsPerSecond": round(peak, 2),
        "movingSamplesRatio": round(moving_ratio, 4),
        "directionChanges": sum(m.direction_changes for m in motions),
    }


def activity_metrics(
    motions: list[TrackMotion],
    duration_seconds: float,
    frame_diagonal: float,
) -> dict[str, object]:
    all_speeds = [speed for motion in motions for speed in motion.speeds_pixels_per_second]
    total_weight = len(all_speeds)

    average_speed = (sum(all_speeds) / total_weight) if total_weight else 0.0
    moving_threshold = frame_diagonal * ACTIVITY_MOVING_SPEED_FACTOR
    moving_ratio = (
        sum(1 for speed in all_speeds if speed > moving_threshold) / total_weight
        if total_weight
        else 0.0
    )

    turn_rate = 0.0
    if duration_seconds > 0:
        turn_rate = sum(m.direction_changes for m in motions) / duration_seconds

    normalized_speed = average_speed / max(frame_diagonal, 1.0)
    score = (
        55.0 * min(normalized_speed * 3.0, 1.0)
        + 30.0 * moving_ratio
        + 15.0 * min(turn_rate / 1.5, 1.0)
    )
    score = round(max(0.0, min(100.0, score)), 1)

    if score < 35:
        level = "low"
    elif score < 70:
        level = "medium"
    else:
        level = "high"

    return {
        "score": score,
        "level": level,
        "turnRatePerSecond": round(turn_rate, 3),
    }


def position_metrics(
    histories: dict[int, list[tuple[int, TrackedInstance]]],
    width: int,
    height: int,
) -> dict[str, object]:
    points = [
        instance.center
        for entries in histories.values()
        for _, instance in entries
    ]

    if not points:
        return {
            "centroidNormalized": {"x": 0.5, "y": 0.5},
            "coverageRatio": 0.0,
            "quadrants": {
                "topLeft": 0.25,
                "topRight": 0.25,
                "bottomLeft": 0.25,
                "bottomRight": 0.25,
            },
        }

    centroid_x = sum(p[0] for p in points) / len(points)
    centroid_y = sum(p[1] for p in points) / len(points)

    grid_columns, grid_rows = POSITION_OCCUPANCY_GRID
    occupied: set[tuple[int, int]] = set()
    quadrants = {"topLeft": 0, "topRight": 0, "bottomLeft": 0, "bottomRight": 0}

    for x, y in points:
        cell = (
            min(grid_columns - 1, int(x / width * grid_columns)),
            min(grid_rows - 1, int(y / height * grid_rows)),
        )
        occupied.add(cell)

        if x < width / 2 and y < height / 2:
            quadrants["topLeft"] += 1
        elif x >= width / 2 and y < height / 2:
            quadrants["topRight"] += 1
        elif x < width / 2:
            quadrants["bottomLeft"] += 1
        else:
            quadrants["bottomRight"] += 1

    total_points = len(points)
    distribution = {key: round(value / total_points, 4) for key, value in quadrants.items()}

    deviation = math.hypot(centroid_x / width - 0.5, centroid_y / height - 0.5)
    center_control = max(0.0, 1.0 - deviation / math.hypot(0.5, 0.5))

    return {
        "centroidNormalized": {
            "x": round(centroid_x / width, 4),
            "y": round(centroid_y / height, 4),
        },
        "coverageRatio": round(len(occupied) / (grid_columns * grid_rows), 4),
        "quadrants": distribution,
        "centerControlScore": round(center_control, 4),
    }


def boxing_metrics(primary_motion: TrackMotion | None) -> dict[str, object]:
    if primary_motion is None or primary_motion.entry_count < 2:
        return {
            "lateralMovementRatio": 0.5,
            "burstCount": 0,
        }

    return {
        "lateralMovementRatio": primary_motion.lateral_ratio,
        "burstCount": primary_motion.burst_count,
    }
