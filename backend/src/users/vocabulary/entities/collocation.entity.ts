import { BaseEntity, Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import type { Relation } from 'typeorm';
import { Meaning } from './meaning.entity.js';

@Entity('collocations')
export class Collocation extends BaseEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  meaningId: number;

  @ManyToOne(() => Meaning, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'meaningId' })
  meaning: Relation<Meaning>;

  @Column({ type: 'varchar', length: 256 })
  value: string;

  @Column({ type: 'varchar', length: 256 })
  normalizedValue: string;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @Column({ default: 1 })
  position: number;
}
