import { IsInt, IsString, Min, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ExampleCreateDto {
  @IsInt()
  @Min(1)
  @ApiProperty()
  meaningId: number;

  @IsString()
  @MinLength(1)
  @ApiProperty()
  value: string;

  @IsString()
  @MinLength(1)
  @ApiProperty()
  usage: string;
}
