import { BaseEntity, Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import type { Relation } from 'typeorm';
import { Meaning } from './meaning.entity.js';

@Entity('examples')
export class Example extends BaseEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  meaningId: number;

  @ManyToOne(() => Meaning, (meaning) => meaning.examples, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'meaningId' })
  meaning: Relation<Meaning>;

  @Column({ type: 'text' })
  value: string;

  @Column({ type: 'varchar' })
  usage: string;
}
