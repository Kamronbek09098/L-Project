import { BaseEntity, Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import type { Relation } from 'typeorm';
import { User } from '../../auth/entities/user.entity.js';

export type GrammarBody = {
  uses: { title: string; text: string; example: string }[];
  structure: { sign: string; form: string; example: string }[];
  quiz: { sentence: string; options: string[]; answer: number };
  mistake: { wrong: string; correct: string; note: string };
};

// Grammatika mavzusi
@Entity('grammar_topics')
export class GrammarTopic extends BaseEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 64, unique: true })
  slug: string;

  @Column({ length: 64 })
  title: string;

  @Column({ length: 4 })
  level: string;

  @Column()
  minutes: number;

  @Column()
  position: number;

  @Column({ type: 'jsonb' })
  body: GrammarBody;
}

export enum ContentType {
  Podcast = 'podcast',
  Video = 'video',
  Article = 'article',
  Book = 'book',
}

export type ContentWord = { word: string; ipa: string; pos: string; level: string; uz: string; example: string };

// Kontent kutubxonasi: maqola, podkast (transkript), video (transkript), kitob parchasi
@Entity('content_items')
export class ContentItem extends BaseEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 120, unique: true })
  title: string;

  @Column({ type: 'enum', enum: ContentType })
  type: ContentType;

  @Column({ length: 4 })
  level: string;

  @Column()
  minutes: number;

  @Column({ length: 32 })
  icon: string;

  @Column({ default: false })
  featured: boolean;

  @Column({ type: 'text' })
  body: string;

  // Matndagi muhim so'zlar va tarjimasi
  @Column({ type: 'jsonb' })
  words: ContentWord[];
}

// Kontent qayergacha o'qilgan
@Entity('content_progress')
@Index(['userId', 'contentId'], { unique: true })
export class ContentProgress extends BaseEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  userId: number;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: Relation<User>;

  @Column()
  contentId: number;

  @ManyToOne(() => ContentItem, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'contentId' })
  content: Relation<ContentItem>;

  // 0-100
  @Column({ default: 0 })
  percent: number;

  @UpdateDateColumn()
  updatedAt: Date;
}
