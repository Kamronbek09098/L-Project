import { BaseEntity, Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import type { Relation } from 'typeorm';
import { User } from '../../auth/entities/user.entity.js';

export type JournalFix = { wrong: string; correct: string; note: string };

// Kundalik: foydalanuvchi matni va AI Yor tuzatgan varianti
@Entity('journal_entries')
export class JournalEntry extends BaseEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  userId: number;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: Relation<User>;

  @Column({ length: 64 })
  topic: string;

  @Column({ type: 'text' })
  text: string;

  @Column({ type: 'text' })
  corrected: string;

  @Column({ type: 'jsonb' })
  fixes: JournalFix[];

  @Column()
  words: number;

  @Column({ type: 'date' })
  date: string;

  @CreateDateColumn()
  createdAt: Date;
}

// Saqlanadigan bildirishnomalar (dars tugadi, post yoqtirildi, izoh)
@Entity('notifications')
export class Notification extends BaseEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  userId: number;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: Relation<User>;

  @Column({ length: 32 })
  icon: string;

  @Column({ length: 120 })
  title: string;

  @Column({ length: 200 })
  text: string;

  @Column({ type: 'varchar', length: 120, nullable: true })
  link: string | null;

  @Column({ default: false })
  read: boolean;

  @CreateDateColumn()
  createdAt: Date;
}

// Maqsad, qiziqishlar, kunlik vaqt va bildirishnoma sozlamalari
@Entity('user_profiles')
export class UserProfile extends BaseEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true })
  userId: number;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: Relation<User>;

  @Column({ type: 'varchar', length: 32, nullable: true })
  goal: string | null;

  @Column({ type: 'jsonb', default: [] })
  interests: string[];

  @Column({ default: 10 })
  dailyMinutes: number;

  @Column({ length: 4, default: 'A2' })
  level: string;

  @Column({ length: 5, default: '20:00' })
  reminder: string;

  @Column({ default: true })
  duelAlerts: boolean;

  @UpdateDateColumn()
  updatedAt: Date;
}

// Kunlik faollik (profil faollik xaritasi uchun)
@Entity('activity_days')
@Index(['userId', 'date'], { unique: true })
export class ActivityDay extends BaseEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  userId: number;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: Relation<User>;

  @Column({ type: 'date' })
  date: string;

  @Column({ default: 0 })
  xp: number;
}
