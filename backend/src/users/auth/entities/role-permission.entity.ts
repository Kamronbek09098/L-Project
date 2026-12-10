import { BaseEntity, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import type { Relation } from 'typeorm';
import { Role } from './role.entity.js';
import { Permission } from './permission.entity.js';

@Entity('role_permissions')
export class RolePermission extends BaseEntity {
  @PrimaryColumn()
  roleId: number;

  @ManyToOne(() => Role, (role) => role.permissions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'roleId' })
  role: Relation<Role>;

  @PrimaryColumn()
  permissionId: number;

  @ManyToOne(() => Permission, (permission) => permission.roles, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'permissionId' })
  permission: Relation<Permission>;
}
