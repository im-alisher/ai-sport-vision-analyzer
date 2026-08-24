import { Body, Controller, Get, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import type { AnalysisDetail, UploadMetadata } from '../common/interfaces/domain';
import { AnalysesService } from './analyses.service';
import { OrchestratorService } from './orchestrator.service';
import { CreateAnalysisDto } from './dto/create-analysis.dto';
import { UploadsService } from '../uploads/uploads.service';

@Controller('analyses')
export class AnalysesController {
  constructor(
    private readonly analyses: AnalysesService,
    private readonly orchestrator: OrchestratorService,
    private readonly uploads: UploadsService,
  ) {}

  @Post()
  async create(@Body() dto: CreateAnalysisDto): Promise<AnalysisDetail> {
    const record = await this.analyses.create({ uploadId: dto.uploadId, sport: dto.sport });
    this.orchestrator.start(record);
    return this.toDetail(record);
  }

  @Get(':id')
  async findOne(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ): Promise<AnalysisDetail> {
    const record = await this.analyses.getRequired(id);
    return this.toDetail(record);
  }

  private async toDetail(record: Awaited<ReturnType<AnalysesService['getRequired']>>): Promise<AnalysisDetail> {
    const uploadRecord = await this.uploads.findById(record.uploadId);
    const upload: UploadMetadata = uploadRecord
      ? this.uploads.toMetadata(uploadRecord)
      : {
          id: record.uploadId,
          originalName: '(upload no longer available)',
          extension: '',
          mimeType: 'video/mp4',
          sizeBytes: 0,
          url: '',
          createdAt: record.createdAt,
        };

    const completed = record.status === 'completed';
    const artifacts = record.result?.artifacts;
    const artifactUrl = (name: string | null | undefined, fallback: string): string | null => {
      if (!completed) return null;
      return `/storage/analyses/${record.id}/${artifacts && name ? name : fallback}`;
    };

    return {
      id: record.id,
      sport: record.sport,
      status: record.status,
      progress: record.progress,
      currentStage: record.currentStage,
      stages: record.stages,
      upload,
      result: record.result ?? null,
      error: record.error ?? null,
      processedVideoUrl: artifactUrl(artifacts?.processedVideo, 'processed.mp4'),
      heatmapUrl: artifactUrl(artifacts?.heatmap, 'heatmap.png'),
      thumbnailUrl: artifactUrl(artifacts?.thumbnail, 'thumbnail.jpg'),
      downloadUrl: `/api/v1/analyses/${record.id}/download`,
      createdAt: record.createdAt,
      startedAt: record.startedAt ?? null,
      completedAt: record.completedAt ?? null,
      updatedAt: record.updatedAt,
    };
  }
}
