import { IsInt, IsOptional, IsString, MaxLength, Min, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class PronunciationUpdateDto {
  @IsInt()
  @Min(1)
  @IsOptional()
  @ApiProperty({ required: false })
  categoryId?: number;

  @IsString()
  @MinLength(1)
  @MaxLength(100)
  @IsOptional()
  @ApiProperty({ required: false })
  value?: string;

  @IsString()
  @MaxLength(100)
  @IsOptional()
  @ApiProperty({ required: false, nullable: true })
  audio?: string | null;
}
