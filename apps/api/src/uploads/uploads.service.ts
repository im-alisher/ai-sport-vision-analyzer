import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import * as path from 'node:path';
import { StorageService } from '../storage/storage.service';
import { JsonStore } from '../storage/json-store.service';
import { resolveExtension } from './uploads.constants';
import type { UploadMetadata } from '../common/interfaces/domain';

export interface UploadRecord extends UploadMetadata {
  storedPath: string;
}

@Injectable()
export class UploadsService {
  constructor(
    private readonly storage: StorageService,
    private readonly jsonStore: JsonStore,
  ) {}

  async createFromMulterFile(file: Express.Multer.File | undefined): Promise<UploadMetadata> {
    if (!file) {
      throw new BadRequestException('No video file received. Attach it to the "video" form field.');
    }
    if (file.size <= 0) {
      throw new BadRequestException('The uploaded file is empty.');
    }

    const extension = resolveExtension(file.originalname, file.mimetype);
    if (!extension) {
      throw new BadRequestException(
        'Unsupported video format. Allowed: .mp4, .webm, .mov, .avi, .mkv',
      );
    }

    const id = randomUUID();
    const { storedPath, sizeBytes } = await this.storage.moveIntoUploadDir(
      id,
      extension,
      file.path,
    );

    const record: UploadRecord = {
      id,
      originalName: path.basename(file.originalname).slice(0, 180) || `upload${extension}`,
      extension,
      mimeType: file.mimetype || 'video/mp4',
      sizeBytes,
      url: this.storage.uploadUrl(id, extension),
      createdAt: new Date().toISOString(),
      storedPath,
    };

    await this.jsonStore.writeCollection<UploadRecord>('uploads', {
      ...(await this.jsonStore.readCollection<UploadRecord>('uploads')),
      [id]: record,
    });

    return this.toMetadata(record);
  }

  async findById(uploadId: string): Promise<UploadRecord | undefined> {
    const collection = await this.jsonStore.readCollection<UploadRecord>('uploads');
    return collection[uploadId];
  }

  async getRequired(uploadId: string): Promise<UploadRecord> {
    const record = await this.findById(uploadId);
    if (!record) {
      throw new NotFoundException(`Upload ${uploadId} was not found.`);
    }
    return record;
  }

  toMetadata(record: UploadRecord): UploadMetadata {
    return {
      id: record.id,
      originalName: record.originalName,
      extension: record.extension,
      mimeType: record.mimeType,
      sizeBytes: record.sizeBytes,
      url: record.url,
      createdAt: record.createdAt,
    };
  }
}
