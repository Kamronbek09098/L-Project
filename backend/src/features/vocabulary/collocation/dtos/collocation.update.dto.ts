import { IsInt, IsOptional, IsString, MaxLength, Min, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CollocationUpdateDto {
  @IsString()
  @MinLength(1)
  @MaxLength(256)
  @IsOptional()
  @ApiProperty({ required: false })
  value?: string;

  @IsString()
  @IsOptional()
  @ApiProperty({ required: false, nullable: true })
  notes?: string | null;

  @IsInt()
  @Min(1)
  @IsOptional()
  @ApiProperty({ required: false })
  position?: number;
}
