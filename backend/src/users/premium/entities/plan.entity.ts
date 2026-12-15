import { BaseEntity, Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('plans')
export class Plan extends BaseEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 64 })
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column()
  months: number;

  @Column()
  price: number;

  @Column({ default: true })
  isActive: boolean;
}
