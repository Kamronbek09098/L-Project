import { BaseEntity, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { Role } from './role.entity';
import { Permission } from './permission.entity';

@Entity('role_permissions')
export class RolePermission extends BaseEntity {
  @PrimaryColumn()
  roleId: number;

  @ManyToOne(() => Role, (role) => role.permissions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'roleId' })
  role: Role;

  @PrimaryColumn()
  permissionId: number;

  @ManyToOne(() => Permission, (permission) => permission.roles, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'permissionId' })
  permission: Permission;
}
