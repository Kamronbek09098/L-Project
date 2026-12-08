import { ApiProperty } from '@nestjs/swagger';

export class ExampleListDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  meaningId: number;

  @ApiProperty()
  value: string;

  @ApiProperty()
  usage: string;
}
