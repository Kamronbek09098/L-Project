import { BaseEntity, Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Language } from './language.entity';

@Entity('domains')
@Index(['languageId', 'parentId', 'title'], { unique: true })
export class Domain extends BaseEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  languageId: number;

  @ManyToOne(() => Language, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'languageId' })
  language: Language;

  @Column({ type: 'int', nullable: true })
  parentId: number | null;

  @ManyToOne(() => Domain, { onDelete: 'RESTRICT', nullable: true })
  @JoinColumn({ name: 'parentId' })
  parent: Domain | null;

  @Column({ length: 128 })
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ default: 1 })
  position: number;
}
