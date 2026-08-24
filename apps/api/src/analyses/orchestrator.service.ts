import { Inject, Injectable, Logger } from '@nestjs/common';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import type {
  AnalysisResult,
  AnalysisRecord,
  StageKey,
  StageProgress,
} from '../common/interfaces/domain';
import { APP_CONFIG, type AppConfig } from '../config/app-config';
import { StorageService } from '../storage/storage.service';
import { AnalysesService } from './analyses.service';
import { VISION_STAGE_TO_STAGE, withStageState } from './analyses.constants';
import { VisionClient, type VisionJobStatus } from './vision-client.service';
import { UploadsService } from '../uploads/uploads.service';

const DEFAULT_OPTIONS = {
  confidence_threshold: 0.35,
  sample_every_n_frames: 1,
  trail_length: 45,
  trails_enabled: true,
  heatmap_enabled: true,
  skeleton_enabled: true,
};

@Injectable()
export class OrchestratorService {
  private readonly logger = new Logger(OrchestratorService.name);

  constructor(
    private readonly analyses: AnalysesService,
    private readonly vision: VisionClient,
    private readonly storage: StorageService,
    private readonly uploads: UploadsService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  start(record: AnalysisRecord): void {
    void this.execute(record.id).catch((error) => {
      this.logger.error(`Analysis ${record.id} crashed unexpectedly`, error as Error);
    });
  }

  private async execute(analysisId: string): Promise<void> {
    const record = await this.analyses.getRequired(analysisId);
    await this.storage.ensureDir(this.storage.analysisDir(analysisId));

    const started = withStageState(record.stages, 'probe', 'active');
    let current = await this.analyses.update(analysisId, {
      status: 'processing',
      startedAt: new Date().toISOString(),
      currentStage: 'probe',
      stages: started,
    });

    try {
      const upload = await this.uploads.getRequired(record.uploadId);
      const accepted = await this.vision.analyze({
        analysis_id: analysisId,
        sport: record.sport,
        video_path: path.resolve(upload.storedPath),
        output_dir: this.storage.analysisDir(analysisId),
        options: { ...DEFAULT_OPTIONS },
      });

      current = await this.analyses.update(analysisId, { visionJobId: accepted.job_id });

      const finalStatus = await this.pollUntilDone(current.id, current.visionJobId as string);
      if (finalStatus.status !== 'completed') {
        throw new Error(finalStatus.error || 'Vision job failed.');
      }

      const resultPath =
        finalStatus.result_path ??
        path.join(this.storage.analysisDir(analysisId), 'result.json');
      const raw = await fs.readFile(resultPath, 'utf8');
      const result = JSON.parse(raw) as AnalysisResult;

      await this.analyses.update(analysisId, {
        status: 'completed',
        progress: 100,
        currentStage: null,
        stages: record.stages.map((stage) => ({ ...stage, state: 'done' as const })),
        result,
        error: null,
        completedAt: new Date().toISOString(),
      });
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : 'Unknown processing error.';
      this.logger.warn(`Analysis ${analysisId} failed: ${message}`);
      await this.analyses.update(analysisId, {
        status: 'failed',
        error: message,
        completedAt: new Date().toISOString(),
        stages: markFailedStage(current),
      });
    }
  }

  private async pollUntilDone(
    analysisId: string,
    jobId: string,
  ): Promise<VisionJobStatus> {
    const deadline = Date.now() + this.config.jobTimeoutMs;
    const maxConsecutiveFailures = 8;
    let consecutiveFailures = 0;
    let lastStage: StageKey | null = null;

    while (Date.now() < deadline) {
      await sleep(this.config.pollIntervalMs);
      let job: VisionJobStatus;
      try {
        job = await this.vision.getJob(jobId);
        consecutiveFailures = 0;
      } catch (caught) {
        consecutiveFailures += 1;
        const message = caught instanceof Error ? caught.message : String(caught);
        if (consecutiveFailures >= maxConsecutiveFailures) {
          throw new Error(
            `Lost contact with the vision job (${message}). ` +
              'Was the vision service restarted or stopped while processing?',
          );
        }
        this.logger.warn(
          `Poll failed for ${jobId} (${consecutiveFailures}/${maxConsecutiveFailures}): ${message}`,
        );
        continue;
      }

      const stageKey = VISION_STAGE_TO_STAGE[job.stage ?? ''] ?? lastStage;
      lastStage = stageKey ?? lastStage;

      await this.applyProgress(analysisId, job, stageKey);

      if (job.status === 'completed' || job.status === 'failed') return job;
    }

    throw new Error('Analysis timed out. The vision service took too long to finish.');
  }

  private async applyProgress(
    analysisId: string,
    job: VisionJobStatus,
    stageKey: StageKey | null,
  ): Promise<void> {
    const record = await this.analyses.getRequired(analysisId);
    if (record.status === 'completed' || record.status === 'failed') return;

    let stages = record.stages.map((stage) => ({ ...stage }));
    if (stageKey) {
      stages = stages.map((stage) => {
        if (stage.key === stageKey && stage.state !== 'done') return { ...stage, state: 'active' };
        if (STAGE_ORDER[stage.key] < STAGE_ORDER[stageKey]) return { ...stage, state: 'done' };
        return stage;
      });
    }

    await this.analyses.update(analysisId, {
      progress: Math.max(0, Math.min(99, Math.round(job.progress))),
      currentStage: stageKey ?? record.currentStage,
      stages,
    });
  }
}

const STAGE_ORDER: Record<StageKey, number> = {
  probe: 0,
  detection: 1,
  tracking: 2,
  render: 3,
  analytics: 4,
};

function markFailedStage(record: AnalysisRecord): StageProgress[] {
  if (!record.currentStage) return record.stages;
  return withStageState(record.stages, record.currentStage, 'failed');
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
