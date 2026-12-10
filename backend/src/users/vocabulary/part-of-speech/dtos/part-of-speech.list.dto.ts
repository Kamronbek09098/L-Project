import { ApiProperty } from '@nestjs/swagger';

export class PartOfSpeechListDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  languageId: number;

  @ApiProperty()
  title: string;

  @ApiProperty({ nullable: true })
  shortTitle: string | null;

  @ApiProperty({ nullable: true })
  description: string | null;

  @ApiProperty()
  position: number;
}
