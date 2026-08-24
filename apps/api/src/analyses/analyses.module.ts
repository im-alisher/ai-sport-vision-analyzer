import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { StorageModule } from '../storage/storage.module';
import { UploadsModule } from '../uploads/uploads.module';
import { AnalysesController } from './analyses.controller';
import { AnalysesService } from './analyses.service';
import { ExportService } from './export.service';
import { OrchestratorService } from './orchestrator.service';
import { VisionClient } from './vision-client.service';

@Module({
  imports: [HttpModule, StorageModule, UploadsModule],
  controllers: [AnalysesController],
  providers: [AnalysesService, ExportService, OrchestratorService, VisionClient],
  exports: [AnalysesService],
})
export class AnalysesModule {}
