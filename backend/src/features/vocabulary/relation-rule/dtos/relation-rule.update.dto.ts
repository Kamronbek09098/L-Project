import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsInt, IsOptional, Min } from 'class-validator';
import { ThesaurusRelationType } from '../../entities/relation-rule.entity';

export class RelationRuleUpdateDto {
  @IsInt()
  @Min(1)
  @IsOptional()
  @ApiProperty({ required: false })
  sourcePartOfSpeechId?: number;

  @IsInt()
  @Min(1)
  @IsOptional()
  @ApiProperty({ required: false })
  targetPartOfSpeechId?: number;

  @IsEnum(ThesaurusRelationType)
  @IsOptional()
  @ApiProperty({ required: false, enum: ThesaurusRelationType })
  relationType?: ThesaurusRelationType;
}
