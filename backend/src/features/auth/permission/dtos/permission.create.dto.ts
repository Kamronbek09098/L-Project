import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class PermissionCreateDto {
  @IsString()
  @MinLength(1)
  @MaxLength(32)
  @ApiProperty()
  resource: string;

  @IsString()
  @MinLength(1)
  @MaxLength(32)
  @ApiProperty()
  action: string;

  @IsString()
  @IsOptional()
  @ApiProperty({ required: false, nullable: true })
  description?: string | null;
}
