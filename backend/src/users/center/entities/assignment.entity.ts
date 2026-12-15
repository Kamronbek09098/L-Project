import { BaseEntity, Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import type { Relation } from 'typeorm';
import { CenterGroup } from './center-group.entity.js';

export enum AssignmentType {
  Writing = 'writing',
  Speaking = 'speaking',
  Reading = 'reading',
  Listening = 'listening',
  Vocabulary = 'vocabulary',
  Mock = 'mock',
}

@Entity('assignments')
export class Assignment extends BaseEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  groupId: number;

  @ManyToOne(() => CenterGroup, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'groupId' })
  group: Relation<CenterGroup>;

  @Column({ length: 128 })
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'enum', enum: AssignmentType })
  type: AssignmentType;

  @Column({ type: 'timestamp', nullable: true })
  dueDate: Date | null;

  @CreateDateColumn()
  createdAt: Date;
}
