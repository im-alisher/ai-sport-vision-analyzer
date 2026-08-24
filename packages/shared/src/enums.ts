export const SPORT_TYPES = ['boxing', 'running', 'football'] as const;
export type SportType = (typeof SPORT_TYPES)[number];

export const JOB_STATUSES = ['queued', 'processing', 'completed', 'failed'] as const;
export type JobStatus = (typeof JOB_STATUSES)[number];

export const ACTIVE_JOB_STATUSES = ['queued', 'processing'] as const;

export const STAGE_KEYS = ['probe', 'detection', 'tracking', 'render', 'analytics'] as const;
export type StageKey = (typeof STAGE_KEYS)[number];

export type StageState = 'pending' | 'active' | 'done' | 'failed';
