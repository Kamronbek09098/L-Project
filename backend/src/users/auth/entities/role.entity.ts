import { BaseEntity, Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import type { Relation } from 'typeorm';
import { RolePermission } from './role-permission.entity.js';
import { UserRole } from './user-role.entity.js';

@Entity('roles')
export class Role extends BaseEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 128, unique: true })
  title: string;

  @Column({ type: 'varchar', nullable: true })
  description: string | null;

  @OneToMany(() => RolePermission, (permission) => permission.role)
  permissions: Relation<RolePermission[]>;

  @OneToMany(() => UserRole, (ur) => ur.role)
  users: Relation<UserRole[]>;
}
