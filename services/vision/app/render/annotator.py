from __future__ import annotations

import cv2

BOX_COLOR_BGR = (248, 140, 129)
LABEL_TEXT_COLOR_BGR = (255, 255, 255)


def clamp_point(x: float, y: float, width: int, height: int) -> tuple[int, int]:
    return min(max(int(x), 0), width - 1), min(max(int(y), 0), height - 1)


def draw_detection_box(frame, bbox, color_bgr=BOX_COLOR_BGR, label: str | None = None) -> None:
    height, width = frame.shape[:2]
    x1, y1 = clamp_point(bbox[0], bbox[1], width, height)
    x2, y2 = clamp_point(bbox[2], bbox[3], width, height)
    if x2 - x1 < 2 or y2 - y1 < 2:
        return

    cv2.rectangle(frame, (x1, y1), (x2, y2), color_bgr, 2, cv2.LINE_AA)

    if label:
        font_scale = 0.45
        thickness = 1
        (text_width, text_height), baseline = cv2.getTextSize(
            label, cv2.FONT_HERSHEY_SIMPLEX, font_scale, thickness
        )
        top = y1 - text_height - baseline - 6
        if top < 0:
            top = y1
            y_text = y1 + text_height + baseline + 2
        else:
            y_text = y1 - baseline - 3
        cv2.rectangle(frame, (x1, max(0, top)), (x1 + text_width + 8, max(0, top) + text_height + baseline + 6), color_bgr, -1)
        cv2.putText(
            frame,
            label,
            (x1 + 4, y_text),
            cv2.FONT_HERSHEY_SIMPLEX,
            font_scale,
            LABEL_TEXT_COLOR_BGR,
            thickness,
            cv2.LINE_AA,
        )
