# SportVision AI — Processing Pipeline

## Stage Model

Every analysis moves through five ordered stages. The API owns this state
machine and mirrors progress reported by the vision service.

```
queued ──► probe ──► detection ──► tracking ──► render ──► analytics ──► completed
   ▲                                                                        
   └──────────────────── any stage may fail ────────────────────► failed ◄──┘
```

| Stage       | Owner  | What happens                                                        |
| ----------- | ------ | ------------------------------------------------------------------- |
| `probe`     | vision | Open video, read fps/resolution/frame count, validate decodability  |
| `detection` | vision | YOLOv8n-Pose inference per frame → person boxes + COCO-17 keypoints  |
| `tracking`  | vision | ByteTrack associates detections into stable player IDs              |
| `render`    | vision | Pass 2: trails + skeletons drawn, heatmap accumulated, MP4 written  |
| `analytics` | vision | Distance/speed/activity/position (+boxing-specific) from history    |

Progress weighting: probe 0–5%, detection 5–55%, render 55–95% (tracking
happens fused with detection in pass 1), analytics 95–100%.

## Vision Service Flow

```
POST /analyze
   └─ background thread
        ├─ pass 1: decode → detect → track → record per-frame instances
        ├─ build track histories (sorted samples per track id)
        ├─ compute analytics from histories (pure functions, no CV)
        ├─ pass 2: re-decode → draw trails (history up to frame N)
        │           → draw skeleton per instance → accumulate heatmap
        ├─ write artifacts: processed.mp4*, thumbnail.jpg, heatmap.png
        └─ write result.json (full AnalysisResult contract)
```

`*` If `ffmpeg` is found on PATH, the rendered file is re-encoded to
H.264 (`libx264`, `yuv420p`, `faststart`) for browser playback. Without ffmpeg
the MPEG-4 Part 2 output is kept and `browserCompatibleVideo: false` plus a
warning is stored in the result; browsers may not play it — download instead.

## Movement History Contract

Pass 1 produces, per frame, a list of tracked instances:

```python
TrackedInstance(track_id, bbox(x,y,x,y), center(cx,cy), keypoints(17x3)|None)
```

These fold into per-track sample lists:

```ts
TrackSample { frame, timestamp, position: {x, y}, keypoints?: Keypoint[] }
```

Samples are optionally thinned (max samples per track) before persisting so
`result.json` stays bounded. All analytics are pure functions over these
samples — trivially unit-testable and reusable across sports.

## Analytics Derivation (pixel space)

- distance = sum of consecutive-sample Euclidean deltas (gap-tolerant)
- speeds = delta / dt (px/s); peak & weighted mean
- moving ratio = share of samples above `5% frame diagonal / s`
- activity score = f(normalized mean speed, moving ratio, direction-change rate)
  → 0–100 with level buckets low < 35 ≤ medium < 70 ≤ high
- position = normalized centroid, grid coverage ratio (32×18 occupancy),
  quadrant distribution
- boxing extras: lateral movement ratio, center control, burst count
  (speed spikes above mean+1.5σ clustered into groups)

Calibration to meters requires camera homography — documented as future work;
all metrics are labeled pixel-space in the UI.

## Artifacts Written Per Analysis

| File            | Purpose                                  |
| --------------- | ---------------------------------------- |
| `processed.mp4` | Original footage + skeletons + trails    |
| `heatmap.png`   | JET-colormapped density over first frame |
| `thumbnail.jpg` | First annotated frame                    |
| `result.json`   | Full machine-readable AnalysisResult     |

## Failure Semantics

- Vision offline → orchestrator fails the job immediately with guidance.
- Undecodable input → `probe` fails.
- Missing ML dependencies → descriptive error naming the missing package.
- Timeout (`JOB_TIMEOUT_MS`, default 15 min) → job failed, no zombie states.
- All failures preserve the last known stage for debugging.
