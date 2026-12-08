import { Module } from '@nestjs/common';
import { RolePublicController } from './role/role.public.controller';
import { PermissionPublicController } from './permission/permission.public.controller';
import { UserPublicController } from './user/user.public.controller';

@Module({
  controllers: [RolePublicController, PermissionPublicController, UserPublicController],
})
export class AuthModule {}
