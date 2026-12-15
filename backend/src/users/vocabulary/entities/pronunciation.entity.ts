import { BaseEntity, Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import type { Relation } from 'typeorm';
import { Word } from './word.entity.js';
import { PronunciationCategory } from './pronunciation-category.entity.js';

@Entity('pronunciations')
export class Pronunciation extends BaseEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  wordId: number;

  @ManyToOne(() => Word, (word) => word.pronunciations, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'wordId' })
  word: Relation<Word>;

  @Column()
  categoryId: number;

  @ManyToOne(() => PronunciationCategory, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'categoryId' })
  category: Relation<PronunciationCategory>;

  @Column({ length: 128 })
  value: string;

  @Column({ type: 'varchar', length: 256, nullable: true })
  audio: string | null;
}
