import { ApiProperty } from '@nestjs/swagger';

export class WordListListDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  categoryId: number;

  @ApiProperty()
  title: string;

  @ApiProperty({ nullable: true })
  description: string | null;

  @ApiProperty()
  wordCount: number;

  @ApiProperty()
  position: number;
}
