TRACK_PALETTE_BGR: list[tuple[int, int, int]] = [
    (238, 211, 34),
    (182, 114, 244),
    (128, 222, 74),
    (36, 191, 251),
    (250, 139, 167),
    (60, 146, 251),
]


def track_color_bgr(track_id: int) -> tuple[int, int, int]:
    return TRACK_PALETTE_BGR[track_id % len(TRACK_PALETTE_BGR)]
