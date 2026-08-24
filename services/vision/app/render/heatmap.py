from __future__ import annotations

from pathlib import Path

import cv2
import numpy as np


class HeatmapAggregator:
    """Accumulates player positions on a grid and renders a colored heatmap."""

    def __init__(
        self,
        width: int,
        height: int,
        grid_width: int = 64,
        grid_height: int = 36,
    ) -> None:
        self._width = max(1, width)
        self._height = max(1, height)
        self.grid_width = max(4, grid_width)
        self.grid_height = max(4, grid_height)
        self._cells = np.zeros((self.grid_height, self.grid_width), dtype=np.float32)

    def add_point(self, x: float, y: float) -> None:
        cell_x = int(x / self._width * self.grid_width)
        cell_y = int(y / self._height * self.grid_height)
        if 0 <= cell_x < self.grid_width and 0 <= cell_y < self.grid_height:
            self._cells[cell_y, cell_x] += 1.0

    def add_points(self, points: list[tuple[float, float]]) -> None:
        for x, y in points:
            self.add_point(x, y)

    @property
    def peak_intensity(self) -> float:
        return float(self._cells.max())

    def render_overlay(self, background_frame) -> "np.ndarray":
        blurred = cv2.GaussianBlur(self._cells, (0, 0), sigmaX=1.25)
        blurred = cv2.resize(
            blurred,
            (self._width, self._height),
            interpolation=cv2.INTER_LINEAR,
        )

        peak = float(blurred.max())
        if peak > 0:
            normalized = (blurred / peak * 255.0).astype(np.uint8)
        else:
            normalized = np.zeros((self._height, self._width), dtype=np.uint8)

        colored = cv2.applyColorMap(normalized, cv2.COLORMAP_JET)
        dimmed_background = (background_frame.astype(np.float32) * 0.45).astype(np.uint8)
        return cv2.addWeighted(dimmed_background, 1.0, colored, 0.55, 0)

    def save_image(self, path: Path, background_frame) -> bool:
        overlay = self.render_overlay(background_frame)
        return bool(cv2.imwrite(str(path), overlay))
