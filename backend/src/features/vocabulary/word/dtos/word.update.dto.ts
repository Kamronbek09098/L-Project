import { IsInt, IsOptional, IsString, MaxLength, Min, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class WordUpdateDto {
  @IsInt()
  @Min(1)
  @IsOptional()
  @ApiProperty({ required: false })
  partOfSpeechId?: number;

  @IsString()
  @MinLength(1)
  @MaxLength(100)
  @IsOptional()
  @ApiProperty({ required: false })
  value?: string;
}
