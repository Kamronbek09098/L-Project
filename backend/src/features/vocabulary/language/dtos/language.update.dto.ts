import { IsBoolean, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class LanguageUpdateDto {
  @IsString()
  @MinLength(1)
  @MaxLength(64)
  @IsOptional()
  @ApiProperty({ required: false })
  title?: string;

  @IsString()
  @MinLength(1)
  @MaxLength(64)
  @IsOptional()
  @ApiProperty({ required: false })
  nativeTitle?: string;

  @IsString()
  @MinLength(1)
  @MaxLength(8)
  @IsOptional()
  @ApiProperty({ required: false })
  shortCode?: string;

  @IsBoolean()
  @IsOptional()
  @ApiProperty({ required: false, default: false })
  isRtl?: boolean;
}
