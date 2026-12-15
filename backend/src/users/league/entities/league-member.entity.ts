import { BaseEntity, Column, Entity, JoinColumn, ManyToOne, OneToOne, PrimaryColumn } from 'typeorm';
import type { Relation } from 'typeorm';
import { User } from '../../auth/entities/user.entity.js';
import { League } from './league.entity.js';

@Entity('league_members')
export class LeagueMember extends BaseEntity {
  @PrimaryColumn()
  userId: number;

  @OneToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: Relation<User>;

  @Column()
  leagueId: number;

  @ManyToOne(() => League, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'leagueId' })
  league: Relation<League>;

  @Column({ default: 0 })
  weeklyXp: number;

  @Column({ default: 0 })
  totalXp: number;

  @Column({ default: 0 })
  streak: number;

  @Column({ type: 'date', nullable: true })
  lastActiveDate: string | null;
}
