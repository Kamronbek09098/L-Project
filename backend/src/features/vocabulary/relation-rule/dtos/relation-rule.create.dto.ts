import { IsEnum, IsInt, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { ThesaurusRelationType } from '../../entities/relation-rule.entity';

export class RelationRuleCreateDto {
  @IsInt()
  @Min(1)
  @ApiProperty()
  languageId: number;

  @IsInt()
  @Min(1)
  @ApiProperty()
  sourcePartOfSpeechId: number;

  @IsInt()
  @Min(1)
  @ApiProperty()
  targetPartOfSpeechId: number;

  @IsEnum(ThesaurusRelationType)
  @ApiProperty({ enum: ThesaurusRelationType })
  relationType: ThesaurusRelationType;
}
