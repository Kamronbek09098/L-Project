import { IsInt, IsOptional, IsString, MaxLength, Min, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class PartOfSpeechCreateDto {
  @IsInt()
  @Min(1)
  @ApiProperty()
  languageId: number;

  @IsString()
  @MinLength(1)
  @MaxLength(64)
  @ApiProperty()
  title: string;

  @IsString()
  @MaxLength(16)
  @IsOptional()
  @ApiProperty({ required: false, nullable: true })
  shortTitle?: string | null;

  @IsString()
  @IsOptional()
  @ApiProperty({ required: false, nullable: true })
  description?: string | null;

  @IsInt()
  @Min(1)
  @IsOptional()
  @ApiProperty({ required: false, default: 1 })
  position?: number;
}
