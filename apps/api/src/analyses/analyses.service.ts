import { HttpException, Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { JsonStore } from '../storage/json-store.service';
import {
  ACTIVE_JOB_STATUSES,
  type AnalysisRecord,
} from '../common/interfaces/domain';
import { ANALYSIS_COLLECTION, initialStages } from './analyses.constants';

export interface CreateAnalysisInput {
  uploadId: string;
  sport: string;
}

@Injectable()
export class AnalysesService {
  constructor(private readonly jsonStore: JsonStore) {}

  async create(input: CreateAnalysisInput): Promise<AnalysisRecord> {
    const existing = await this.findActiveByUpload(input.uploadId);
    if (existing) {
      throw new HttpException(
        {
          statusCode: 409,
          message: 'An active analysis already exists for this upload.',
          error: 'Conflict',
          existingId: existing.id,
        },
        409,
      );
    }

    const now = new Date().toISOString();
    const record: AnalysisRecord = {
      id: randomUUID(),
      uploadId: input.uploadId,
      sport: input.sport as AnalysisRecord['sport'],
      status: 'queued',
      progress: 0,
      currentStage: null,
      stages: initialStages(),
      visionJobId: null,
      result: null,
      error: null,
      createdAt: now,
      startedAt: null,
      completedAt: null,
      updatedAt: now,
    };

    return this.save(record);
  }

  async findById(id: string): Promise<AnalysisRecord | undefined> {
    const collection = await this.jsonStore.readCollection<AnalysisRecord>(ANALYSIS_COLLECTION);
    return collection[id];
  }

  async list(params: {
    sport?: string;
    status?: string;
    page?: number;
    pageSize?: number;
  }): Promise<{
    records: AnalysisRecord[];
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  }> {
    const collection = await this.jsonStore.readCollection<AnalysisRecord>(ANALYSIS_COLLECTION);
    const all = Object.values(collection).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const filtered = all.filter(
      (record) =>
        (!params.sport || record.sport === params.sport) &&
        (!params.status || record.status === params.status),
    );

    const page = Math.max(1, params.page ?? 1);
    const pageSize = Math.min(50, Math.max(1, params.pageSize ?? 12));
    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const start = (page - 1) * pageSize;

    return {
      records: filtered.slice(start, start + pageSize),
      page,
      pageSize,
      total,
      totalPages,
    };
  }

  async getRequired(id: string): Promise<AnalysisRecord> {
    const record = await this.findById(id);
    if (!record) {
      throw new NotFoundException(`Analysis ${id} was not found.`);
    }
    return record;
  }

  async findActiveByUpload(uploadId: string): Promise<AnalysisRecord | undefined> {
    const collection = await this.jsonStore.readCollection<AnalysisRecord>(ANALYSIS_COLLECTION);
    return Object.values(collection).find(
      (record) =>
        record.uploadId === uploadId && (ACTIVE_JOB_STATUSES as readonly string[]).includes(record.status),
    );
  }

  async update(id: string, patch: Partial<AnalysisRecord>): Promise<AnalysisRecord> {
    const collection = await this.jsonStore.readCollection<AnalysisRecord>(ANALYSIS_COLLECTION);
    const current = collection[id];
    if (!current) {
      throw new NotFoundException(`Analysis ${id} was not found.`);
    }
    const next: AnalysisRecord = { ...current, ...patch, updatedAt: new Date().toISOString() };
    collection[id] = next;
    await this.jsonStore.writeCollection(ANALYSIS_COLLECTION, collection);
    return next;
  }

  private async save(record: AnalysisRecord): Promise<AnalysisRecord> {
    const collection = await this.jsonStore.readCollection<AnalysisRecord>(ANALYSIS_COLLECTION);
    collection[record.id] = record;
    await this.jsonStore.writeCollection(ANALYSIS_COLLECTION, collection);
    return record;
  }
}
