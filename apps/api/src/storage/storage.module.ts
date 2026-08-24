import { Module } from '@nestjs/common';
import { StorageService } from './storage.service';
import { JsonStore } from './json-store.service';

@Module({
  providers: [StorageService, JsonStore],
  exports: [StorageService, JsonStore],
})
export class StorageModule {}
