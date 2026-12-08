import { IsBoolean, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class LanguageCreateDto {
  @IsString()
  @MinLength(1)
  @MaxLength(64)
  @ApiProperty()
  title: string;

  @IsString()
  @MinLength(1)
  @MaxLength(64)
  @ApiProperty()
  nativeTitle: string;

  @IsString()
  @MinLength(1)
  @MaxLength(8)
  @ApiProperty()
  shortCode: string;

  @IsBoolean()
  @IsOptional()
  @ApiProperty({ required: false, default: false })
  isRtl?: boolean;
}
