import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';
import { SPORT_TYPES, JOB_STATUSES } from '../../common/interfaces/domain';

export class ListAnalysesDto {
  @IsOptional()
  @IsIn(SPORT_TYPES as unknown as string[])
  sport?: string;

  @IsOptional()
  @IsIn(JOB_STATUSES as unknown as string[])
  status?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  pageSize?: number;
}
