import { Body, Controller, Post, UnauthorizedException } from '@nestjs/common';
import { User } from '../entities/user.entity.js';
import { JwtService } from '@nestjs/jwt';
import { IsString, MaxLength } from 'class-validator';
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

@Controller('v1/users')
@ApiBearerAuth()
export class UserPublicController {
  constructor(private jwt: JwtService) {}

  @Post('sign-in')
  async signIn(@Body() payload: UserSignInDto) {
    const user = await User.findOneBy({ username: payload.login });
    if (!user) {
      throw new UnauthorizedException('Wrong login or password');
    }

    const isPasswordCorrect = await bcrypt.compare(payload.password, user.password);
    if (!isPasswordCorrect) {
      throw new UnauthorizedException('Wrong login or password');
    }

    const jwtPayload = { id: user.id, type: 'user' };
    const accessToken = await this.jwt.signAsync(jwtPayload);

    return { accessToken: accessToken };
  }
}
