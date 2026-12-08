import { BaseEntity, Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { WordList } from './word-list.entity';
import { Word } from './word.entity';

@Entity('word_list_items')
export class WordListItem extends BaseEntity {
  @PrimaryColumn()
  wordListId: number;

  @ManyToOne(() => WordList, (wordList) => wordList.items, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'wordListId' })
  wordList: WordList;

  @PrimaryColumn()
  wordId: number;

  @ManyToOne(() => Word, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'wordId' })
  word: Word;

  @Column({ default: 1 })
  position: number;
}
