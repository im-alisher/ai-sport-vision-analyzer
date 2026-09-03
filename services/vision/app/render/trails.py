from __future__ import annotations

import cv2

from app.render.palette import track_color_bgr


class TrailRenderer:
    """Draws fading colorful trajectory lines for each tracked player."""

    def __init__(self, max_points: int = 45) -> None:
        self.max_points = max(10, int(max_points))

    def draw(
        self,
        frame,
        histories: dict[int, list[tuple[int, object]]],
        current_frame: int,
        active_track_ids: set[int],
    ) -> None:
        height, width = frame.shape[:2]
        max_jump = (width * width + height * height) ** 0.5 * 0.12

        for track_id, entries in histories.items():
            if track_id not in active_track_ids:
                continue
            points = [
                entry[1].center
                for entry in entries
                if entry[0] <= current_frame
            ]
            if len(points) > self.max_points:
                points = points[-self.max_points :]
            if len(points) < 2:
                continue

            # Start a fresh trail after an implausible single-frame jump. This
            # prevents an occasional identity switch from drawing across the video.
            start = 0
            for i in range(1, len(points)):
                dx = points[i][0] - points[i - 1][0]
                dy = points[i][1] - points[i - 1][1]
                if (dx * dx + dy * dy) ** 0.5 > max_jump:
                    start = i
            points = points[start:]
            if len(points) < 2:
                continue

            color = track_color_bgr(track_id)
            count = len(points)

            for i in range(1, count):
                t = i / (count - 1)
                faded = tuple(int(channel * (0.2 + 0.8 * t)) for channel in color)
                thickness = 1 + int(round(2 * t))
                p1 = self._clamp(points[i - 1], width, height)
                p2 = self._clamp(points[i], width, height)
                cv2.line(frame, p1, p2, faded, thickness, cv2.LINE_AA)

            head = self._clamp(points[-1], width, height)
            cv2.circle(frame, head, 5, color, -1, cv2.LINE_AA)
            cv2.circle(frame, head, 5, (255, 255, 255), 1, cv2.LINE_AA)

    @staticmethod
    def _clamp(point: tuple[float, float], width: int, height: int) -> tuple[int, int]:
        return min(max(int(point[0]), 0), width - 1), min(max(int(point[1]), 0), height - 1)
