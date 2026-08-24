from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.core.registry import JobRegistry
from app.core.runner import Runner
from app.detection.yolo_pose import yolo_available
from app.models.schemas import (
    AnalyzeRequest,
    AnalyzeResponse,
    HealthResponse,
    JobStatusResponse,
    JobStatus,
)

settings = get_settings()

app = FastAPI(
    title="SportVision Vision Service",
    version="0.1.0",
    description="Internal computer-vision engine: detection, tracking, pose, rendering and analytics.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

registry = JobRegistry()
runner = Runner(registry, settings)


@app.get("/health", response_model=HealthResponse)
async def health() -> HealthResponse:
    return HealthResponse(capabilities={"yolo": yolo_available()})


@app.post("/analyze", response_model=AnalyzeResponse, status_code=202)
async def analyze(request: AnalyzeRequest) -> AnalyzeResponse:
    video_path = Path(request.video_path)
    if not video_path.is_file():
        raise HTTPException(status_code=400, detail=f"Video file not found: {video_path}")

    output_dir = Path(request.output_dir)
    if not output_dir.is_absolute():
        raise HTTPException(status_code=400, detail="output_dir must be an absolute path.")

    Path(output_dir).mkdir(parents=True, exist_ok=True)
    runner.start(request.analysis_id, request)
    return AnalyzeResponse(job_id=request.analysis_id, status=JobStatus.queued)


@app.get("/jobs/{job_id}", response_model=JobStatusResponse)
async def read_job(job_id: str) -> JobStatusResponse:
    state = registry.get(job_id)
    if state is None:
        raise HTTPException(status_code=404, detail=f"Unknown job: {job_id}")
    return JobStatusResponse(
        job_id=state.job_id,
        status=JobStatus(state.status),
        progress=state.progress,
        stage=state.stage,
        error=state.error,
        result_path=state.result_path,
        artifacts=state.artifacts,
    )


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host=settings.host, port=settings.port)
