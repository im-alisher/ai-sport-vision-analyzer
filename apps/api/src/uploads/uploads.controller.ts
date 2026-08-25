import { Body, Controller, Post, UploadedFile, UseInterceptors } from '@nestjs/common';
import { UploadsService } from './uploads.service';
import { createVideoUploadInterceptor } from './uploads.constants';
import { CreateUploadFromUrlDto } from './dto/create-upload-from-url.dto';
import type { UploadMetadata } from '../common/interfaces/domain';

@Controller('uploads')
export class UploadsController {
  constructor(private readonly uploadsService: UploadsService) {}

  @Post()
  @UseInterceptors(createVideoUploadInterceptor())
  async upload(@UploadedFile() file?: Express.Multer.File): Promise<UploadMetadata> {
    return this.uploadsService.createFromMulterFile(file);
  }

  @Post('from-url')
  async createFromUrl(@Body() dto: CreateUploadFromUrlDto): Promise<UploadMetadata> {
    return this.uploadsService.createFromUrl(dto.url);
  }
}
