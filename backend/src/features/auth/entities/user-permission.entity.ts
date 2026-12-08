import { BaseEntity, Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { User } from './user.entity';
import { Permission } from './permission.entity';

@Entity('user_permissions')
export class UserPermission extends BaseEntity {
  @PrimaryColumn()
  userId: number;

  @ManyToOne(() => User, (user) => user.permissions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @PrimaryColumn()
  permissionId: number;

  @ManyToOne(() => Permission, (permission) => permission.users, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'permissionId' })
  permission: Permission;

  @Column()
  isAllowed: boolean;
}
