import { Inject, Injectable } from '@nestjs/common';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { StorageService } from './storage.service';

@Injectable()
export class JsonStore {
  constructor(@Inject(StorageService) private readonly storage: StorageService) {}

  private filePath(collection: string): string {
    return path.join(this.storage.dbDir, `${collection}.json`);
  }

  async readCollection<T>(collection: string): Promise<Record<string, T>> {
    try {
      const raw = await fs.readFile(this.filePath(collection), 'utf8');
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, T>;
      }
      return {};
    } catch {
      return {};
    }
  }

  async writeCollection<T>(collection: string, data: Record<string, T>): Promise<void> {
    await this.storage.ensureDir(this.storage.dbDir);
    const target = this.filePath(collection);
    const temp = path.join(
      this.storage.dbDir,
      `.${collection}.${Date.now()}.${Math.random().toString(36).slice(2)}.tmp`,
    );
    await fs.writeFile(temp, JSON.stringify(data, null, 2), 'utf8');
    try {
      await fs.unlink(target);
    } catch {
      // target may not exist yet
    }
    await fs.rename(temp, target);
  }
}
