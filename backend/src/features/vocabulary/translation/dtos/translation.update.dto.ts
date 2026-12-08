import { IsInt, IsOptional, IsString, MaxLength, Min, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class TranslationUpdateDto {
  @IsString()
  @MinLength(1)
  @MaxLength(100)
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
  @ApiProperty({ required: false, default: 1 })
  position?: number;
}
