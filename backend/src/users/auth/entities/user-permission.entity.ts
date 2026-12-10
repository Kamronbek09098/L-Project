import { BaseEntity, Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import type { Relation } from 'typeorm';
import { User } from './user.entity.js';
import { Permission } from './permission.entity.js';

@Entity('user_permissions')
export class UserPermission extends BaseEntity {
  @PrimaryColumn()
  userId: number;

  @ManyToOne(() => User, (user) => user.permissions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: Relation<User>;

  @PrimaryColumn()
  permissionId: number;

  @ManyToOne(() => Permission, (permission) => permission.users, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'permissionId' })
  permission: Relation<Permission>;

  @Column()
  isAllowed: boolean;
}
