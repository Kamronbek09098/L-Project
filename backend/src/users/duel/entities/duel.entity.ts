import { BaseEntity, Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import type { Relation } from 'typeorm';
import { User } from '../../auth/entities/user.entity.js';
import { Dictionary } from '../../vocabulary/entities/dictionary.entity.js';

export enum DuelStatus {
  Pending = 'pending',
  Active = 'active',
  Finished = 'finished',
  Declined = 'declined',
}

@Entity('duels')
export class Duel extends BaseEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  challengerId: number;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'challengerId' })
  challenger: Relation<User>;

  @Column()
  opponentId: number;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'opponentId' })
  opponent: Relation<User>;

  @Column({ type: 'int', nullable: true })
  dictionaryId: number | null;

  @ManyToOne(() => Dictionary, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'dictionaryId' })
  dictionary: Relation<Dictionary | null>;

  @Column({ default: 10 })
  questionCount: number;

  @Column({ type: 'enum', enum: DuelStatus, default: DuelStatus.Pending })
  status: DuelStatus;

  @Column({ type: 'int', nullable: true })
  challengerScore: number | null;

  @Column({ type: 'int', nullable: true })
  opponentScore: number | null;

  @Column({ type: 'int', nullable: true })
  winnerId: number | null;

  @CreateDateColumn()
  createdAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  finishedAt: Date | null;
}
