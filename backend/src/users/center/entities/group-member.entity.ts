import { BaseEntity, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import type { Relation } from 'typeorm';
import { User } from '../../auth/entities/user.entity.js';
import { CenterGroup } from './center-group.entity.js';

@Entity('group_members')
export class GroupMember extends BaseEntity {
  @PrimaryColumn()
  groupId: number;

  @ManyToOne(() => CenterGroup, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'groupId' })
  group: Relation<CenterGroup>;

  @PrimaryColumn()
  userId: number;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: Relation<User>;

  @CreateDateColumn()
  joinedAt: Date;
}
