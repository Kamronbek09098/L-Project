import { BaseEntity, Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import type { Relation } from 'typeorm';
import { Language } from './language.entity.js';

@Entity('dictionaries')
export class Dictionary extends BaseEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 128 })
  title: string;

  @Column({ type: 'varchar', nullable: true })
  description: string | null;

  @Column()
  sourceLanguageId: number;

  @ManyToOne(() => Language, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'sourceLanguageId' })
  sourceLanguage: Relation<Language>;

  @Column()
  targetLanguageId: number;

  @ManyToOne(() => Language, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'targetLanguageId' })
  targetLanguage: Relation<Language>;

  @Column({ default: 0 })
  wordCount: number;

  @Column({ default: false })
  isActive: boolean;
}
