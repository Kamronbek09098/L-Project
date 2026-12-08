import { IsOptional, IsString, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ExampleUpdateDto {
  @IsString()
  @MinLength(1)
  @IsOptional()
  @ApiProperty({ required: false })
  value?: string;

  @IsString()
  @MinLength(1)
  @IsOptional()
  @ApiProperty({ required: false })
  usage?: string;
}
