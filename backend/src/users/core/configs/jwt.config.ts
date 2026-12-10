import { JwtModuleOptions } from '@nestjs/jwt';

export const JwtConfig: JwtModuleOptions = {
  global: true,
  secret: process.env.JWT_SECRET || 'HechQandayParolYoq',
  signOptions: {
    expiresIn: '1h',
  },
};
