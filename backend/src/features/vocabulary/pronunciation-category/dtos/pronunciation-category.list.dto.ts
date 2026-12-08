import { ApiProperty } from '@nestjs/swagger';

export class PronunciationCategoryListDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  languageId: number;

  @ApiProperty()
  title: string;

  @ApiProperty({ nullable: true })
  description: string | null;

  @ApiProperty()
  position: number;
}
