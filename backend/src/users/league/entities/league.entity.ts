import { BaseEntity, Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('leagues')
export class League extends BaseEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 64 })
  title: string;

  @Column({ type: 'varchar', length: 256, nullable: true })
  icon: string | null;

  // 1 - eng past liga, kattasi - yuqoriroq
  @Column({ unique: true })
  level: number;

  // haftaning oxirida nechta eng yaxshi a'zo keyingi ligaga o'tadi
  @Column({ default: 5 })
  promoteCount: number;

  // haftaning oxirida nechta eng past a'zo pastki ligaga tushadi
  @Column({ default: 5 })
  demoteCount: number;
}
