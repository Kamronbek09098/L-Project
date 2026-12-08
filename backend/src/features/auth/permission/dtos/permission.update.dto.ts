import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class PermissionUpdateDto {
  @IsString()
  @MinLength(1)
  @MaxLength(32)
  @IsOptional()
  @ApiProperty({ required: false })
  resource?: string;

  @IsString()
  @MinLength(1)
  @MaxLength(32)
  @IsOptional()
  @ApiProperty({ required: false })
  action?: string;

  @IsString()
  @IsOptional()
  @ApiProperty({ required: false, nullable: true })
  description?: string | null;
}
