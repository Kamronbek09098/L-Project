import { IsDateString, IsEnum, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Gender } from '../../entities/user.entity';

export class UserCreateDto {
  @IsString()
  @MinLength(3)
  @MaxLength(64)
  @ApiProperty()
  username: string;

  @IsString()
  @MinLength(1)
  @MaxLength(32)
  @ApiProperty()
  firstName: string;

  @IsString()
  @MinLength(1)
  @MaxLength(32)
  @ApiProperty()
  lastName: string;

  @IsString()
  @MaxLength(100)
  @IsOptional()
  @ApiProperty({ required: false, nullable: true })
  profileImage?: string | null;

  @IsEnum(Gender)
  @ApiProperty({ enum: Gender })
  gender: Gender;

  @IsDateString({ strict: true })
  @ApiProperty()
  birthDate: string;

  @IsString()
  @MinLength(6)
  @MaxLength(100)
  @ApiProperty()
  password: string;

  @IsString()
  @Matches(/^\+?[0-9]{7,15}$/)
  @ApiProperty()
  phoneNumber: string;
}
