import { BaseEntity, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import type { Relation } from 'typeorm';
import { Property } from './property.entity.js';
import { Meaning } from './meaning.entity.js';

@Entity('meaning_properties')
export class MeaningProperty extends BaseEntity {
  @PrimaryColumn()
  meaningId: number;

  @ManyToOne(() => Meaning, (meaning) => meaning.properties, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'meaningId' })
  meaning: Relation<Meaning>;

  @PrimaryColumn()
  propertyId: number;

  @ManyToOne(() => Property, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'propertyId' })
  property: Relation<Property>;
}
