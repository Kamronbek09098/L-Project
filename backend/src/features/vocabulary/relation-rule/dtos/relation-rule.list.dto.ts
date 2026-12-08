import { ApiProperty } from '@nestjs/swagger';
import { ThesaurusRelationType } from '../../entities/relation-rule.entity';

export class RelationRuleListDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  languageId: number;

  @ApiProperty()
  sourcePartOfSpeechId: number;

  @ApiProperty()
  targetPartOfSpeechId: number;

  @ApiProperty({ enum: ThesaurusRelationType })
  relationType: ThesaurusRelationType;
}
