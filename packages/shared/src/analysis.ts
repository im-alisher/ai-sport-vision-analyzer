import type { SportType } from './enums';
import type { Size2D } from './media';
import type { TrackSummary } from './tracking';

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
