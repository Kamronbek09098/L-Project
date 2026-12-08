import { ApiProperty } from '@nestjs/swagger';

export class DomainListDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  languageId: number;

  @ApiProperty({ nullable: true })
  parentId: number | null;

  @ApiProperty()
  title: string;

  @ApiProperty({ nullable: true })
  description: string | null;

  @ApiProperty()
  position: number;
}
