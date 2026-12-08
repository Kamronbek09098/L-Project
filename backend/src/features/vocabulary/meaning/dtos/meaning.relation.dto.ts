import { IsEnum, IsInt, Min } from 'class-validator';
import { ThesaurusRelationType } from '../../entities/relation-rule.entity';
import { ApiProperty } from '@nestjs/swagger';

export class MeaningRelationDto {
  @IsInt()
  @Min(1)
  @ApiProperty()
  targetMeaningId: number;

  @IsEnum(ThesaurusRelationType)
  @ApiProperty({ enum: ThesaurusRelationType })
  relationType: ThesaurusRelationType;
}
