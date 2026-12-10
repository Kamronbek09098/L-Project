import { BaseEntity, Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import type { Relation } from 'typeorm';
import { PartOfSpeech } from './part-of-speech.entity.js';
import { Language } from './language.entity.js';

export enum ThesaurusRelationType {
  Synonym = 'synonym',
  Antonym = 'antonym',
  Hypernym = 'hypernym',
  Hyponym = 'hyponym',
  PartMeronym = 'partMeronym',
  MemberMeronym = 'memberMeronym',
  SubstanceMeronym = 'substanceMeronym',
  PartHolonym = 'partHolonym',
  MemberHolonym = 'memberHolonym',
  SubstanceHolonym = 'substanceHolonym',
  Troponym = 'troponym',
  CauseOf = 'causeOf',
  Entails = 'entails',
  SeeAlso = 'seeAlso',
}

export const ReverseRelationType: Partial<Record<ThesaurusRelationType, ThesaurusRelationType>> = {
  [ThesaurusRelationType.Synonym]: ThesaurusRelationType.Synonym,
  [ThesaurusRelationType.Antonym]: ThesaurusRelationType.Antonym,
  [ThesaurusRelationType.Hypernym]: ThesaurusRelationType.Hyponym,
  [ThesaurusRelationType.Hyponym]: ThesaurusRelationType.Hypernym,
  [ThesaurusRelationType.PartMeronym]: ThesaurusRelationType.PartHolonym,
  [ThesaurusRelationType.PartHolonym]: ThesaurusRelationType.PartMeronym,
  [ThesaurusRelationType.MemberMeronym]: ThesaurusRelationType.MemberHolonym,
  [ThesaurusRelationType.MemberHolonym]: ThesaurusRelationType.MemberMeronym,
  [ThesaurusRelationType.SubstanceMeronym]: ThesaurusRelationType.SubstanceHolonym,
  [ThesaurusRelationType.SubstanceHolonym]: ThesaurusRelationType.SubstanceMeronym,
  [ThesaurusRelationType.SeeAlso]: ThesaurusRelationType.SeeAlso,
};

@Entity('relation_rules')
@Index(['sourcePartOfSpeechId', 'targetPartOfSpeechId', 'relationType'], { unique: true })
export class RelationRule extends BaseEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  languageId: number;

  @ManyToOne(() => Language, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'languageId' })
  language: Relation<Language>;

  @Column()
  sourcePartOfSpeechId: number;

  @ManyToOne(() => PartOfSpeech, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'sourcePartOfSpeechId' })
  sourcePartOfSpeech: Relation<PartOfSpeech>;

  @Column()
  targetPartOfSpeechId: number;

  @ManyToOne(() => PartOfSpeech, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'targetPartOfSpeechId' })
  targetPartOfSpeech: Relation<PartOfSpeech>;

  @Column({ type: 'enum', enum: ThesaurusRelationType })
  relationType: ThesaurusRelationType;
}
