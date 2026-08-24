# SportVision AI — Roadmap

Delivery plan: 16 phases, each shipped as its own conventional commit.
Only the current phase is implemented; no phase is started early.

| Phase | Deliverable                                | Commit                                       | Status      |
| ----- | ------------------------------------------ | -------------------------------------------- | ----------- |
| 0     | Architecture, API design, pipeline, roadmap | `docs: define architecture and roadmap`      | ✅ shipped  |
| 1     | Monorepo init: web / api / vision / shared  | `chore: initialize project architecture`     | ⏳          |
| 2     | Landing page (hero, CTA, features)          | `feat: create landing page`                  | ⏳          |
| 3     | Video upload module (UI + endpoint)         | `feat: add video upload module`              | ⏳          |
| 4     | Processing pipeline + job architecture      | `feat: add video processing pipeline`        | ⏳          |
| 5     | Player detection engine (YOLO Pose)         | `feat: add player detection engine`          | ⏳          |
| 6     | Pose estimation module (skeletons)          | `feat: add pose estimation module`           | ⏳          |
| 7     | Motion tracking engine (ByteTrack)          | `feat: add motion tracking engine`           | ⏳          |
| 8     | Motion trail visualization                  | `feat: add motion trail visualization`       | ⏳          |
| 9     | Movement heatmaps                           | `feat: add movement heatmaps`                | ⏳          |
| 10    | Boxing analytics                            | `feat: add boxing analytics`                 | ⏳          |
| 11    | Analysis results dashboard                  | `feat: build analysis results dashboard`     | ⏳          |
| 12    | Export capabilities (JSON/image/video)      | `feat: add export capabilities`              | ⏳          |
| 13    | Analysis history (search + filters)         | `feat: add analysis history`                 | ⏳          |
| 14    | UI polish (motion, typography, mobile)      | `style: polish user experience`              | ⏳          |
| 15    | Documentation                               | `docs: add project documentation`            | ⏳          |

## Post-MVP Backlog (not scheduled)

- Camera homography calibration → real-world meters/kmh.
- Running & football specific metric packs (stride cadence, sprint bursts,
  passing lanes, possession heatmaps per team).
- Team assignment by jersey color clustering; ball detection channel.
- Background queue (Redis/BullMQ) + multi-GPU worker pool.
- Postgres persistence + Prisma migrations; S3-compatible storage adapter.
- WebSocket/SSE live progress; side-by-side comparison views.
- Shareable public links with signed URLs; org accounts & quotas.
