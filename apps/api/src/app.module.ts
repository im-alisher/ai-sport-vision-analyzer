import { Module } from '@nestjs/common';
import { HealthController } from './health/health.controller';
import { ConfigModule } from './config/config.module';
import { StorageModule } from './storage/storage.module';
import { UploadsModule } from './uploads/uploads.module';
import { AnalysesModule } from './analyses/analyses.module';

@Module({
  imports: [ConfigModule, StorageModule, UploadsModule, AnalysesModule],
  controllers: [HealthController],
})
export class AppModule {}
