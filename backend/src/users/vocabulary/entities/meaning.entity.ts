import { BaseEntity, Column, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import type { Relation } from 'typeorm';
import { Word } from './word.entity.js';
import { Example } from './example.entity.js';
import { MeaningRelation } from './meaning-relation.entity.js';
import { MeaningDomain } from './meaning-domain.entity.js';
import { Translation } from './translation.entity.js';
import { MeaningProperty } from './meaning-property.entity.js';

export enum CefrLevel {
  A1 = 'a1',
  A2 = 'a2',
  B1 = 'b1',
  B2 = 'b2',
  C1 = 'c1',
  C2 = 'c2',
}

@Entity('meanings')
export class Meaning extends BaseEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  wordId: number;

  @ManyToOne(() => Word, (word) => word.meanings, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'wordId' })
  word: Relation<Word>;

  @Column({ type: 'varchar', length: 128, nullable: true })
  shortValue: string | null;

  @Column({ type: 'varchar' })
  value: string;

  @Column({ type: 'varchar', nullable: true })
  normalizedValue: string | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @Column({ type: 'enum', enum: CefrLevel, nullable: true })
  cefrLevel: CefrLevel | null;

  @Column({ default: 1 })
  position: number;

  @OneToMany(() => Example, (example) => example.meaning)
  examples: Relation<Example[]>;

  @OneToMany(() => MeaningDomain, (x) => x.meaning)
  domains: Relation<MeaningDomain[]>;

  @OneToMany(() => Translation, (translation) => translation.meaning)
  translations: Relation<Translation[]>;

  @OneToMany(() => MeaningProperty, (x) => x.meaning)
  properties: Relation<MeaningProperty[]>;

  @OneToMany(() => MeaningRelation, (relation) => relation.sourceMeaning)
  relations: Relation<MeaningRelation[]>;
}
