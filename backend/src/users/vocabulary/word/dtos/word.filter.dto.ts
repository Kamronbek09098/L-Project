import { IsBoolean, IsIn, IsInt, IsOptional, IsString, Length, Max, MaxLength, Min } from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class WordFilterDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  @ApiProperty({ required: false })
  dictionaryId?: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  @ApiProperty({ required: false })
  sourceLanguageId?: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  @ApiProperty({ required: false })
  targetLanguageId?: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  @ApiProperty({ required: false })
  partOfSpeechId?: number;

  @IsString()
  @Length(1, 1)
  @IsOptional()
  @ApiProperty({ required: false, description: 'Birinchi harf' })
  letter?: string;

  @IsIn(['A1', 'A2', 'B1', 'B2', 'C1', 'C2'])
  @IsOptional()
  @ApiProperty({ required: false, description: 'CEFR darajasi' })
  level?: string;

  @Type(() => Number)
  @IsIn([1, 2])
  @IsOptional()
  @ApiProperty({ required: false, description: 'Essential kitobi' })
  book?: number;

  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  @IsOptional()
  @ApiProperty({ required: false })
  hasExamples?: boolean;

  @IsString()
  @MaxLength(100)
  @IsOptional()
  @ApiProperty({ required: false })
  search?: string;

  @IsIn(['word', 'translation'])
  @IsOptional()
  @ApiProperty({ required: false, enum: ['word', 'translation'], default: 'word' })
  searchIn?: 'word' | 'translation';

  @IsIn(['az', 'za', 'new', 'old', 'short', 'long'])
  @IsOptional()
  @ApiProperty({ required: false, enum: ['az', 'za', 'new', 'old', 'short', 'long'], default: 'az' })
  sort?: 'az' | 'za' | 'new' | 'old' | 'short' | 'long';

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  @ApiProperty({ required: false, default: 1 })
  page?: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  @IsOptional()
  @ApiProperty({ required: false, default: 50 })
  limit?: number;
}
