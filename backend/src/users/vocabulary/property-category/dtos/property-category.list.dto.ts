import { ApiProperty } from '@nestjs/swagger';

export class PropertyCategoryListDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  languageId: number;

  @ApiProperty()
  title: string;

  @ApiProperty({ nullable: true })
  description: string | null;

  @ApiProperty()
  isMutuallyExclusive: boolean;

  @ApiProperty()
  position: number;
}
