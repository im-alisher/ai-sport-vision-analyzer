import { Inject, Injectable } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import type { SportType } from '../common/interfaces/domain';
import { APP_CONFIG, type AppConfig } from '../config/app-config';

export interface VisionAnalyzeOptions {
  confidence_threshold: number;
  sample_every_n_frames: number;
  trail_length: number;
  trails_enabled: boolean;
  heatmap_enabled: boolean;
  skeleton_enabled: boolean;
}

export interface VisionAnalyzeRequest {
  analysis_id: string;
  sport: SportType;
  video_path: string;
  output_dir: string;
  options: VisionAnalyzeOptions;
}

export interface VisionJobAccepted {
  job_id: string;
  status: string;
}

export interface VisionJobStatus {
  job_id: string;
  status: 'queued' | 'running' | 'completed' | 'failed';
  progress: number;
  stage?: string | null;
  error?: string | null;
  result_path?: string | null;
  artifacts?: Record<string, string>;
}

@Injectable()
export class VisionClient {
  constructor(
    private readonly http: HttpService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  async analyze(payload: VisionAnalyzeRequest): Promise<VisionJobAccepted> {
    return this.request<VisionJobAccepted>({
      method: 'POST',
      url: `${this.config.visionBaseUrl}/analyze`,
      data: payload,
      timeout: 15000,
    });
  }

  async getJob(jobId: string): Promise<VisionJobStatus> {
    return this.request<VisionJobStatus>({
      method: 'GET',
      url: `${this.config.visionBaseUrl}/jobs/${jobId}`,
      timeout: 10000,
    });
  }

  private async request<T>(config: {
    method: 'GET' | 'POST';
    url: string;
    data?: unknown;
    timeout: number;
  }): Promise<T> {
    try {
      const response = await firstValueFrom(this.http.request<T>(config));
      return response.data;
    } catch (caught) {
      throw this.normalizeError(caught);
    }
  }

  private normalizeError(caught: unknown): Error {
    const axiosError = caught as {
      code?: string;
      message?: string;
      response?: { status?: number; data?: { detail?: string; message?: string } };
    };

    if (axiosError?.code === 'ECONNREFUSED' || axiosError?.code === 'ENOTFOUND') {
      return new Error(
        `Vision service is unreachable at ${this.config.visionBaseUrl}. ` +
          'Start it with: uvicorn app.main:app --port 8000 (inside services/vision).',
      );
    }
    const detail = axiosError?.response?.data?.detail ?? axiosError?.response?.data?.message;
    if (detail) return new Error(String(detail));
    if (axiosError?.message) return new Error(`Vision service error: ${axiosError.message}`);
    return new Error('Unknown vision service error.');
  }
}
