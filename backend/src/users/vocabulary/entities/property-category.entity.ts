import { BaseEntity, Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import type { Relation } from 'typeorm';
import { Language } from './language.entity.js';

@Entity('property_categories')
@Index(['languageId', 'title'], { unique: true })
export class PropertyCategory extends BaseEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  languageId: number;

  @ManyToOne(() => Language, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'languageId' })
  language: Relation<Language>;

  @Column({ length: 64 })
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ default: false })
  isMutuallyExclusive: boolean;

  @Column({ default: 1 })
  position: number;
}
