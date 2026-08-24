# SportVision AI — Folder Structure

```
ai-sport-vision-analyzer/
├── docs/                         # Architecture, API, pipeline, roadmap
├── apps/
│   ├── web/                      # React + TypeScript + Vite + Tailwind
│   │   ├── index.html
│   │   ├── package.json
│   │   ├── vite.config.ts        # aliases: @ -> src, @shared -> packages/shared/src
│   │   ├── tailwind.config.js
│   │   └── src/
│   │       ├── main.tsx          # entry, router, providers
│   │       ├── App.tsx           # route table
│   │       ├── index.css         # Tailwind layers + base styles
│   │       ├── context/          # theme (dark/light) provider
│   │       ├── lib/              # api client, url/format/utils helpers
│   │       ├── hooks/            # useAnalysis polling, useHistory, useUpload
│   │       ├── components/
│   │       │   ├── layout/       # Navbar, Footer, shell
│   │       │   └── ui/           # Card, Button, Badge, ProgressBar, states...
│   │       ├── features/
│   │       │   ├── landing/      # hero, feature cards
│   │       │   ├── upload/       # dropzone + validation
│   │       │   ├── analysis/     # status timeline, player, cards, exports
│   │       │   └── history/      # list, search, filters
│   │       └── pages/            # route-level components
│   └── api/                      # NestJS
│       ├── package.json  nest-cli.json  tsconfig*.json
│       └── src/
│           ├── main.ts           # bootstrap, CORS, static /storage, prefix
│           ├── app.module.ts
│           ├── config/           # env-backed configuration
│           ├── common/           # constants, utils, mirrored domain types
│           ├── storage/          # StorageService (paths/dirs), JsonStore
│           ├── uploads/          # POST /uploads (multer) + registry
│           └── analyses/         # jobs CRUD, orchestrator, vision client
├── services/
│   └── vision/                   # FastAPI + OpenCV + ultralytics + supervision
│       ├── requirements.txt
│       └── app/
│           ├── main.py           # FastAPI app: /health /analyze /jobs/{id}
│           ├── config.py         # env settings
│           ├── core/             # job registry + background runner
│           ├── models/           # pydantic request/job schemas
│           ├── pipeline/         # two-pass orchestration
│           ├── detection/        # YOLO pose detector wrapper
│           ├── tracking/         # ByteTrack wrapper + IoU fallback
│           ├── pose/             # COCO-17 skeleton definition + drawing
│           ├── render/           # trails, heatmap accumulation, annotator
│           └── analytics/        # movement/activity/position + boxing
├── packages/
│   └── shared/                   # domain contracts (TS types/enums)
│       └── src/                  # enums, media, tracking, analysis, upload...
├── storage/                      # runtime data (gitignored except .gitkeep)
│   ├── uploads/{uploadId}/source.ext
│   ├── analyses/{analysisId}/processed.mp4 | heatmap.png | result.json ...
│   ├── db/*.json                 # JSON metadata store
│   └── tmp/
└── README.md
```

Notes:

- `apps/web` imports contracts from `@shared/*` (Vite alias). The API mirrors
  those interfaces under `apps/api/src/common/interfaces` to keep its compiler
  hermetic; names/shapes are kept in sync manually and documented.
- `storage/` is fully reproducible; only `.gitkeep` placeholders are committed.
