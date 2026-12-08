import { IsBoolean, IsInt, IsOptional, IsString, MaxLength, Min, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class PropertyCategoryUpdateDto {
  @IsString()
  @MinLength(1)
  @MaxLength(64)
  @IsOptional()
  @ApiProperty({ required: false })
  title?: string;

  @IsString()
  @IsOptional()
  @ApiProperty({ required: false, nullable: true })
  description?: string | null;

  @IsBoolean()
  @IsOptional()
  @ApiProperty({ required: false, default: false })
  isMutuallyExclusive?: boolean;

  @IsInt()
  @Min(1)
  @IsOptional()
  @ApiProperty({ required: false, default: 1 })
  position?: number;
}
