import { BaseEntity, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import type { Relation } from 'typeorm';
import { Meaning } from './meaning.entity.js';
import { Domain } from './domain.entity.js';

@Entity('meaning_domains')
export class MeaningDomain extends BaseEntity {
  @PrimaryColumn()
  meaningId: number;

  @ManyToOne(() => Meaning, (meaning) => meaning.domains, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'meaningId' })
  meaning: Relation<Meaning>;

  @PrimaryColumn()
  domainId: number;

  @ManyToOne(() => Domain, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'domainId' })
  domain: Relation<Domain>;
}
