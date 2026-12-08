import { IsInt, IsOptional, IsString, MaxLength, Min, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class TranslationCreateDto {
  @IsInt()
  @Min(1)
  @ApiProperty()
  meaningId: number;

  @IsString()
  @MinLength(1)
  @MaxLength(100)
  @ApiProperty()
  value: string;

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
