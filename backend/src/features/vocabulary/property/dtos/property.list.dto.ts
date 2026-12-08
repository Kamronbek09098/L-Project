import { ApiProperty } from '@nestjs/swagger';

export class PropertyListDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  categoryId: number;

  @ApiProperty()
  value: string;

  @ApiProperty({ nullable: true })
  description: string | null;

  @ApiProperty()
  position: number;
}
