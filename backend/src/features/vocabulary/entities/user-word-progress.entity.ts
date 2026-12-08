import { BaseEntity, Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { User } from '../../auth/entities/user.entity';
import { Word } from './word.entity';

export enum LearningStatus {
  New = 'new',
  Learning = 'learning',
  Mastered = 'mastered',
}

@Entity('user_word_progress')
export class UserWordProgress extends BaseEntity {
  @PrimaryColumn()
  userId: number;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @PrimaryColumn()
  wordId: number;

  @ManyToOne(() => Word, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'wordId' })
  word: Word;

  @Column({ type: 'enum', enum: LearningStatus, default: LearningStatus.New })
  status: LearningStatus;
}
