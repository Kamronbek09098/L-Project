import { BaseEntity, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import type { Relation } from 'typeorm';
import { Meaning } from './meaning.entity.js';
import { ThesaurusRelationType } from './relation-rule.entity.js';

@Entity('meaning_relations')
export class MeaningRelation extends BaseEntity {
  @PrimaryColumn()
  sourceMeaningId: number;

  @ManyToOne(() => Meaning, (meaning) => meaning.relations, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'sourceMeaningId' })
  sourceMeaning: Relation<Meaning>;

  @PrimaryColumn()
  targetMeaningId: number;

  @ManyToOne(() => Meaning, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'targetMeaningId' })
  targetMeaning: Relation<Meaning>;

  @PrimaryColumn({ type: 'enum', enum: ThesaurusRelationType })
  relationType: ThesaurusRelationType;
}
