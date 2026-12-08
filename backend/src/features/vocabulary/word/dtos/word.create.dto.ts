import { IsInt, IsString, MaxLength, Min, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class WordCreateDto {
  @IsInt()
  @Min(1)
  @ApiProperty()
  dictionaryId: number;

  @IsInt()
  @Min(1)
  @ApiProperty()
  partOfSpeechId: number;

  @IsString()
  @MinLength(1)
  @MaxLength(100)
  @ApiProperty()
  value: string;
}
