import { BaseEntity, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { PartOfSpeech } from './part-of-speech.entity';
import { PropertyCategory } from './property-category.entity';

@Entity('pos_property_categories')
export class PartOfSpeechPropertyCategory extends BaseEntity {
  @PrimaryColumn()
  partOfSpeechId: number;

  @ManyToOne(() => PartOfSpeech, (pos) => pos.propertyCategories, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'partOfSpeechId' })
  partOfSpeech: PartOfSpeech;

  @PrimaryColumn()
  propertyCategoryId: number;

  @ManyToOne(() => PropertyCategory, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'propertyCategoryId' })
  propertyCategory: PropertyCategory;
}
