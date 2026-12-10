import { BaseEntity, Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import type { Relation } from 'typeorm';
import { Dictionary } from './dictionary.entity.js';
import { Word } from './word.entity.js';
import { Meaning } from './meaning.entity.js';

@Entity('translations')
export class Translation extends BaseEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  dictionaryId: number;

  @ManyToOne(() => Dictionary, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'dictionaryId' })
  dictionary: Relation<Dictionary>;

  @Column()
  wordId: number;

  @ManyToOne(() => Word, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'wordId' })
  word: Relation<Word>;

  @Column()
  meaningId: number;

  @ManyToOne(() => Meaning, (meaning) => meaning.translations, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'meaningId' })
  meaning: Relation<Meaning>;

  @Column({ length: 512 })
  value: string;

  @Column({ length: 512 })
  normalizedValue: string;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @Column({ default: 1 })
  position: number;
}
