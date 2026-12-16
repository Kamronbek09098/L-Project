import { BaseEntity, Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import type { Relation } from 'typeorm';
import { User } from './user.entity.js';

export enum DeviceStatus {
  Active = 'active',
  Revoked = 'revoked',
}

// Har bir kirish (brauzer/qurilma) alohida sessiya: tokendagi deviceId shu yerga bog'lanadi
@Entity('device_sessions')
@Index(['userId', 'deviceId'], { unique: true })
@Index(['userId', 'status'])
export class DeviceSession extends BaseEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  userId: number;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: Relation<User>;

  @Column({ type: 'uuid' })
  deviceId: string;

  @Column({ type: 'enum', enum: DeviceStatus, default: DeviceStatus.Active })
  status: DeviceStatus;

  @Column({ type: 'varchar', length: 400, nullable: true })
  userAgent: string | null;

  @Column({ type: 'varchar', length: 64, nullable: true })
  ipAddress: string | null;

  @Column({ type: 'timestamp', default: () => 'now()' })
  lastSeenAt: Date;

  @CreateDateColumn()
  createdAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  revokedAt: Date | null;
}
