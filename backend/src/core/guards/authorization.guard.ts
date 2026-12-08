import { CanActivate, ExecutionContext, Inject, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';
import { RequiresKey } from '../decorators/requires.decorator';
import { GetUserPermissions, PermissionsCacheKey } from '../../features/auth/auth.permissions';

@Injectable()
export class AuthorizationGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    @Inject(CACHE_MANAGER) private cache: Cache,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredPermissions = this.reflector.getAllAndMerge(RequiresKey, [context.getHandler(), context.getClass()]);
    if (requiredPermissions.length === 0) {
      return true;
    }

    const http = context.switchToHttp();
    const request = http.getRequest();

    if (!request.user) {
      return false;
    }

    let permissions = await this.cache.get<string[]>(PermissionsCacheKey(request.user.id));
    if (!permissions) {
      permissions = await GetUserPermissions(request.user.id);
      await this.cache.set(PermissionsCacheKey(request.user.id), permissions);
    }

    for (let requirement of requiredPermissions) {
      if (!permissions.includes(requirement)) {
        return false;
      }
    }

    return true;
  }
}
