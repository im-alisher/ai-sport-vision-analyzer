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

export const SKELETON_DEFINITION_COCO17 = 'coco17';
