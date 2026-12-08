import { BaseEntity, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { Meaning } from './meaning.entity';
import { ThesaurusRelationType } from './relation-rule.entity';

@Entity('meaning_relations')
export class MeaningRelation extends BaseEntity {
  @PrimaryColumn()
  sourceMeaningId: number;

  @ManyToOne(() => Meaning, (meaning) => meaning.relations, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'sourceMeaningId' })
  sourceMeaning: Meaning;

  @PrimaryColumn()
  targetMeaningId: number;

  @ManyToOne(() => Meaning, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'targetMeaningId' })
  targetMeaning: Meaning;

  @PrimaryColumn({ type: 'enum', enum: ThesaurusRelationType })
  relationType: ThesaurusRelationType;
}
