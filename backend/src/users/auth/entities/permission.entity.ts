import { BaseEntity, Column, Entity, Index, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import type { Relation } from 'typeorm';
import { RolePermission } from './role-permission.entity.js';
import { UserPermission } from './user-permission.entity.js';

@Entity('permissions')
@Index(['resource', 'action'], { unique: true })
export class Permission extends BaseEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 32 })
  resource: string;

  @Column({ length: 32 })
  action: string;

  @Column({ type: 'varchar', nullable: true })
  description: string | null;

  @OneToMany(() => RolePermission, (rp) => rp.permission)
  roles: Relation<RolePermission[]>;

  @OneToMany(() => UserPermission, (up) => up.permission)
  users: Relation<UserPermission[]>;
}
