from __future__ import annotations

import json
from pathlib import Path
from typing import Callable

import cv2

from app.config import VisionSettings
from app.core.errors import PipelineError
from app.detection.factory import build_detector
from app.detection.models import Detection
from app.models.schemas import AnalyzeRequest
from app.pose.skeleton import SKELETON_DEFINITION, draw_skeleton
from app.render.annotator import draw_detection_box
from app.render.transcode import reencode_for_browsers

ProgressReporter = Callable[[str, float], None]


class AnalysisPipeline:
    def __init__(self, settings: VisionSettings) -> None:
        self._settings = settings

    def run(self, request: AnalyzeRequest, report: ProgressReporter) -> tuple[Path, dict[str, str]]:
        output_dir = Path(request.output_dir)
        output_dir.mkdir(parents=True, exist_ok=True)

        report("probe", 2.0)
        video = self._probe(request.video_path)
        report("probe", 5.0)

        frames_detections, detection_stats = self._run_detection_pass(request, video, report)
        artifacts: dict[str, str] = {}

        processed_path = output_dir / "processed.mp4"
        thumbnail_path = output_dir / "thumbnail.jpg"
        self._run_render_pass(
            request=request,
            video=video,
            frames_detections=frames_detections,
            out_path=processed_path,
            thumbnail_path=thumbnail_path,
            report=report,
        )
        artifacts["processedVideo"] = processed_path.name

        if reencode_for_browsers(processed_path, self._settings.ffmpeg_timeout_seconds):
            browser_compatible = True
        else:
            browser_compatible = False

        if thumbnail_path.is_file():
            artifacts["thumbnail"] = thumbnail_path.name

        warnings: list[str] = []
        if not browser_compatible:
            warnings.append(
                "FFmpeg was not available or failed, so the processed video uses the mp4v "
                "codec which many browsers cannot play inline. Download it or install FFmpeg "
                "and re-run for browser-friendly output."
            )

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
            "pose": {
                "keypointModel": detection_stats["model"],
                "skeletonDefinition": SKELETON_DEFINITION,
                "framesWithPoses": sum(
                    1
                    for detections in frames_detections
                    if any(d.keypoints is not None for d in detections)
                ),
            },
            "artifacts": {key: value for key, value in artifacts.items()},
            "browserCompatibleVideo": browser_compatible,
            "warnings": warnings,
        }

        result_path = output_dir / "result.json"
        with open(result_path, "w", encoding="utf-8") as handle:
            json.dump(result, handle, indent=2)

        report("analytics", 100.0)
        return result_path, artifacts

    def _probe(self, video_path: str) -> dict[str, float]:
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

        return {
            "fps": fps if fps and fps > 1e-3 else 30.0,
            "width": width,
            "height": height,
            "frame_count": frame_count if frame_count > 0 else 0,
        }

    def _run_detection_pass(
        self, request: AnalyzeRequest, video: dict[str, float], report: ProgressReporter
    ) -> tuple[list[list[Detection]], dict[str, object]]:
        detector = build_detector(self._settings, request.options.confidence_threshold)
        total = video["frame_count"]

        frames_detections: list[list[Detection]] = []
        detections_found = 0

        capture = cv2.VideoCapture(request.video_path)
        try:
            while True:
                ok, frame = capture.read()
                if not ok:
                    break
                detections = detector.detect(frame)
                frames_detections.append(detections)
                detections_found += len(detections)
                frames_processed = len(frames_detections)
                if frames_processed % 10 == 0:
                    denominator = total if total > 0 else frames_processed
                    progress = 5.0 + 50.0 * min(1.0, frames_processed / max(1, denominator))
                    report("detect", min(progress, 55.0))
        finally:
            capture.release()

        if not frames_detections:
            raise PipelineError("No frames could be decoded from the video.")

        stats = {
            "model": detector.name,
            "framesProcessed": len(frames_detections),
            "averageDetectionsPerFrame": round(detections_found / len(frames_detections), 3),
            "confidenceThreshold": request.options.confidence_threshold,
        }
        return frames_detections, stats

    def _run_render_pass(
        self,
        request: AnalyzeRequest,
        video: dict[str, float],
        frames_detections: list[list[Detection]],
        out_path: Path,
        thumbnail_path: Path,
        report: ProgressReporter,
    ) -> None:
        fourcc = cv2.VideoWriter_fourcc(*"mp4v")
        writer = cv2.VideoWriter(str(out_path), fourcc, video["fps"], (video["width"], video["height"]))
        if not writer.isOpened():
            raise PipelineError("Could not open the video writer for the processed output.")

        total = video["frame_count"] or len(frames_detections)
        frame_index = 0

        capture = cv2.VideoCapture(request.video_path)
        try:
            while True:
                ok, frame = capture.read()
                if not ok:
                    break
                detections = frames_detections[frame_index] if frame_index < len(frames_detections) else []
                self._annotate_frame(frame, detections)
                if frame_index == 0:
                    cv2.imwrite(str(thumbnail_path), frame, [int(cv2.IMWRITE_JPEG_QUALITY), 90])
                writer.write(frame)
                frame_index += 1
                if frame_index % 10 == 0:
                    progress = 55.0 + 40.0 * min(1.0, frame_index / max(1, total))
                    report("render", min(progress, 95.0))
        finally:
            writer.release()
            capture.release()

        if frame_index == 0:
            raise PipelineError("The rendering pass could not decode any frames.")

    def _annotate_frame(self, frame, detections: list[Detection]) -> None:
        for detection in detections:
            draw_detection_box(frame, detection.bbox)
            if detection.keypoints is not None:
                draw_skeleton(frame, detection.keypoints)
