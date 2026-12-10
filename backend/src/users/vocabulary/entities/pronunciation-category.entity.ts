import { BaseEntity, Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import type { Relation } from 'typeorm';
import { Language } from './language.entity.js';

@Entity('pronunciation_categories')
@Index(['languageId', 'title'], { unique: true })
export class PronunciationCategory extends BaseEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  languageId: number;

  @ManyToOne(() => Language, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'languageId' })
  language: Relation<Language>;

  @Column({ length: 128 })
  title: string;

  @Column({ type: 'varchar', nullable: true })
  description: string | null;

  @Column({ default: 1 })
  position: number;
}
