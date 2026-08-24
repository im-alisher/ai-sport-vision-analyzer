from __future__ import annotations

import importlib.util

from app.core.errors import PipelineError
from app.detection.models import Detection

PERSON_CLASS_ID = 0


def yolo_available() -> bool:
    return importlib.util.find_spec("ultralytics") is not None


class YoloPoseDetector:
    name = "yolov8n-pose"

    def __init__(self, weights: str, confidence_threshold: float, device: str = "auto") -> None:
        try:
            from ultralytics import YOLO
        except ImportError as exc:
            raise PipelineError(
                "The 'ultralytics' package is not installed. Install the vision service "
                "dependencies first: pip install -r services/vision/requirements.txt"
            ) from exc

        try:
            self._model = YOLO(weights)
        except Exception as exc:
            raise PipelineError(
                f"Could not load the YOLO pose model '{weights}'. On the first run the "
                f"weights are downloaded automatically; check your connection. ({exc})"
            ) from exc

        self._confidence_threshold = confidence_threshold
        self._device: str | None = None if device == "auto" else device

    def detect(self, frame_bgr) -> list[Detection]:
        results = self._model.predict(
            frame_bgr,
            conf=self._confidence_threshold,
            device=self._device,
            verbose=False,
        )
        result = results[0]
        boxes = getattr(result, "boxes", None)
        if boxes is None or len(boxes) == 0:
            return []

        xyxy = boxes.xyxy.cpu().numpy()
        confidences = boxes.conf.cpu().numpy()
        class_ids = boxes.cls.cpu().numpy().astype(int)

        keypoints_all = None
        keypoints = getattr(result, "keypoints", None)
        if keypoints is not None and getattr(keypoints, "data", None) is not None:
            try:
                keypoints_all = keypoints.data.cpu().numpy()
            except Exception:
                keypoints_all = None

        detections: list[Detection] = []
        for i in range(len(xyxy)):
            if int(class_ids[i]) != PERSON_CLASS_ID:
                continue
            x1, y1, x2, y2 = (float(v) for v in xyxy[i])
            person_keypoints = keypoints_all[i] if keypoints_all is not None else None
            detections.append(
                Detection(
                    bbox=(x1, y1, x2, y2),
                    confidence=float(confidences[i]),
                    class_id=int(class_ids[i]),
                    keypoints=person_keypoints,
                )
            )
        return detections
