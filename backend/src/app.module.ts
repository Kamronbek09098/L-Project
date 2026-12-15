import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { CacheModule } from '@nestjs/cache-manager';
import TypeormConfig from './users/core/configs/typeorm.config.js';
import { JwtConfig } from './users/core/configs/jwt.config.js';
import { AuthenticationGuard } from './users/core/guards/authentication.guard.js';
import { UsersModule } from './users/users.module.js';

@Module({
  imports: [
    TypeOrmModule.forRoot(TypeormConfig),
    JwtModule.register(JwtConfig),
    CacheModule.register({
      isGlobal: true,
      ttl: 1000 * 60 * 30,
    }),
    UsersModule,
  ],
  providers: [{ provide: APP_GUARD, useClass: AuthenticationGuard }],
})
export class AppModule {}
