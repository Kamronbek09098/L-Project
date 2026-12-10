import { BaseEntity, Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import type { Relation } from 'typeorm';
import { User } from '../../auth/entities/user.entity.js';
import { Dictionary } from './dictionary.entity.js';

@Entity('word_list_categories')
export class WordListCategory extends BaseEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  userId: number;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: Relation<User>;

  @Column()
  dictionaryId: number;

  @ManyToOne(() => Dictionary, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'dictionaryId' })
  dictionary: Relation<Dictionary>;

  @Column({ type: 'int', nullable: true })
  parentId: number | null;

  @ManyToOne(() => WordListCategory, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'parentId' })
  parent: Relation<WordListCategory | null>;

  @Column({ length: 128 })
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ default: 0 })
  listCount: number;

  @Column({ default: 0 })
  wordCount: number;

  @Column({ default: 1 })
  position: number;
}
