import { IsInt, IsOptional, IsString, MaxLength, Min, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class PronunciationCreateDto {
  @IsInt()
  @Min(1)
  @ApiProperty()
  wordId: number;

  @IsInt()
  @Min(1)
  @ApiProperty()
  categoryId: number;

  @IsString()
  @MinLength(1)
  @MaxLength(100)
  @ApiProperty()
  value: string;

  @IsString()
  @MaxLength(100)
  @IsOptional()
  @ApiProperty({ required: false, nullable: true })
  audio?: string | null;
}
