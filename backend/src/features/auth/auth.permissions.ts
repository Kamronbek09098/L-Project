import { Permission } from './entities/permission.entity';
import { UserPermission } from './entities/user-permission.entity';

export const PermissionsCacheKey = (userId: number) => `permissions:${userId}`;

export async function GetUserPermissions(userId: number) {
  const rolePermissions = await Permission.find({
    where: { roles: { role: { users: { userId: userId } } } },
  });

  const userPermissions = await UserPermission.find({
    where: { userId: userId },
    relations: { permission: true },
  });

  const permissions = new Set(rolePermissions.map((x) => `${x.resource}:${x.action}`));
  for (let x of userPermissions) {
    if (x.isAllowed) {
      permissions.add(`${x.permission.resource}:${x.permission.action}`);
    } else {
      permissions.delete(`${x.permission.resource}:${x.permission.action}`);
    }
  }

  return [...permissions];
}
