import { IsInt, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class CollocationFilterDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @ApiProperty()
  meaningId: number;
}
