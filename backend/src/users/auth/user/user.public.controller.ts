import { BadRequestException, Body, Controller, Post, Req, UnauthorizedException } from '@nestjs/common';
import { OpenDevice } from './devices.js';
import { Gender, User } from '../entities/user.entity.js';
import { Role } from '../entities/role.entity.js';
import { UserRole } from '../entities/user-role.entity.js';
import { JwtService } from '@nestjs/jwt';
import { IsDateString, IsEnum, IsString, Matches, MaxLength, MinLength } from 'class-validator';
import * as bcrypt from 'bcrypt';
import { ApiBearerAuth, ApiProperty } from '@nestjs/swagger';

export class UserSignInDto {
  @ApiProperty()
  @IsString()
  @MaxLength(100)
  login: string;

  @ApiProperty()
  @IsString()
  @MaxLength(100)
  password: string;
}

export class UserSignUpDto {
  @ApiProperty()
  @IsString()
  @Matches(/^[a-zA-Z0-9_.]{3,64}$/)
  login: string;

  @ApiProperty()
  @IsString()
  @MinLength(1)
  @MaxLength(32)
  firstName: string;

  @ApiProperty()
  @IsString()
  @MinLength(1)
  @MaxLength(32)
  lastName: string;

  @ApiProperty({ enum: Gender })
  @IsEnum(Gender)
  gender: Gender;

  @ApiProperty({ example: '2005-01-31' })
  @IsDateString()
  birthDate: string;

  @ApiProperty()
  @IsString()
  @Matches(/^\+?[0-9]{7,15}$/)
  phoneNumber: string;

  @ApiProperty()
  @IsString()
  @MinLength(6)
  @MaxLength(100)
  password: string;
}

@Controller('v1/users')
@ApiBearerAuth()
export class UserPublicController {
  constructor(private jwt: JwtService) {}

  // Ro'yxatdan o'tish: yangi foydalanuvchiga "user" roli beriladi
  @Post('sign-up')
  async signUp(@Body() payload: UserSignUpDto, @Req() request: any) {
    if (await User.existsBy({ username: payload.login })) {
      throw new BadRequestException('This login is already taken');
    }

    const user = await User.save(
      User.create({
        username: payload.login,
        firstName: payload.firstName.trim(),
        lastName: payload.lastName.trim(),
        gender: payload.gender,
        birthDate: payload.birthDate.slice(0, 10),
        phoneNumber: payload.phoneNumber,
        password: await bcrypt.hash(payload.password, 10),
      }),
    );

    const role = await Role.findOneBy({ title: 'user' });
    if (role) {
      await UserRole.save(UserRole.create({ userId: user.id, roleId: role.id }));
    }

    const deviceId = await OpenDevice(user.id, request);
    return { accessToken: await this.jwt.signAsync({ id: user.id, type: 'user', deviceId: deviceId }) };
  }

  @Post('sign-in')
  async signIn(@Body() payload: UserSignInDto, @Req() request: any) {
    const user = await User.findOneBy({ username: payload.login });
    if (!user) {
      throw new UnauthorizedException('Wrong login or password');
    }

    const isPasswordCorrect = await bcrypt.compare(payload.password, user.password);
    if (!isPasswordCorrect) {
      throw new UnauthorizedException('Wrong login or password');
    }

    const deviceId = await OpenDevice(user.id, request);
    const jwtPayload = { id: user.id, type: 'user', deviceId: deviceId };
    const accessToken = await this.jwt.signAsync(jwtPayload);

    return { accessToken: accessToken };
  }
}
