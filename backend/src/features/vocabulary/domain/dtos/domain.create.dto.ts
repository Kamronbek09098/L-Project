import { IsInt, IsOptional, IsString, MaxLength, Min, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class DomainCreateDto {
  @IsInt()
  @Min(1)
  @ApiProperty()
  languageId: number;

  @IsInt()
  @Min(1)
  @IsOptional()
  @ApiProperty({ required: false, nullable: true })
  parentId?: number | null;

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
  @IsOptional()
  @ApiProperty({ required: false, default: 1 })
  position?: number;
}
