import { IsEnum, IsInt, IsOptional, IsString, MaxLength, Min, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { CefrLevel } from '../../entities/meaning.entity';

export class MeaningUpdateDto {
  @IsString()
  @MaxLength(100)
  @IsOptional()
  @ApiProperty({ required: false, nullable: true })
  shortValue?: string | null;

  @IsString()
  @MinLength(1)
  @IsOptional()
  @ApiProperty({ required: false })
  value?: string;

  @IsString()
  @IsOptional()
  @ApiProperty({ required: false, nullable: true })
  notes?: string | null;

  @IsEnum(CefrLevel)
  @IsOptional()
  @ApiProperty({ required: false, nullable: true, enum: CefrLevel })
  cefrLevel?: CefrLevel | null;

  @IsInt()
  @Min(1)
  @IsOptional()
  @ApiProperty({ required: false, default: 1 })
  position?: number;
}
