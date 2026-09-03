from __future__ import annotations

import json
import logging
from pathlib import Path
from typing import Callable

import cv2
import numpy as np

from app.analytics import compute_analytics
from app.config import VisionSettings
from app.core.errors import PipelineError
from app.detection.factory import build_detector
from app.detection.models import Detection
from app.models.schemas import AnalyzeRequest
from app.pipeline.serialization import build_histories, build_tracking_section
from app.pose.skeleton import SKELETON_DEFINITION, draw_skeleton
from app.render.annotator import draw_detection_box
from app.render.heatmap import HeatmapAggregator
from app.render.palette import track_color_bgr
from app.render.trails import TrailRenderer
from app.render.transcode import reencode_for_browsers, resolve_ffmpeg
from app.tracking.factory import build_tracker
from app.tracking.models import TrackedInstance

ProgressReporter = Callable[[str, float], None]

logger = logging.getLogger(__name__)


class AnalysisPipeline:
    def __init__(self, settings: VisionSettings) -> None:
        self._settings = settings

    def run(self, request: AnalyzeRequest, report: ProgressReporter) -> tuple[Path, dict[str, str]]:
        output_dir = Path(request.output_dir)
        output_dir.mkdir(parents=True, exist_ok=True)

        report("probe", 2.0)
        video = self._probe(request.video_path)
        report("probe", 5.0)

        frames_instances, detection_stats, algorithm = self._run_detection_pass(request, video, report)
        histories = build_histories(frames_instances)
        tracking_section = build_tracking_section(
            histories,
            fps=video["fps"],
            algorithm=algorithm,
            max_samples=self._settings.max_samples_per_track,
        )

        processed_path = output_dir / "processed.mp4"
        thumbnail_path = output_dir / "thumbnail.jpg"
        heatmap_path = output_dir / "heatmap.png"
        trail_renderer = (
            TrailRenderer(request.options.trail_length)
            if request.options.trails_enabled
            else None
        )
        heatmap_aggregator = (
            HeatmapAggregator(video["width"], video["height"])
            if request.options.heatmap_enabled
            else None
        )
        first_frame = self._run_render_pass(
            video=video,
            video_path=request.video_path,
            frames_instances=frames_instances,
            histories=histories,
            trail_renderer=trail_renderer,
            heatmap_aggregator=heatmap_aggregator,
            skeleton_enabled=request.options.skeleton_enabled,
            out_path=processed_path,
            thumbnail_path=thumbnail_path,
            report=report,
        )
        artifacts: dict[str, str] = {"processedVideo": processed_path.name}
        if thumbnail_path.is_file():
            artifacts["thumbnail"] = thumbnail_path.name

        heatmap_section: dict[str, object] = {"enabled": False}
        if heatmap_aggregator is not None:
            if first_frame is not None and heatmap_aggregator.save_image(heatmap_path, first_frame):
                artifacts["heatmap"] = heatmap_path.name
            heatmap_section = {
                "enabled": True,
                "gridWidth": heatmap_aggregator.grid_width,
                "gridHeight": heatmap_aggregator.grid_height,
                "peakIntensity": round(heatmap_aggregator.peak_intensity, 2),
            }

        ffmpeg_path = resolve_ffmpeg()
        browser_compatible = (
            reencode_for_browsers(processed_path, self._settings.ffmpeg_timeout_seconds)
            if ffmpeg_path is not None
            else False
        )

        report("analytics", 96.0)
        analytics_section = compute_analytics(
            histories,
            fps=video["fps"],
            width=video["width"],
            height=video["height"],
            sport=request.sport.value,
        )
        report("analytics", 99.0)

        warnings: list[str] = []
        if not browser_compatible:
            if ffmpeg_path is None:
                logger.warning("Browser re-encode skipped: FFmpeg not found.")
                warnings.append(
                    "FFmpeg was not found on this machine (checked PATH and winget folders), "
                    "so the processed video keeps the mp4v codec which browsers cannot play "
                    "inline. Download it instead, or install FFmpeg and re-run."
                )
            else:
                logger.warning("Browser re-encode failed despite FFmpeg at %s.", ffmpeg_path)
                warnings.append(
                    "FFmpeg was found but the H.264 re-encode failed, so the processed video "
                    "keeps the mp4v codec which browsers cannot play inline. Download it instead."
                )
        if algorithm != "bytetrack":
            warnings.append(
                "The 'supervision' package is not installed, so the built-in IoU fallback "
                "tracker was used instead of ByteTrack."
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
                    for instances in frames_instances
                    if any(instance.keypoints is not None for instance in instances)
                ),
            },
            "tracking": tracking_section,
            "trails": {
                "enabled": request.options.trails_enabled,
                "maxPointsPerTrack": request.options.trail_length,
            },
            "heatmap": heatmap_section,
            "analytics": analytics_section,
            "artifacts": artifacts,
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
    ) -> tuple[list[list[TrackedInstance]], dict[str, object], str]:
        detector = build_detector(self._settings, request.options.confidence_threshold)
        tracker = build_tracker(self._settings, video["fps"])
        total = video["frame_count"]

        frames_instances: list[list[TrackedInstance]] = []
        detections_found = 0

        capture = cv2.VideoCapture(request.video_path)
        try:
            frame_index = 0
            while True:
                ok, frame = capture.read()
                if not ok:
                    break
                detections: list[Detection] = detector.detect(frame)
                detections = self._filter_detections(
                    detections,
                    sport=request.sport.value,
                    width=int(video["width"]),
                    height=int(video["height"]),
                )
                detections_found += len(detections)
                frames_instances.append(tracker.update(detections, frame_index))
                frame_index += 1
                if frame_index % 10 == 0:
                    denominator = total if total > 0 else frame_index
                    progress = 5.0 + 50.0 * min(1.0, frame_index / max(1, denominator))
                    report("detect", min(progress, 55.0))
        finally:
            capture.release()

        if not frames_instances:
            raise PipelineError("No frames could be decoded from the video.")

        stats = {
            "model": detector.name,
            "framesProcessed": len(frames_instances),
            "averageDetectionsPerFrame": round(detections_found / len(frames_instances), 3),
            "confidenceThreshold": request.options.confidence_threshold,
        }
        return frames_instances, stats, tracker.algorithm

    def _run_render_pass(
        self,
        video: dict[str, float],
        video_path: str,
        frames_instances: list[list[TrackedInstance]],
        histories: dict[int, list[tuple[int, TrackedInstance]]],
        trail_renderer: TrailRenderer | None,
        heatmap_aggregator: HeatmapAggregator | None,
        skeleton_enabled: bool,
        out_path: Path,
        thumbnail_path: Path,
        report: ProgressReporter,
    ) -> "np.ndarray | None":
        fourcc = cv2.VideoWriter_fourcc(*"mp4v")
        writer = cv2.VideoWriter(
            str(out_path), fourcc, video["fps"], (video["width"], video["height"])
        )
        if not writer.isOpened():
            raise PipelineError("Could not open the video writer for the processed output.")

        total = video["frame_count"] or len(frames_instances)
        frame_index = 0
        first_frame = None

        capture = cv2.VideoCapture(video_path)
        try:
            while True:
                ok, frame = capture.read()
                if not ok:
                    break
                instances = (
                    frames_instances[frame_index]
                    if frame_index < len(frames_instances)
                    else []
                )
                if first_frame is None:
                    first_frame = frame.copy()
                if trail_renderer is not None:
                    trail_renderer.draw(
                        frame,
                        histories,
                        frame_index,
                        {instance.track_id for instance in instances},
                    )
                self._annotate_frame(frame, instances, skeleton_enabled)
                if frame_index == 0:
                    cv2.imwrite(str(thumbnail_path), frame, [int(cv2.IMWRITE_JPEG_QUALITY), 90])
                if heatmap_aggregator is not None:
                    heatmap_aggregator.add_points(
                        [instance.center for instance in instances]
                    )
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
        return first_frame

    @staticmethod
    def _filter_detections(
        detections: list[Detection], sport: str, width: int, height: int
    ) -> list[Detection]:
        if sport != "boxing" or len(detections) <= 2:
            return detections

        frame_area = max(1, width * height)
        foreground: list[Detection] = []
        for detection in detections:
            x1, y1, x2, y2 = detection.bbox
            area_ratio = max(0.0, x2 - x1) * max(0.0, y2 - y1) / frame_area
            center_y = (y1 + y2) / 2.0
            if area_ratio >= 0.015 and center_y >= height * 0.20:
                foreground.append(detection)

        candidates = foreground if len(foreground) >= 2 else detections
        return sorted(
            candidates,
            key=lambda detection: (
                max(0.0, detection.bbox[2] - detection.bbox[0])
                * max(0.0, detection.bbox[3] - detection.bbox[1])
                * detection.confidence
            ),
            reverse=True,
        )[:2]

    @staticmethod
    def _annotate_frame(
        frame, instances: list[TrackedInstance], skeleton_enabled: bool
    ) -> None:
        for instance in instances:
            color = track_color_bgr(instance.track_id)
            draw_detection_box(
                frame,
                instance.bbox,
                color_bgr=color,
                label=f"Player {instance.track_id}",
            )
            if skeleton_enabled and instance.keypoints is not None:
                draw_skeleton(frame, instance.keypoints)
