import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { APP_CONFIG } from '../config/app-config';

@Injectable()
export class StorageService implements OnModuleInit {
  readonly root: string;
  readonly uploadsDir: string;
  readonly analysesDir: string;
  readonly dbDir: string;

  constructor(@Inject(APP_CONFIG) config: { storageDir: string | null }) {
    this.root = config.storageDir
      ? path.resolve(config.storageDir)
      : path.resolve(process.cwd(), '..', '..', 'storage');
    this.uploadsDir = path.join(this.root, 'uploads');
    this.analysesDir = path.join(this.root, 'analyses');
    this.dbDir = path.join(this.root, 'db');
  }

  async onModuleInit(): Promise<void> {
    await fs.mkdir(this.uploadsDir, { recursive: true });
    await fs.mkdir(this.analysesDir, { recursive: true });
    await fs.mkdir(this.dbDir, { recursive: true });
  }

  uploadDir(uploadId: string): string {
    return path.join(this.uploadsDir, uploadId);
  }

  uploadFilePath(uploadId: string, extension: string): string {
    return path.join(this.uploadDir(uploadId), `source${extension}`);
  }

  uploadUrl(uploadId: string, extension: string): string {
    return `/storage/uploads/${uploadId}/source${extension}`;
  }

  analysisDir(analysisId: string): string {
    return path.join(this.analysesDir, analysisId);
  }

  async ensureDir(dir: string): Promise<void> {
    await fs.mkdir(dir, { recursive: true });
  }

  async moveIntoUploadDir(
    uploadId: string,
    extension: string,
    sourcePath: string,
  ): Promise<{ storedPath: string; sizeBytes: number }> {
    const dir = this.uploadDir(uploadId);
    await this.ensureDir(dir);
    const storedPath = this.uploadFilePath(uploadId, extension);
    await fs.copyFile(sourcePath, storedPath);
    await fs.rm(sourcePath, { force: true });
    const stat = await fs.stat(storedPath);
    return { storedPath, sizeBytes: stat.size };
  }
}
