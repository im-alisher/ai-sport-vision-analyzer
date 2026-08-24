from __future__ import annotations

import json
from pathlib import Path
from typing import Callable

import cv2

from app.config import VisionSettings
from app.core.errors import PipelineError
from app.detection.factory import build_detector
from app.models.schemas import AnalyzeRequest

ProgressReporter = Callable[[str, float], None]


class AnalysisPipeline:
    def __init__(self, settings: VisionSettings) -> None:
        self._settings = settings

    def run(self, request: AnalyzeRequest, report: ProgressReporter) -> Path:
        output_dir = Path(request.output_dir)
        output_dir.mkdir(parents=True, exist_ok=True)

        video = self._probe(request.video_path, report)
        detection_stats = self._run_detection_pass(request, video, report)

        result = {
            "version": "1.0",
            "sport": request.sport.value,
            "video": {
                "durationSeconds": round(video["frame_count"] / video["fps"], 3),
                "frameCount": video["frame_count"],
                "fps": round(video["fps"], 4),
                "resolution": {"width": video["width"], "height": video["height"]},
            },
            "detection": detection_stats,
            "warnings": [],
        }

        result_path = output_dir / "result.json"
        with open(result_path, "w", encoding="utf-8") as handle:
            json.dump(result, handle, indent=2)

        report("analytics", 100.0)
        return result_path

    def _probe(self, video_path: str, report: ProgressReporter) -> dict[str, float]:
        capture = cv2.VideoCapture(video_path)
        if not capture.isOpened():
            raise PipelineError(
                f"The video could not be opened. The file may be corrupt or use an "
                f"unsupported codec: {video_path}"
            )
        fps = float(capture.get(cv2.CAP_PROP_FPS))
        width = int(capture.get(cv2.CAP_PROP_FRAME_WIDTH))
        height = int(capture.get(cv2.CAP_PROP_FRAME_HEIGHT))
        frame_count = int(capture.get(cv2.CAP_PROP_FRAME_COUNT))
        capture.release()

        if width <= 0 or height <= 0:
            raise PipelineError("The video resolution could not be determined.")

        report("probe", 3.0)
        return {
            "fps": fps if fps and fps > 1e-3 else 30.0,
            "width": width,
            "height": height,
            "frame_count": frame_count if frame_count > 0 else 0,
        }

    def _run_detection_pass(
        self, request: AnalyzeRequest, video: dict[str, float], report: ProgressReporter
    ) -> dict[str, object]:
        detector = build_detector(self._settings, request.options.confidence_threshold)
        total = video["frame_count"]

        frames_processed = 0
        detections_found = 0

        capture = cv2.VideoCapture(request.video_path)
        try:
            while True:
                ok, frame = capture.read()
                if not ok:
                    break
                detections_found += len(detector.detect(frame))
                frames_processed += 1
                if frames_processed % 10 == 0:
                    denominator = total if total > 0 else frames_processed
                    progress = 5.0 + 50.0 * min(1.0, frames_processed / max(1, denominator))
                    report("detect", min(progress, 55.0))
        finally:
            capture.release()

        if frames_processed == 0:
            raise PipelineError("No frames could be decoded from the video.")

        return {
            "model": detector.name,
            "framesProcessed": frames_processed,
            "averageDetectionsPerFrame": round(detections_found / frames_processed, 3),
            "confidenceThreshold": request.options.confidence_threshold,
        }
