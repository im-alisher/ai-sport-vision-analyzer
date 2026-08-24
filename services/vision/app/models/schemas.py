from __future__ import annotations

from enum import Enum
from typing import Optional

from pydantic import BaseModel, Field


class SportType(str, Enum):
    boxing = "boxing"
    running = "running"
    football = "football"


class JobStatus(str, Enum):
    queued = "queued"
    running = "running"
    completed = "completed"
    failed = "failed"


class AnalyzeOptions(BaseModel):
    confidence_threshold: float = Field(default=0.35, ge=0.05, le=0.95)
    sample_every_n_frames: int = Field(default=1, ge=1, le=10)
    trail_length: int = Field(default=45, ge=10, le=300)
    trails_enabled: bool = True
    heatmap_enabled: bool = True
    skeleton_enabled: bool = True


class AnalyzeRequest(BaseModel):
    analysis_id: str = Field(min_length=8, max_length=64)
    sport: SportType
    video_path: str = Field(min_length=1)
    output_dir: str = Field(min_length=1)
    options: AnalyzeOptions = AnalyzeOptions()


class AnalyzeResponse(BaseModel):
    job_id: str
    status: JobStatus


class JobStatusResponse(BaseModel):
    job_id: str
    status: JobStatus
    progress: float = Field(default=0.0, ge=0.0, le=100.0)
    stage: Optional[str] = None
    error: Optional[str] = None
    result_path: Optional[str] = None
    artifacts: dict[str, str] = Field(default_factory=dict)


class HealthResponse(BaseModel):
    status: str = "ok"
    version: str = "0.1.0"
    capabilities: dict[str, bool] = Field(default_factory=dict)
