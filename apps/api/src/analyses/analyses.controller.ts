import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Header,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import type {
  AnalysisDetail,
  AnalysisRecord,
  AnalysisSummary,
  Paginated,
  UploadMetadata,
} from '../common/interfaces/domain';
import { AnalysesService } from './analyses.service';
import { ExportService } from './export.service';
import { OrchestratorService } from './orchestrator.service';
import { CreateAnalysisDto } from './dto/create-analysis.dto';
import { ListAnalysesDto } from './dto/list-analyses.dto';
import { UploadsService } from '../uploads/uploads.service';

const uuidV4 = new ParseUUIDPipe({ version: '4' });

function attachmentFilename(name: string): string {
  return `attachment; filename="${name.replace(/[^\w.-]+/g, '_')}"`;
}

@Controller('analyses')
export class AnalysesController {
  constructor(
    private readonly analyses: AnalysesService,
    private readonly orchestrator: OrchestratorService,
    private readonly uploads: UploadsService,
    private readonly exports: ExportService,
  ) {}

  @Get()
  async list(@Query() query: ListAnalysesDto): Promise<Paginated<AnalysisSummary>> {
    const { records, page, pageSize, total, totalPages } = await this.analyses.list(query);
    return {
      items: records.map((record) => this.toSummary(record)),
      page,
      pageSize,
      total,
      totalPages,
    };
  }

  @Post()
  async create(@Body() dto: CreateAnalysisDto): Promise<AnalysisDetail> {
    const record = await this.analyses.create({ uploadId: dto.uploadId, sport: dto.sport });
    this.orchestrator.start(record);
    return this.toDetail(record);
  }

  @Get(':id')
  async findOne(
    @Param('id', uuidV4) id: string,
  ): Promise<AnalysisDetail> {
    const record = await this.analyses.getRequired(id);
    return this.toDetail(record);
  }

  @Get(':id/download')
  async downloadVideo(@Param('id', uuidV4) id: string, @Res() res: Response): Promise<void> {
    const record = await this.requireCompleted(id);
    const filePath = await this.exports.assertProcessedVideo(record);
    res.setHeader('Content-Type', 'video/mp4');
    res.setHeader(
      'Content-Disposition',
      attachmentFilename(`analysis-${record.id.slice(0, 8)}-annotated.mp4`),
    );
    res.sendFile(filePath);
  }

  @Get(':id/export/result.json')
  @Header('Content-Type', 'application/json; charset=utf-8')
  async exportResultJson(@Param('id', uuidV4) id: string, @Res() res: Response): Promise<void> {
    const record = await this.requireCompleted(id);
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      attachmentFilename(`analysis-${record.id.slice(0, 8)}-result.json`),
    );
    res.send(
      JSON.stringify(
        {
          analysisId: record.id,
          sport: record.sport,
          createdAt: record.createdAt,
          completedAt: record.completedAt,
          result: record.result,
        },
        null,
        2,
      ),
    );
  }

  @Get(':id/export/metrics.csv')
  async exportMetricsCsv(@Param('id', uuidV4) id: string, @Res() res: Response): Promise<void> {
    const record = await this.requireCompleted(id);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      attachmentFilename(`analysis-${record.id.slice(0, 8)}-metrics.csv`),
    );
    res.send(this.exports.metricsCsv(record));
  }

  @Get(':id/export/tracks.csv')
  async exportTracksCsv(@Param('id', uuidV4) id: string, @Res() res: Response): Promise<void> {
    const record = await this.requireCompleted(id);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      attachmentFilename(`analysis-${record.id.slice(0, 8)}-tracks.csv`),
    );
    res.send(this.exports.tracksCsv(record));
  }

  private toSummary(record: AnalysisRecord): AnalysisSummary {
    const completed = record.status === 'completed';
    const result = record.result;
    const thumbnail = result?.artifacts.thumbnail;

    return {
      id: record.id,
      sport: record.sport,
      status: record.status,
      progress: record.progress,
      createdAt: record.createdAt,
      completedAt: record.completedAt ?? null,
      durationSeconds: completed && result ? result.video.durationSeconds : null,
      activityScore: completed && result ? result.analytics.activity.score : null,
      playersDetected: completed && result ? result.tracking.totalTracks : null,
      thumbnailUrl:
        completed && result
          ? `/storage/analyses/${record.id}/${thumbnail ?? 'thumbnail.jpg'}`
          : null,
    };
  }

  private async requireCompleted(id: string): Promise<AnalysisRecord> {
    const record = await this.analyses.getRequired(id);
    if (record.status !== 'completed' || !record.result) {
      throw new BadRequestException('This analysis has not finished processing yet.');
    }
    return record;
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
    const baseUrl = `/api/v1/analyses/${record.id}`;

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
      downloadUrl: `${baseUrl}/download`,
      exportLinks: completed
        ? {
            resultJson: `${baseUrl}/export/result.json`,
            metricsCsv: `${baseUrl}/export/metrics.csv`,
            tracksCsv: `${baseUrl}/export/tracks.csv`,
          }
        : null,
      createdAt: record.createdAt,
      startedAt: record.startedAt ?? null,
      completedAt: record.completedAt ?? null,
      updatedAt: record.updatedAt,
    };
  }
}
