import { BaseEntity, Column, Entity, Index, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import type { Relation } from 'typeorm';
import { Language } from './language.entity.js';
import { PartOfSpeechPropertyCategory } from './part-of-speech-property-category.entity.js';

@Entity('parts_of_speech')
@Index(['languageId', 'title'], { unique: true })
export class PartOfSpeech extends BaseEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  languageId: number;

  @ManyToOne(() => Language, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'languageId' })
  language: Relation<Language>;

  @Column({ length: 64 })
  title: string;

  @Column({ type: 'varchar', length: 16, nullable: true })
  shortTitle: string | null;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ default: 1 })
  position: number;

  @OneToMany(() => PartOfSpeechPropertyCategory, (x) => x.partOfSpeech)
  propertyCategories: Relation<PartOfSpeechPropertyCategory[]>;
}
