export const SPORT_TYPES = ['boxing', 'running', 'football'] as const;
export type SportType = (typeof SPORT_TYPES)[number];

export const JOB_STATUSES = ['queued', 'processing', 'completed', 'failed'] as const;
export type JobStatus = (typeof JOB_STATUSES)[number];

export const ACTIVE_JOB_STATUSES: readonly JobStatus[] = ['queued', 'processing'];

export const STAGE_KEYS = ['probe', 'detection', 'tracking', 'render', 'analytics'] as const;
export type StageKey = (typeof STAGE_KEYS)[number];

export type StageState = 'pending' | 'active' | 'done' | 'failed';

export interface Point2D {
  x: number;
  y: number;
}

export interface Size2D {
  width: number;
  height: number;
}

export interface Keypoint {
  x: number;
  y: number;
  confidence: number;
}

export interface TrackSample {
  frame: number;
  timestamp: number;
  position: Point2D;
  keypoints?: Keypoint[];
}

export interface TrackSummary {
  trackId: number;
  label: string;
  firstFrame: number;
  lastFrame: number;
  sampleCount: number;
  samples: TrackSample[];
}

export interface UploadMetadata {
  id: string;
  originalName: string;
  extension: string;
  mimeType: string;
  sizeBytes: number;
  url: string;
  createdAt: string;
}

export interface VideoMetadata {
  durationSeconds: number;
  frameCount: number;
  fps: number;
  resolution: Size2D;
}

export interface DetectionStats {
  model: string;
  framesProcessed: number;
  averageDetectionsPerFrame: number;
  confidenceThreshold: number;
}

export interface PoseStats {
  keypointModel: string;
  skeletonDefinition: string;
  framesWithPoses: number;
}

export interface TrackingStats {
  algorithm: string;
  totalTracks: number;
  tracks: TrackSummary[];
}

export interface TrailsInfo {
  enabled: boolean;
  maxPointsPerTrack: number;
}

export interface HeatmapInfo {
  enabled: boolean;
  gridWidth: number;
  gridHeight: number;
  peakIntensity: number;
}

export type ActivityLevel = 'low' | 'medium' | 'high';

export interface MovementMetrics {
  distancePixels: number;
  averageSpeedPixelsPerSecond: number;
  peakSpeedPixelsPerSecond: number;
  movingSamplesRatio: number;
  directionChanges: number;
}

export interface ActivityMetrics {
  score: number;
  level: ActivityLevel;
  turnRatePerSecond: number;
}

export interface QuadrantDistribution {
  topLeft: number;
  topRight: number;
  bottomLeft: number;
  bottomRight: number;
}

export interface PositionMetrics {
  centroidNormalized: { x: number; y: number };
  coverageRatio: number;
  quadrants: QuadrantDistribution;
}

export interface BoxingMetrics {
  lateralMovementRatio: number;
  centerControlScore: number;
  burstCount: number;
}

export interface AnalyticsBundle {
  movement: MovementMetrics;
  activity: ActivityMetrics;
  position: PositionMetrics;
  sportSpecific: {
    boxing?: BoxingMetrics;
  };
}

export interface AnalysisArtifacts {
  processedVideo: string | null;
  heatmap: string | null;
  thumbnail: string | null;
  resultJson: string | null;
}

export interface AnalysisResult {
  version: '1.0';
  sport: SportType;
  video: VideoMetadata;
  detection: DetectionStats;
  pose: PoseStats;
  tracking: TrackingStats;
  trails: TrailsInfo;
  heatmap: HeatmapInfo;
  analytics: AnalyticsBundle;
  artifacts: AnalysisArtifacts;
  browserCompatibleVideo: boolean;
  warnings: string[];
}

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

export interface AnalysisRecord {
  id: string;
  uploadId: string;
  sport: SportType;
  status: JobStatus;
  progress: number;
  currentStage: StageKey | null;
  stages: StageProgress[];
  visionJobId: string | null;
  result: AnalysisResult | null;
  error: string | null;
  createdAt: string;
  startedAt: string | null;
  completedAt: string | null;
  updatedAt: string;
}

export interface AnalysisExportLinks {
  resultJson: string;
  metricsCsv: string;
  tracksCsv: string;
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

export interface Paginated<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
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
