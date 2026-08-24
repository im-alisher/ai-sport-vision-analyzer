import { Module } from '@nestjs/common';
import { HealthController } from './health/health.controller';
import { APP_CONFIG } from './config/app-config';
import { loadAppConfig } from './config/app-config';
import { StorageModule } from './storage/storage.module';
import { UploadsModule } from './uploads/uploads.module';
import { AnalysesModule } from './analyses/analyses.module';

@Module({
  imports: [StorageModule, UploadsModule, AnalysesModule],
  controllers: [HealthController],
  providers: [{ provide: APP_CONFIG, useFactory: loadAppConfig }],
})
export class AppModule {}
