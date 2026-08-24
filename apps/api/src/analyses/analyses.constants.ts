import {
  ACTIVE_JOB_STATUSES,
  ANALYSIS_STAGE_LABELS,
  STAGE_KEYS,
  type StageKey,
  type StageProgress,
} from '../common/interfaces/domain';

export const ANALYSIS_COLLECTION = 'analyses';

export const VISION_STAGE_TO_STAGE: Record<string, StageKey> = {
  probe: 'probe',
  detect: 'detection',
  track: 'tracking',
  render: 'render',
  analytics: 'analytics',
};

export function initialStages(): StageProgress[] {
  return STAGE_KEYS.map((key) => ({
    key,
    label: ANALYSIS_STAGE_LABELS[key],
    state: 'pending' as const,
  }));
}

export function withStageState(
  stages: StageProgress[],
  key: StageKey,
  state: StageProgress['state'],
): StageProgress[] {
  return stages.map((stage) => (stage.key === key ? { ...stage, state } : stage));
}

export function isJobActive(status: string): boolean {
  return (ACTIVE_JOB_STATUSES as readonly string[]).includes(status);
}
