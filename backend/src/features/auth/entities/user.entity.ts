import { BaseEntity, Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { UserRole } from './user-role.entity';
import { UserPermission } from './user-permission.entity';

export enum Gender {
  Male = 'male',
  Female = 'female',
}

@Entity('users')
export class User extends BaseEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 64, unique: true })
  username: string;

  @Column({ length: 32 })
  firstName: string;

  @Column({ length: 32 })
  lastName: string;

  @Column({ type: 'varchar', length: 256, nullable: true })
  profileImage: string | null;

  @Column({ type: 'enum', enum: Gender })
  gender: Gender;

  @Column({ type: 'date' })
  birthDate: string;

  @Column({ length: 128 })
  password: string;

  @Column({ length: 32 })
  phoneNumber: string;

  @OneToMany(() => UserRole, (ur) => ur.user)
  roles: UserRole[];

  @OneToMany(() => UserPermission, (up) => up.user)
  permissions: UserPermission[];
}
