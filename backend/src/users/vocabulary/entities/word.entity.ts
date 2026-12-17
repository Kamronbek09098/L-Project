import { BaseEntity, Column, Entity, Index, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import type { Relation } from 'typeorm';
import { Dictionary } from './dictionary.entity.js';
import { PartOfSpeech } from './part-of-speech.entity.js';
import { Meaning } from './meaning.entity.js';
import { Pronunciation } from './pronunciation.entity.js';

@Entity('words')
@Index(['dictionaryId', 'normalizedValue'])
export class Word extends BaseEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  dictionaryId: number;

  @ManyToOne(() => Dictionary, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'dictionaryId' })
  dictionary: Relation<Dictionary>;

  @Column()
  partOfSpeechId: number;

  @ManyToOne(() => PartOfSpeech, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'partOfSpeechId' })
  partOfSpeech: Relation<PartOfSpeech>;

  @Column({ length: 128 })
  value: string;

  @Column({ length: 128 })
  normalizedValue: string;

  @Column({ type: 'varchar', length: 2, nullable: true })
  level: string | null;

  @OneToMany(() => Meaning, (meaning) => meaning.word)
  meanings: Relation<Meaning[]>;

  @OneToMany(() => Pronunciation, (pronunciation) => pronunciation.word)
  pronunciations: Relation<Pronunciation[]>;
}
