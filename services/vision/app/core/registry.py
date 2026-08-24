from __future__ import annotations

import threading
from dataclasses import dataclass, field


@dataclass
class JobState:
    job_id: str
    status: str = "queued"
    progress: float = 0.0
    stage: str | None = None
    error: str | None = None
    result_path: str | None = None
    artifacts: dict[str, str] = field(default_factory=dict)


class JobRegistry:
    def __init__(self) -> None:
        self._jobs: dict[str, JobState] = {}
        self._lock = threading.Lock()

    def create(self, job_id: str) -> JobState:
        with self._lock:
            state = JobState(job_id=job_id)
            self._jobs[job_id] = state
            return state

    def get(self, job_id: str) -> JobState | None:
        with self._lock:
            return self._jobs.get(job_id)

    def mutate(self, job_id: str, **fields: object) -> JobState | None:
        with self._lock:
            state = self._jobs.get(job_id)
            if state is None:
                return None
            for key, value in fields.items():
                setattr(state, key, value)
            return state

    def report_progress(self, job_id: str, stage: str, progress: float) -> None:
        with self._lock:
            state = self._jobs.get(job_id)
            if state is None or state.status in {"completed", "failed"}:
                return
            state.stage = stage
            state.progress = max(0.0, min(100.0, progress))
