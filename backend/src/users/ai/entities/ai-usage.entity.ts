import { BaseEntity, Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import type { Relation } from 'typeorm';
import { User } from '../../auth/entities/user.entity.js';

// Foydalanuvchining kunlik AI so'rovlari soni (bepul limit uchun)
@Entity('ai_usages')
@Index(['userId', 'date'], { unique: true })
export class AiUsage extends BaseEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  userId: number;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: Relation<User>;

  // Toshkent vaqti bo'yicha sana: YYYY-MM-DD
  @Column({ type: 'date' })
  date: string;

  @Column({ default: 0 })
  count: number;
}
