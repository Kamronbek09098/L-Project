import { BaseEntity, Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import type { Relation } from 'typeorm';
import { WordList } from './word-list.entity.js';
import { Word } from './word.entity.js';

@Entity('word_list_items')
export class WordListItem extends BaseEntity {
  @PrimaryColumn()
  wordListId: number;

  @ManyToOne(() => WordList, (wordList) => wordList.items, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'wordListId' })
  wordList: Relation<WordList>;

  @PrimaryColumn()
  wordId: number;

  @ManyToOne(() => Word, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'wordId' })
  word: Relation<Word>;

  @Column({ default: 1 })
  position: number;
}
