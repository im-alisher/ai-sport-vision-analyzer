# SportVision AI — API Design

## Conventions

- API base URL: `http://localhost:4000/api/v1`
- Vision service (internal): `http://127.0.0.1:8000`
- Errors use the standard NestJS body plus optional extension fields:

```json
{
  "statusCode": 409,
  "message": "An active analysis already exists for this upload",
  "error": "Conflict",
  "existingId": "9f3c..."
}
```

## Public Endpoints

### Health

`GET /health` → `200`

```json
{ "status": "ok", "service": "sportvision-api", "version": "0.1.0" }
```

### Uploads

`POST /uploads` — multipart/form-data, field `video`

Rules: extensions `.mp4 .webm .mov .avi .mkv`; max size `MAX_UPLOAD_MB`
(default 200). Oversize → `413`, bad type/missing file → `400`.

`201` response:

```json
{
  "id": "b21e...",
  "originalName": "sparring.mp4",
  "extension": ".mp4",
  "mimeType": "video/mp4",
  "sizeBytes": 24117248,
  "url": "/storage/uploads/b21e.../source.mp4",
  "createdAt": "2026-08-24T10:00:00.000Z"
}
```

### Analyses

`POST /analyses`

```json
{ "uploadId": "b21e...", "sport": "boxing" }
```

- `404` unknown upload · `400` invalid sport · `409` active analysis exists for
  the upload (body includes `existingId`).
- `201` returns the full `AnalysisDetail` (below) with `status: "queued"`.

`GET /analyses/:id` → `200 AnalysisDetail` or `404`.

```json
{
  "id": "9f3c...",
  "sport": "boxing",
  "status": "processing",
  "progress": 62,
  "currentStage": "tracking",
  "stages": [
    { "key": "probe",      "label": "Probe video",     "state": "done" },
    { "key": "detection",  "label": "Detect players",  "state": "done" },
    { "key": "tracking",   "label": "Track movement",  "state": "active" },
    { "key": "render",     "label": "Render overlays", "state": "pending" },
    { "key": "analytics",  "label": "Compute analytics","state": "pending" }
  ],
  "upload": { "...": "UploadMetadata" },
  "result": null,
  "error": null,
  "processedVideoUrl": null,
  "heatmapUrl": null,
  "thumbnailUrl": null,
  "downloadUrl": "/api/v1/analyses/9f3c.../download",
  "createdAt": "...", "startedAt": "...", "completedAt": null, "updatedAt": "..."
}
```

When `status === "completed"`, `result` contains the full `AnalysisResult`
contract (see `packages/shared/src/analysis.ts`): video metadata, detection /
pose / tracking stats, per-track movement history, heatmap info, analytics
(movement, activity, position, sport-specific boxing metrics) and artifact
paths.

### Downloads & Exports

`GET /analyses/:id/download` → processed video as attachment
(`Content-Disposition`). `404` until completed. `409` if not ready.

Artifacts are also directly reachable via static routes served from
`storage/`: `/storage/analyses/{id}/processed.mp4`, `heatmap.png`,
`thumbnail.jpg`, `result.json`.

### History

`GET /analyses?search=&sport=&status=&page=1&pageSize=12`

- `search` matches analysis id prefix and original filename.
- `sport` ∈ boxing|running|football · `status` ∈ queued|processing|completed|failed.
- Returns `Paginated<AnalysisSummary>` sorted by `createdAt` desc.

## Internal Vision Service API

`GET /health`

```json
{ "status": "ok", "capabilities": { "yolo": true, "bytetrack": true } }
```

`POST /analyze` (202)

```json
{
  "analysis_id": "9f3c...",
  "sport": "boxing",
  "video_path": "D:/.../storage/uploads/b21e/source.mp4",
  "output_dir": "D:/.../storage/analyses/9f3c",
  "options": {
    "confidence_threshold": 0.35,
    "sample_every_n_frames": 1,
    "trail_length": 45,
    "trails_enabled": true,
    "heatmap_enabled": true,
    "skeleton_enabled": true
  }
}
```

→ `{ "job_id": "9f3c...", "status": "queued" }`

`GET /jobs/{job_id}`

```json
{ "job_id": "9f3c...", "status": "running", "progress": 48.5,
  "stage": "track", "error": null, "result_path": null, "artifacts": {} }
```

Stages reported by vision: `probe`, `detect`, `track`, `render`, `analytics`.
Statuses: `queued | running | completed | failed`. On completion
`result_path` points to `result.json` inside `output_dir`.
