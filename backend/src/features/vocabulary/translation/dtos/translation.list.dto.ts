import { ApiProperty } from '@nestjs/swagger';

export class TranslationListDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  dictionaryId: number;

  @ApiProperty()
  wordId: number;

  @ApiProperty()
  meaningId: number;

  @ApiProperty()
  value: string;

  @ApiProperty()
  normalizedValue: string;

  @ApiProperty({ nullable: true })
  notes: string | null;

  @ApiProperty()
  position: number;
}
