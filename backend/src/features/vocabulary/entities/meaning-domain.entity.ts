import { BaseEntity, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { Meaning } from './meaning.entity';
import { Domain } from './domain.entity';

@Entity('meaning_domains')
export class MeaningDomain extends BaseEntity {
  @PrimaryColumn()
  meaningId: number;

  @ManyToOne(() => Meaning, (meaning) => meaning.domains, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'meaningId' })
  meaning: Meaning;

  @PrimaryColumn()
  domainId: number;

  @ManyToOne(() => Domain, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'domainId' })
  domain: Domain;
}
