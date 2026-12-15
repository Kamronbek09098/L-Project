import { BaseEntity, Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import type { Relation } from 'typeorm';
import { User } from '../../auth/entities/user.entity.js';
import { LearningCenter } from './learning-center.entity.js';

@Entity('center_groups')
export class CenterGroup extends BaseEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  centerId: number;

  @ManyToOne(() => LearningCenter, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'centerId' })
  center: Relation<LearningCenter>;

  @Column({ type: 'int', nullable: true })
  teacherId: number | null;

  @ManyToOne(() => User, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'teacherId' })
  teacher: Relation<User | null>;

  @Column({ length: 128 })
  title: string;

  // masalan: IELTS-B, A2, Beginner
  @Column({ type: 'varchar', length: 32, nullable: true })
  level: string | null;

  @Column({ type: 'varchar', length: 128, nullable: true })
  schedule: string | null;

  @Column({ default: 0 })
  monthlyPrice: number;

  @Column({ default: true })
  isActive: boolean;
}
