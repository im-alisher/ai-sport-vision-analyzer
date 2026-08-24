from __future__ import annotations

import math
from dataclasses import dataclass

from app.tracking.models import TrackedInstance

DIRECTION_CHANGE_THRESHOLD_RAD = math.radians(45)


@dataclass
class TrackMotion:
    track_id: int
    distance_pixels: float
    speeds_pixels_per_second: list[float]
    direction_changes: int
    lateral_ratio: float
    burst_count: int
    entry_count: int


def analyze_track(
    track_id: int,
    entries: list[tuple[int, TrackedInstance]],
    fps: float,
    burst_sigma_factor: float = 1.5,
) -> TrackMotion:
    distance = 0.0
    speeds: list[float] = []
    direction_changes = 0

    sum_dx = 0.0
    sum_dy = 0.0
    previous_position: tuple[float, float] | None = None
    previous_frame: int | None = None
    previous_vector: tuple[float, float] | None = None

    for frame_index, instance in entries:
        position = instance.center
        if previous_position is not None and previous_frame is not None:
            dx = position[0] - previous_position[0]
            dy = position[1] - previous_position[1]
            step = math.hypot(dx, dy)

            if step > 0.5:
                dt = max(1e-6, (frame_index - previous_frame) / max(fps, 1e-3))
                distance += step
                speeds.append(step / dt)
                sum_dx += dx
                sum_dy += dy

                if previous_vector is not None:
                    prev_len = math.hypot(previous_vector[0], previous_vector[1])
                    current_len = math.hypot(dx, dy)
                    if prev_len > 1e-3 and current_len > 1e-3:
                        cosine = (
                            previous_vector[0] * dx + previous_vector[1] * dy
                        ) / (prev_len * current_len)
                        cosine = max(-1.0, min(1.0, cosine))
                        if math.acos(cosine) > DIRECTION_CHANGE_THRESHOLD_RAD:
                            direction_changes += 1
                previous_vector = (dx, dy)

        previous_position = position
        previous_frame = frame_index

    lateral_denominator = abs(sum_dx) + abs(sum_dy)
    lateral_ratio = abs(sum_dx) / lateral_denominator if lateral_denominator > 1e-6 else 0.5

    return TrackMotion(
        track_id=track_id,
        distance_pixels=round(distance, 1),
        speeds_pixels_per_second=speeds,
        direction_changes=direction_changes,
        lateral_ratio=round(lateral_ratio, 4),
        burst_count=count_bursts(speeds, burst_sigma_factor),
        entry_count=len(entries),
    )


def count_bursts(speeds: list[float], sigma_factor: float) -> int:
    if len(speeds) < 4:
        return 0
    mean = sum(speeds) / len(speeds)
    variance = sum((speed - mean) ** 2 for speed in speeds) / len(speeds)
    std = math.sqrt(variance)
    threshold = mean + sigma_factor * std
    if threshold <= 0:
        return 0

    bursts = 0
    in_burst = False
    for speed in speeds:
        if speed > threshold:
            if not in_burst:
                bursts += 1
                in_burst = True
        else:
            in_burst = False
    return bursts
