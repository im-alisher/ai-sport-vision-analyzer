from __future__ import annotations

import cv2

SKELETON_DEFINITION = "coco17"

KEYPOINT_NAMES = [
    "nose",
    "left_eye",
    "right_eye",
    "left_ear",
    "right_ear",
    "left_shoulder",
    "right_shoulder",
    "left_elbow",
    "right_elbow",
    "left_wrist",
    "right_wrist",
    "left_hip",
    "right_hip",
    "left_knee",
    "right_knee",
    "left_ankle",
    "right_ankle",
]

COCO17_EDGES = [
    (0, 1),
    (0, 2),
    (1, 3),
    (2, 4),
    (5, 6),
    (5, 7),
    (7, 9),
    (6, 8),
    (8, 10),
    (5, 11),
    (6, 12),
    (11, 12),
    (11, 13),
    (13, 15),
    (12, 14),
    (14, 16),
]

KEYPOINT_CONFIDENCE_THRESHOLD = 0.30

LIMB_COLOR_BGR = (200, 180, 60)
JOINT_COLOR_BGR = (255, 255, 60)


def draw_skeleton(
    frame,
    keypoints,
    conf_threshold: float = KEYPOINT_CONFIDENCE_THRESHOLD,
    limb_thickness: int = 2,
    joint_radius: int = 3,
) -> None:
    if keypoints is None:
        return

    height, width = frame.shape[:2]
    points: list[tuple[int, int] | None] = []

    for i in range(len(keypoints)):
        x, y, confidence = keypoints[i][0], keypoints[i][1], keypoints[i][2]
        if confidence < conf_threshold:
            points.append(None)
            continue
        xi = min(max(int(x), 0), width - 1)
        yi = min(max(int(y), 0), height - 1)
        points.append((xi, yi))

    for a, b in COCO17_EDGES:
        pa, pb = points[a], points[b]
        if pa is not None and pb is not None:
            cv2.line(frame, pa, pb, LIMB_COLOR_BGR, limb_thickness, cv2.LINE_AA)

    for point in points:
        if point is not None:
            cv2.circle(frame, point, joint_radius, JOINT_COLOR_BGR, -1, cv2.LINE_AA)
