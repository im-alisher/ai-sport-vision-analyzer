# SportVision AI

Self-hosted AI sports video analysis platform. Upload a boxing, running or
football clip and SportVision detects players, estimates poses, tracks movement
and produces colorful motion trails, heatmaps and performance analytics —
entirely on your own machine.

![SportVision AI Preview](assets/preview.png)

## Features

- **Player detection & pose estimation** — YOLOv8-Pose runs frame-by-frame on CPU or CUDA GPU.
- **Multi-object motion tracking** — ByteTrack assigns stable player IDs across the clip.
- **Annotated video** — boxes, skeletons and fading motion trails rendered into an MP4.
- **Movement heatmap** — position density over the whole session as a PNG overlay.
- **Analytics** — distance, speeds, direction changes, activity score, court coverage,
  quadrant distribution, plus boxing-specific lateral ratio / bursts / center control.
- **Exports** — annotated MP4, full result JSON, summary metrics CSV, track samples CSV.
- **Analysis history** — searchable list of past runs with thumbnails and key stats.

## Monorepo Layout

| Path              | Description                                     |
| ----------------- | ----------------------------------------------- |
| `apps/web`        | React + TypeScript + Vite + Tailwind frontend    |
| `apps/api`        | NestJS REST API and job orchestrator             |
| `services/vision` | FastAPI + YOLO Pose + ByteTrack vision engine    |
| `packages/shared` | Shared TypeScript domain contracts               |
| `storage/`        | Local uploads, processed artifacts, JSON store   |
| `docs/`           | Architecture, pipeline and API design documents  |

## Prerequisites

- Node.js >= 20.19 and npm
- Python >= 3.10 (3.11 recommended) with `venv`
- ffmpeg on PATH (optional — enables browser-friendly re-encoding of the output video;
  without it you can still download the raw annotated MP4)
- yt-dlp (optional — only needed for the "From URL" panel with platform links such as
  YouTube; direct `.mp4`/`.webm` URLs work without it. Install: `winget install yt-dlp.Yt-dlp`
  or `pip install yt-dlp`)
- First run downloads YOLO weights (`yolov8n-pose.pt`, ~7 MB) automatically.

## Environment Variables

### API (`apps/api`)

| Variable                    | Default                  | Purpose                          |
| --------------------------- | ------------------------ | -------------------------------- |
| `API_HOST`                  | `127.0.0.1`              | API bind address                 |
| `PORT`                      | `4000`                   | HTTP port                        |
| `CORS_ORIGIN`               | allow all                | Comma-separated allowed origins  |
| `STORAGE_DIR`               | `<repo>/storage`         | Artifact + JSON store directory  |
| `VISION_SERVICE_URL`        | `http://127.0.0.1:8000`  | Vision engine base URL           |
| `MAX_UPLOAD_MB`             | `200`                    | Upload size limit in MB          |
| `ANALYSIS_POLL_INTERVAL_MS` | `1500`                   | Vision job polling interval      |
| `ANALYSIS_JOB_TIMEOUT_MS`   | `900000`                 | Job timeout (15 min)             |

### Vision service (`services/vision`)

| Variable                 | Default            | Purpose                                   |
| ------------------------ | ------------------ | ----------------------------------------- |
| `VISION_HOST`            | `127.0.0.1`        | Bind host                                 |
| `VISION_PORT`            | `8000`             | Bind port                                 |
| `YOLO_MODEL`             | `yolov8n-pose.pt`  | Ultralytics pose model                    |
| `YOLO_DEVICE`            | `auto`             | `cpu`, `cuda` or `auto`                   |
| `DETECTION_CONFIDENCE`   | `0.35`             | Detector confidence threshold             |
| `MAX_SAMPLES_PER_TRACK`  | `900`              | Stored positions per player in the result |
| `FFMPEG_TIMEOUT_SECONDS` | `300`              | Re-encode timeout                         |

The vision service is an internal worker and should remain bound to `127.0.0.1`.
Do not expose port `8000` directly to the public internet; route user requests
through the API service instead.

### Web (`apps/web`)

| Variable       | Default                        | Purpose      |
| -------------- | ------------------------------ | ------------ |
| `VITE_API_URL` | `http://localhost:4000/api/v1` | REST base URL|

## Getting Started

```bash
# 1. Frontend
npm --prefix apps/web install

# 2. Shared contracts (used by web type-checking)
npm --prefix packages/shared install

# 3. API
npm --prefix apps/api install

# 4. Vision service
python -m venv services/vision/.venv
source services/vision/.venv/bin/activate      # Windows: services\vision\.venv\Scripts\activate
pip install -r services/vision/requirements.txt
```

### Run in development (three terminals)

```bash
# Terminal 1 — vision engine (http://127.0.0.1:8000)
cd services/vision && .venv/Scripts/python -m app.main   # POSIX: .venv/bin/python -m app.main

# Terminal 2 — NestJS API (http://localhost:4000)
npm run dev:api

# Terminal 3 — web app (http://localhost:5173)
npm run dev:web
```

Open http://localhost:5173, upload a clip, pick a sport and watch the stages
(probe → detect players → track movement → render overlays → compute analytics).

## API Overview (`/api/v1`)

| Method | Route                             | Description                       |
| ------ | --------------------------------- | --------------------------------- |
| POST   | `/uploads`                        | Multipart video upload            |
| POST   | `/analyses`                       | Create analysis (`uploadId`,`sport`) |
| GET    | `/analyses?sport&status&page`     | Paginated history                 |
| GET    | `/analyses/:id`                   | Analysis detail incl. progress    |
| GET    | `/analyses/:id/download`          | Annotated MP4 attachment          |
| GET    | `/analyses/:id/export/result.json`| Full result JSON                  |
| GET    | `/analyses/:id/export/metrics.csv`| One-row metrics summary CSV       |
| GET    | `/analyses/:id/export/tracks.csv` | Per-sample track CSV              |
| GET    | `/health`                         | Liveness probe                    |

Static artifacts are served under `/storage/...` (processed video, heatmap,
thumbnail). See [`docs/API_DESIGN.md`](docs/API_DESIGN.md) for payload shapes.

## Result Artifacts

Each completed analysis directory under `storage/analyses/<id>/` contains:

- `processed.mp4` — annotated video with trails and skeletons
- `heatmap.png` — JET-colormapped movement density overlay
- `thumbnail.jpg` — first annotated frame
- `result.json` — machine-readable result (mirrored by the export endpoint)

## Troubleshooting

- **"Inline playback unavailable"** — ffmpeg was not found during processing.
  Install ffmpeg and re-run the analysis; the MP4 download still works.
- **Vision service unreachable** — make sure terminal 1 is running and
  `VISION_SERVICE_URL` matches its port.
- **Slow processing** — set `YOLO_DEVICE=cuda` if you have an NVIDIA GPU.
