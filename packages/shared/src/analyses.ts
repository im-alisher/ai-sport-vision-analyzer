import type { JobStatus, StageKey, StageState, SportType } from './enums';
import type { AnalysisResult } from './analysis';
import type { UploadMetadata } from './upload';

export const ANALYSIS_STAGE_LABELS: Record<StageKey, string> = {
  probe: 'Probe video',
  detection: 'Detect players',
  tracking: 'Track movement',
  render: 'Render overlays',
  analytics: 'Compute analytics',
};

export interface StageProgress {
  key: StageKey;
  label: string;
  state: StageState;
}

export interface CreateAnalysisPayload {
  uploadId: string;
  sport: SportType;
}

export interface AnalysisSummary {
  id: string;
  sport: SportType;
  status: JobStatus;
  progress: number;
  createdAt: string;
  completedAt: string | null;
  durationSeconds: number | null;
  activityScore: number | null;
  playersDetected: number | null;
  thumbnailUrl: string | null;
}

export interface AnalysisExportLinks {
  resultJson: string;
  metricsCsv: string;
  tracksCsv: string;
}

export interface AnalysisDetail {
  id: string;
  sport: SportType;
  status: JobStatus;
  progress: number;
  currentStage: StageKey | null;
  stages: StageProgress[];
  upload: UploadMetadata;
  result: AnalysisResult | null;
  error: string | null;
  processedVideoUrl: string | null;
  heatmapUrl: string | null;
  thumbnailUrl: string | null;
  downloadUrl: string;
  exportLinks: AnalysisExportLinks | null;
  createdAt: string;
  startedAt: string | null;
  completedAt: string | null;
  updatedAt: string;
}

export interface Paginated<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface ListAnalysesParams {
  search?: string;
  sport?: SportType;
  status?: JobStatus;
  page?: number;
  pageSize?: number;
}

export interface ApiErrorBody {
  statusCode: number;
  message: string | string[];
  error?: string;
  existingId?: string;
}
