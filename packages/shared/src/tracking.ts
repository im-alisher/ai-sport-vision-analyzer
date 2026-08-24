import type { Keypoint, Point2D } from './media';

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
