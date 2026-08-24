import { IsIn, IsUUID } from 'class-validator';
import { SPORT_TYPES } from '../../common/interfaces/domain';

export class CreateAnalysisDto {
  @IsUUID()
  uploadId!: string;

  @IsIn(SPORT_TYPES as unknown as string[])
  sport!: string;
}
