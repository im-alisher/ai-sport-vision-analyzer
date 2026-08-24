# SportVision AI

Self-hosted AI sports video analysis platform. Upload a boxing, running or
football clip and SportVision detects players, estimates poses, tracks movement
and produces colorful motion trails, heatmaps and performance analytics.

> Full setup guide and architecture documentation land in Phase 15.
> Meanwhile see [`docs/`](docs/ARCHITECTURE.md).

## Monorepo Layout

| Path              | Description                                  |
| ----------------- | -------------------------------------------- |
| `apps/web`        | React + TypeScript + Vite + Tailwind frontend |
| `apps/api`        | NestJS REST API and job orchestrator          |
| `services/vision` | FastAPI + YOLO Pose + ByteTrack vision engine |
| `packages/shared` | Shared TypeScript domain contracts            |
| `storage/`        | Local uploads, processed artifacts, JSON store |
