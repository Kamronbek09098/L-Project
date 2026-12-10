import { ApiProperty } from '@nestjs/swagger';
import { LearningStatus } from '../../entities/user-word-progress.entity.js';

export class WordProgressListDto {
  @ApiProperty()
  wordId: number;

  @ApiProperty()
  value: string;

  @ApiProperty()
  dictionaryId: number;

  @ApiProperty({ enum: LearningStatus })
  status: LearningStatus;
}

export class WordProgressStatsDto {
  @ApiProperty()
  new: number;

  @ApiProperty()
  learning: number;

  @ApiProperty()
  mastered: number;

  @ApiProperty()
  total: number;
}
