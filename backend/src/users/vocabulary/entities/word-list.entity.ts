import { BaseEntity, Column, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import type { Relation } from 'typeorm';
import { WordListCategory } from './word-list-category.entity.js';
import { WordListItem } from './word-list-item.entity.js';

@Entity('word_lists')
export class WordList extends BaseEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  categoryId: number;

  @ManyToOne(() => WordListCategory, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'categoryId' })
  category: Relation<WordListCategory>;

  @Column({ length: 128 })
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ default: 0 })
  wordCount: number;

  @Column({ default: 1 })
  position: number;

  @OneToMany(() => WordListItem, (item) => item.wordList)
  items: Relation<WordListItem[]>;
}
