import { BaseEntity, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import type { Relation } from 'typeorm';
import { PartOfSpeech } from './part-of-speech.entity.js';
import { PropertyCategory } from './property-category.entity.js';

@Entity('pos_property_categories')
export class PartOfSpeechPropertyCategory extends BaseEntity {
  @PrimaryColumn()
  partOfSpeechId: number;

  @ManyToOne(() => PartOfSpeech, (pos) => pos.propertyCategories, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'partOfSpeechId' })
  partOfSpeech: Relation<PartOfSpeech>;

  @PrimaryColumn()
  propertyCategoryId: number;

  @ManyToOne(() => PropertyCategory, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'propertyCategoryId' })
  propertyCategory: Relation<PropertyCategory>;
}
