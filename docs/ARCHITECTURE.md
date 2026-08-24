# SportVision AI — Architecture

## 1. Overview

SportVision AI is a self-hosted sports video analysis platform. Users upload a
sports video (boxing, running, football) and the platform:

1. Detects players on every frame.
2. Tracks each player across frames (ByteTrack).
3. Estimates pose skeletons (YOLOv8-Pose, COCO-17 keypoints).
4. Renders colorful motion trails over the video.
5. Aggregates movement into heatmaps.
6. Produces performance analytics (distance, speed, activity, position).

Everything runs locally. No cloud services, no paid APIs.

## 2. System Components

```
+--------------------------------------------------------------+
|                        Browser (SPA)                         |
|   React + TypeScript + Vite + Tailwind CSS                   |
|   Landing / Upload / Analysis Dashboard / History            |
+---------------------------+----------------------------------+
                            | HTTP (JSON + multipart)
                            v
+--------------------------------------------------------------+
|                     API Server (NestJS)                      |
|   Uploads  |  Analysis Jobs  |  Orchestrator  |  History     |
|   Local file storage management (uploads/, analyses/, db/)   |
+---------------------------+----------------------------------+
                            | HTTP (internal, localhost)
                            v
+--------------------------------------------------------------+
|                  Vision Service (Python/FastAPI)             |
|   YOLOv8-Pose detector -> ByteTrack tracker -> Renderer      |
|   Trails | Heatmap | Skeleton overlay | Analytics            |
+--------------------------------------------------------------+
                            |
                            v
                 storage/analyses/<id>/processed.mp4
                 storage/analyses/<id>/heatmap.png
                 storage/analyses/<id>/result.json
```

### Responsibilities

| Component        | Responsibility                                                              |
| ---------------- | --------------------------------------------------------------------------- |
| `apps/web`       | Premium responsive UI, upload UX, polling dashboard, exports                |
| `apps/api`       | Public REST API, upload validation/storage, job orchestration, persistence  |
| `services/vision`| All computer vision work: detection, tracking, pose, rendering, analytics   |
| `packages/shared`| Cross-cutting domain contracts (types/enums), consumed by web; mirrored by api |
| `storage/`       | Local filesystem: source videos, processed artifacts, JSON metadata store   |

## 3. Key Decisions

- **Monorepo** — one repository, three deployable units. Simple local dev,
  atomic contract changes, clean git history per feature phase.
- **Local storage MVP** — videos and artifacts live under `storage/`. The API
  serves them statically at `/storage/**`. A future object-storage adapter can
  replace `StorageService` without touching callers.
- **JSON metadata store** — instead of a database, collections live in
  `storage/db/*.json` written atomically (temp file + replace). This keeps the
  MVP dependency-free while isolating persistence behind `JsonStore`, so a real
  database (Postgres/Prisma) can slot in later behind the same interface.
- **Async job model** — uploading and analyzing are separate steps. The API
  creates an *analysis job*, forwards work to the vision service, polls its
  status, and persists stage-by-stage progress. The frontend polls the API.
  This maps directly onto a future queue (BullMQ/Celery) without redesign.
- **Two-pass pipeline in vision service** — pass 1 detects/tracks and records
  full movement history; analytics are computed from that history; pass 2
  renders overlays (trails need complete trajectories). Deterministic and easy
  to reason about; GPU batching/sampling is a later optimization.
- **Contract-first types** — `packages/shared/src` is the single source of
  truth for DTO shapes. The web app imports it directly via a Vite alias. The
  NestJS API mirrors the same interfaces locally (`common/interfaces`) to keep
  its `tsc` build hermetic; a sync check is documented in the setup guide.

## 4. Data Flow (happy path)

1. `POST /api/v1/uploads` — multipart video is validated (extension, size),
   stored at `storage/uploads/{uploadId}/source.{ext}`.
2. `POST /api/v1/analyses` — creates a job record (`queued`) with stages:
   `probe → detection → tracking → render → analytics`.
3. Orchestrator calls `POST http://vision/analyze` with absolute paths.
4. Vision service opens the video, runs two passes, writes artifacts +
   `result.json`, reporting progress via `GET /jobs/{id}`.
5. Orchestrator mirrors progress into the analysis record; when finished it
   reads `result.json` and marks the job `completed`.
6. Browser polls `GET /api/v1/analyses/{id}` every ~2s, then renders the
   dashboard: processed video, heatmap, analytics cards, export actions.

## 5. Failure Semantics

- Vision unreachable → job fails with actionable message ("start services/vision").
- Corrupt/undecodable video → `probe`/`detection` stage fails fast.
- Missing ML deps (torch/ultralytics/supervision) → explicit error listing the
  install command rather than a stack trace.
- Any failure stores `error` on the record; UI shows it with a retry path.

## 6. Security Notes

- Upload allow-list: `.mp4 .webm .mov .avi .mkv`, hard size cap (default 200 MB).
- The vision service binds `127.0.0.1` by default — it accepts filesystem paths
  and must never be exposed publicly.
- Static serving is rooted at `storage/` only; nothing outside it is reachable.
- No secrets required for MVP; all configuration is env-var based with safe defaults.

## 7. Scalability Path (post-MVP)

| Concern            | Now                  | Later                                   |
| ------------------ | -------------------- | --------------------------------------- |
| Job queue          | In-process poller    | Redis + BullMQ / Celery workers         |
| Persistence        | JSON files           | Postgres + Prisma                       |
| Object storage     | Local disk           | S3-compatible adapter                   |
| Inference          | Single GPU/CPU loop  | Batched inference, frame sampling       |
| Realtime           | Polling              | WebSockets / SSE progress streams       |
| Metric calibration | Pixel space          | Homography calibration → meters/seconds |
