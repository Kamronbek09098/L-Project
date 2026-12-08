import { IsDateString, IsEnum, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Gender } from '../../entities/user.entity';

export class UserUpdateDto {
  @IsString()
  @MinLength(3)
  @MaxLength(64)
  @IsOptional()
  @ApiProperty({ required: false })
  username?: string;

  @IsString()
  @MinLength(1)
  @MaxLength(32)
  @IsOptional()
  @ApiProperty({ required: false })
  firstName?: string;

  @IsString()
  @MinLength(1)
  @MaxLength(32)
  @IsOptional()
  @ApiProperty({ required: false })
  lastName?: string;

  @IsString()
  @MaxLength(100)
  @IsOptional()
  @ApiProperty({ required: false, nullable: true })
  profileImage?: string | null;

  @IsEnum(Gender)
  @IsOptional()
  @ApiProperty({ required: false, enum: Gender })
  gender?: Gender;

  @IsDateString({ strict: true })
  @IsOptional()
  @ApiProperty({ required: false })
  birthDate?: string;

  @IsString()
  @MinLength(6)
  @MaxLength(100)
  @IsOptional()
  @ApiProperty({ required: false })
  password?: string;

  @IsString()
  @Matches(/^\+?[0-9]{7,15}$/)
  @IsOptional()
  @ApiProperty({ required: false })
  phoneNumber?: string;
}
