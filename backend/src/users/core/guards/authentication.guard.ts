import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { AuthKey } from '../decorators/auth.decorator.js';
import { RequiresKey } from '../decorators/requires.decorator.js';
import { UserRole } from '../../auth/entities/user-role.entity.js';
import { UserPermission } from '../../auth/entities/user-permission.entity.js';
import { CheckDevice } from '../../auth/user/devices.js';

// Foydalanuvchining roli orqali kelgan ruxsatlari (+ alohida berilganlar − taqiqlanganlar)
export async function GetUserPermissions(userId: number): Promise<string[]> {
  const roles = await UserRole.find({ where: { userId: userId }, relations: { role: { permissions: { permission: true } } } });
  const permissions = new Set<string>();
  for (const x of roles) for (const rp of x.role.permissions) permissions.add(`${rp.permission.resource}:${rp.permission.action}`);

  const own = await UserPermission.find({ where: { userId: userId }, relations: { permission: true } });
  for (const x of own) {
    const key = `${x.permission.resource}:${x.permission.action}`;
    if (x.isAllowed) permissions.add(key);
    else permissions.delete(key);
  }
  return [...permissions];
}

@Injectable()
export class AuthenticationGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private jwt: JwtService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();

    const [bearer, token] = (request.headers.authorization ?? '').split(' ');
    if (bearer === 'Bearer' && token) {
      try {
        const payload = this.jwt.verify(token);
        // Chiqarilgan qurilmaning tokeni ishlamaydi (deviceId siz eski tokenlar ham qabul qilinadi)
        if (payload.type === 'user' && (!payload.deviceId || (await CheckDevice(payload.id, payload.deviceId, request)))) {
          request.user = { id: payload.id, deviceId: payload.deviceId };
        }
      } catch {}
    }

    const requiredPermissions: string[] = this.reflector.getAllAndMerge(RequiresKey, [context.getHandler(), context.getClass()]);
    const isRequired = this.reflector.getAllAndOverride<boolean>(AuthKey, [context.getHandler(), context.getClass()]);
    if ((isRequired || requiredPermissions.length > 0) && !request.user) {
      throw new UnauthorizedException('Login required');
    }

    if (requiredPermissions.length > 0) {
      const permissions = await GetUserPermissions(request.user.id);
      if (!requiredPermissions.every((x) => permissions.includes(x))) {
        throw new ForbiddenException('You do not have permission for this action');
      }
    }

    return true;
  }
}
