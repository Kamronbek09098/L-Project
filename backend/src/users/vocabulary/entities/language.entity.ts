import { BaseEntity, Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('languages')
export class Language extends BaseEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 64, unique: true })
  title: string;

  @Column({ length: 64, unique: true })
  nativeTitle: string;

  @Column({ length: 8, unique: true })
  shortCode: string;

  @Column({ default: false })
  isRtl: boolean;
}
