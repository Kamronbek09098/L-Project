import { IsBoolean, IsInt, IsOptional, IsString, MaxLength, Min, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class DictionaryCreateDto {
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  @ApiProperty()
  title: string;

  @IsString()
  @IsOptional()
  @ApiProperty({ required: false, nullable: true })
  description?: string | null;

  @IsInt()
  @Min(1)
  @ApiProperty()
  sourceLanguageId: number;

  @IsInt()
  @Min(1)
  @ApiProperty()
  targetLanguageId: number;

  @IsBoolean()
  @IsOptional()
  @ApiProperty({ required: false, default: false })
  isActive?: boolean;
}
