import { BaseEntity, Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import type { Relation } from 'typeorm';
import { User } from '../../auth/entities/user.entity.js';

export enum MistakeCategory {
  Grammar = 'grammar',
  Vocabulary = 'vocabulary',
  Pronunciation = 'pronunciation',
}

// AI Yor va boshqa mashqlarda topilgan xatolar ("Xatolarim" sahifasi)
@Entity('mistakes')
@Index(['userId', 'wrong', 'correct'], { unique: true })
export class Mistake extends BaseEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  userId: number;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: Relation<User>;

  @Column({ type: 'enum', enum: MistakeCategory })
  category: MistakeCategory;

  // Qayerda topildi: "AI Yor · Aeroportda" kabi
  @Column({ length: 64 })
  source: string;

  @Column({ length: 300 })
  wrong: string;

  @Column({ length: 300 })
  correct: string;

  @Column({ length: 500 })
  note: string;

  // Shu xato necha marta takrorlandi
  @Column({ default: 1 })
  count: number;

  @Column({ default: false })
  fixed: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
