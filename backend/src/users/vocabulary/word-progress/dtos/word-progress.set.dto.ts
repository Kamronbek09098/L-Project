import { IsEnum, IsInt, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { LearningStatus } from '../../entities/user-word-progress.entity.js';

export class WordProgressSetDto {
  @IsInt()
  @Min(1)
  @ApiProperty()
  wordId: number;

  @IsEnum(LearningStatus)
  @ApiProperty({ enum: LearningStatus })
  status: LearningStatus;
}
