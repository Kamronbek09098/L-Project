import { ApiProperty } from '@nestjs/swagger';

export class WordListCategoryListDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  userId: number;

  @ApiProperty()
  dictionaryId: number;

  @ApiProperty({ nullable: true })
  parentId: number | null;

  @ApiProperty()
  title: string;

  @ApiProperty({ nullable: true })
  description: string | null;

  @ApiProperty()
  listCount: number;

  @ApiProperty()
  wordCount: number;

  @ApiProperty()
  position: number;
}
