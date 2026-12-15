import { IsEnum, IsInt, IsOptional, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { LearningStatus } from '../../entities/user-word-progress.entity.js';

export class WordProgressFilterDto {
  @IsEnum(LearningStatus)
  @IsOptional()
  @ApiProperty({ required: false, enum: LearningStatus })
  status?: LearningStatus;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  @ApiProperty({ required: false })
  dictionaryId?: number;
}
