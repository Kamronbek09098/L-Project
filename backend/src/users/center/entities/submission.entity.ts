import { BaseEntity, Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Unique } from 'typeorm';
import type { Relation } from 'typeorm';
import { User } from '../../auth/entities/user.entity.js';
import { Assignment } from './assignment.entity.js';

export enum SubmissionStatus {
  Submitted = 'submitted',
  Graded = 'graded',
}

@Entity('submissions')
@Unique(['assignmentId', 'userId'])
export class Submission extends BaseEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  assignmentId: number;

  @ManyToOne(() => Assignment, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'assignmentId' })
  assignment: Relation<Assignment>;

  @Column()
  userId: number;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: Relation<User>;

  @Column({ type: 'text', nullable: true })
  content: string | null;

  @Column({ type: 'varchar', length: 256, nullable: true })
  fileUrl: string | null;

  // IELTS band (0 - 9, 0.5 qadam bilan)
  @Column({ type: 'numeric', precision: 3, scale: 1, nullable: true })
  score: string | null;

  @Column({ type: 'text', nullable: true })
  feedback: string | null;

  @Column({ type: 'enum', enum: SubmissionStatus, default: SubmissionStatus.Submitted })
  status: SubmissionStatus;

  @CreateDateColumn()
  createdAt: Date;
}
