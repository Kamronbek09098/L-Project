import { ApiProperty } from '@nestjs/swagger';

export class DictionaryListDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  title: string;

  @ApiProperty({ nullable: true })
  description: string | null;

  @ApiProperty()
  sourceLanguageId: number;

  @ApiProperty()
  targetLanguageId: number;

  @ApiProperty()
  wordCount: number;

  @ApiProperty()
  isActive: boolean;
}
