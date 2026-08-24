import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { Injectable, NotFoundException } from '@nestjs/common';
import type { AnalysisRecord, AnalysisResult } from '../common/interfaces/domain';
import { StorageService } from '../storage/storage.service';

function csvCell(value: unknown): string {
  const text = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

function toCsv(header: string[], rows: unknown[][]): string {
  const lines = [header.join(',')];
  for (const row of rows) {
    lines.push(row.map(csvCell).join(','));
  }
  return `${lines.join('\r\n')}\r\n`;
}

@Injectable()
export class ExportService {
  constructor(private readonly storage: StorageService) {}

  processedVideoPath(record: AnalysisRecord): string {
    return path.join(
      this.storage.analysisDir(record.id),
      record.result?.artifacts.processedVideo ?? 'processed.mp4',
    );
  }

  async assertProcessedVideo(record: AnalysisRecord): Promise<string> {
    const filePath = this.processedVideoPath(record);
    try {
      await fs.access(filePath);
    } catch {
      throw new NotFoundException('The processed video for this analysis is not available.');
    }
    return filePath;
  }

  metricsCsv(record: AnalysisRecord): string {
    const result = record.result;
    if (!result) {
      throw new NotFoundException('This analysis has not completed yet.');
    }

    const movement = result.analytics.movement;
    const activity = result.analytics.activity;
    const position = result.analytics.position;
    const boxing =
      record.sport === 'boxing' ? result.analytics.sportSpecific.boxing ?? null : null;

    return toCsv(
      [
        'analysis_id',
        'sport',
        'created_at',
        'duration_seconds',
        'frame_count',
        'fps',
        'width_px',
        'height_px',
        'players_tracked',
        'distance_px',
        'avg_speed_px_per_s',
        'peak_speed_px_per_s',
        'moving_samples_ratio',
        'direction_changes',
        'activity_score',
        'activity_level',
        'turn_rate_per_s',
        'coverage_ratio',
        'centroid_x',
        'centroid_y',
        'quadrant_top_left',
        'quadrant_top_right',
        'quadrant_bottom_left',
        'quadrant_bottom_right',
        'boxing_lateral_ratio',
        'boxing_center_control',
        'boxing_bursts',
      ],
      [
        [
          record.id,
          record.sport,
          record.createdAt,
          result.video.durationSeconds,
          result.video.frameCount,
          result.video.fps,
          result.video.resolution.width,
          result.video.resolution.height,
          result.tracking.totalTracks,
          movement.distancePixels,
          movement.averageSpeedPixelsPerSecond,
          movement.peakSpeedPixelsPerSecond,
          movement.movingSamplesRatio,
          movement.directionChanges,
          activity.score,
          activity.level,
          activity.turnRatePerSecond,
          position.coverageRatio,
          position.centroidNormalized.x,
          position.centroidNormalized.y,
          position.quadrants.topLeft,
          position.quadrants.topRight,
          position.quadrants.bottomLeft,
          position.quadrants.bottomRight,
          boxing?.lateralMovementRatio ?? '',
          boxing?.centerControlScore ?? '',
          boxing?.burstCount ?? '',
        ],
      ],
    );
  }

  tracksCsv(record: AnalysisRecord): string {
    const result: AnalysisResult | null = record.result;
    if (!result) {
      throw new NotFoundException('This analysis has not completed yet.');
    }

    const rows: unknown[][] = [];
    for (const track of result.tracking.tracks) {
      for (const sample of track.samples) {
        rows.push([
          track.trackId,
          track.label,
          track.firstFrame,
          track.lastFrame,
          track.sampleCount,
          sample.frame,
          sample.timestamp,
          sample.position.x,
          sample.position.y,
        ]);
      }
    }

    return toCsv(
      [
        'track_id',
        'label',
        'first_frame',
        'last_frame',
        'sample_count',
        'frame',
        'timestamp_seconds',
        'x_px',
        'y_px',
      ],
      rows,
    );
  }
}
