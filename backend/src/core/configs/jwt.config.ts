import { JwtModuleOptions } from '@nestjs/jwt';

export const JwtConfig: JwtModuleOptions = {
  global: true,
  secret: 'HechQandayParolYoq',
  signOptions: {
    expiresIn: '1h',
  },
};
