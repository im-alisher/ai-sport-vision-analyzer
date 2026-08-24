from __future__ import annotations

import logging
import threading

from app.config import VisionSettings
from app.core.registry import JobRegistry
from app.models.schemas import AnalyzeRequest
from app.pipeline.pipeline import AnalysisPipeline

logger = logging.getLogger("sportvision.runner")


class Runner:
    def __init__(self, registry: JobRegistry, settings: VisionSettings) -> None:
        self._registry = registry
        self._settings = settings

    def start(self, job_id: str, request: AnalyzeRequest) -> None:
        self._registry.create(job_id)
        thread = threading.Thread(
            target=self._execute,
            args=(job_id, request),
            name=f"vision-job-{job_id}",
            daemon=True,
        )
        thread.start()

    def _execute(self, job_id: str, request: AnalyzeRequest) -> None:
        self._registry.mutate(job_id, status="running")
        pipeline = AnalysisPipeline(self._settings)

        last_reported = [0.0]

        def report(stage: str, progress: float) -> None:
            progress = max(0.0, min(100.0, progress))
            if progress - last_reported[0] >= 0.5 or progress >= 100.0:
                last_reported[0] = progress
                self._registry.report_progress(job_id, stage, progress)

        try:
            result_path, artifacts = pipeline.run(request, report)
            stored_artifacts = dict(artifacts)
            stored_artifacts["resultJson"] = "result.json"
            self._registry.mutate(
                job_id,
                status="completed",
                progress=100.0,
                stage="analytics",
                result_path=str(result_path),
                artifacts=stored_artifacts,
            )
        except Exception as exc:
            logger.exception("Vision job %s failed", job_id)
            self._registry.mutate(
                job_id,
                status="failed",
                error=str(exc)[:2000],
            )
