import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import TypeormConfig from './core/configs/typeorm.config';
import { AuthModule } from './features/auth/auth.module';
import { APP_GUARD } from '@nestjs/core';
import { AuthorizationGuard } from './core/guards/authorization.guard';
import { JwtModule } from '@nestjs/jwt';
import { JwtConfig } from './core/configs/jwt.config';
import { AuthenticationGuard } from './core/guards/authentication.guard';
import { CacheModule } from '@nestjs/cache-manager';
import { VocabularyModule } from './features/vocabulary/vocabulary.module';

@Module({
  imports: [
    TypeOrmModule.forRoot(TypeormConfig),
    JwtModule.register(JwtConfig),
    CacheModule.register({
      isGlobal: true,
      ttl: 1000 * 60 * 30,
    }),
    AuthModule,
    VocabularyModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: AuthenticationGuard },
    { provide: APP_GUARD, useClass: AuthorizationGuard },
  ],
})
export class AppModule {}
