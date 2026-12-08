import { ApiProperty } from '@nestjs/swagger';

export class CollocationListDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  meaningId: number;

  @ApiProperty()
  value: string;

  @ApiProperty({ nullable: true })
  notes: string | null;

  @ApiProperty()
  position: number;
}
