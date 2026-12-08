import { BaseEntity, Column, Entity, Index, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Dictionary } from './dictionary.entity';
import { PartOfSpeech } from './part-of-speech.entity';
import { Meaning } from './meaning.entity';
import { Pronunciation } from './pronunciation.entity';

@Entity('words')
@Index(['dictionaryId', 'normalizedValue'])
export class Word extends BaseEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  dictionaryId: number;

  @ManyToOne(() => Dictionary, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'dictionaryId' })
  dictionary: Dictionary;

  @Column()
  partOfSpeechId: number;

  @ManyToOne(() => PartOfSpeech, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'partOfSpeechId' })
  partOfSpeech: PartOfSpeech;

  @Column({ length: 128 })
  value: string;

  @Column({ length: 128 })
  normalizedValue: string;

  @OneToMany(() => Meaning, (meaning) => meaning.word)
  meanings: Meaning[];

  @OneToMany(() => Pronunciation, (pronunciation) => pronunciation.word)
  pronunciations: Pronunciation[];
}
