import { ApiProperty } from '@nestjs/swagger';

export class WordListDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  dictionaryId: number;

  @ApiProperty()
  partOfSpeechId: number;

  @ApiProperty()
  value: string;

  @ApiProperty()
  normalizedValue: string;
}
