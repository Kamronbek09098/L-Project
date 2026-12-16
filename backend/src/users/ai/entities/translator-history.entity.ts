import { BaseEntity, Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import type { Relation } from 'typeorm';
import { User } from '../../auth/entities/user.entity.js';

// Tarjimon tarixi
@Entity('translator_history')
export class TranslatorHistory extends BaseEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  userId: number;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: Relation<User>;

  @Column({ length: 8 })
  source: string;

  @Column({ length: 8 })
  target: string;

  @Column({ type: 'text' })
  text: string;

  @Column({ type: 'text' })
  translation: string;

  @CreateDateColumn()
  createdAt: Date;
}
