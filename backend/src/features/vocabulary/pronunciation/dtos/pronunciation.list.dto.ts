import { ApiProperty } from '@nestjs/swagger';

export class PronunciationListDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  wordId: number;

  @ApiProperty()
  categoryId: number;

  @ApiProperty()
  value: string;

  @ApiProperty({ nullable: true })
  audio: string | null;
}
