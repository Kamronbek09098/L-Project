import { BaseEntity, Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { User } from '../../auth/entities/user.entity';
import { Dictionary } from './dictionary.entity';

@Entity('word_list_categories')
export class WordListCategory extends BaseEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  userId: number;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column()
  dictionaryId: number;

  @ManyToOne(() => Dictionary, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'dictionaryId' })
  dictionary: Dictionary;

  @Column({ type: 'int', nullable: true })
  parentId: number | null;

  @ManyToOne(() => WordListCategory, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'parentId' })
  parent: WordListCategory | null;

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
