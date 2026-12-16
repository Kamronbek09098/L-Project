import { BaseEntity, Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import type { Relation } from 'typeorm';
import { User } from '../../auth/entities/user.entity.js';

// Dars mashqi: gapdagi bo'sh joyni variantlardan to'ldirish
export type Exercise = { prompt: string; sentence: string; options: string[]; answer: number; uz: string };

// Kurs bo'limi ("4-bo'lim: Sayohatda muloqot")
@Entity('course_units')
export class CourseUnit extends BaseEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true })
  position: number;

  @Column({ length: 64 })
  title: string;

  @Column({ length: 200 })
  description: string;

  @Column({ length: 4 })
  level: string;

  // Bo'lim qo'llanmasi: grammatika mavzusi
  @Column({ type: 'varchar', length: 64, nullable: true })
  grammarSlug: string | null;

  @OneToMany(() => CourseLesson, (x) => x.unit)
  lessons: Relation<CourseLesson[]>;
}

@Entity('course_lessons')
export class CourseLesson extends BaseEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  unitId: number;

  @ManyToOne(() => CourseUnit, (x) => x.lessons, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'unitId' })
  unit: Relation<CourseUnit>;

  @Column()
  position: number;

  @Column({ length: 64 })
  title: string;

  @Column({ length: 32 })
  icon: string;

  @Column({ type: 'jsonb' })
  exercises: Exercise[];
}

// Foydalanuvchining dars natijasi
@Entity('lesson_progress')
@Index(['userId', 'lessonId'], { unique: true })
export class LessonProgress extends BaseEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  userId: number;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: Relation<User>;

  @Column()
  lessonId: number;

  @ManyToOne(() => CourseLesson, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'lessonId' })
  lesson: Relation<CourseLesson>;

  // 0-3 yulduz
  @Column({ default: 0 })
  stars: number;

  @Column({ default: false })
  done: boolean;

  @CreateDateColumn()
  createdAt: Date;
}

// Bo'lim imtihoni topshirilganmi (mukofot bir marta beriladi)
@Entity('unit_exams')
@Index(['userId', 'unitId'], { unique: true })
export class UnitExam extends BaseEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  userId: number;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: Relation<User>;

  @Column()
  unitId: number;

  @ManyToOne(() => CourseUnit, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'unitId' })
  unit: Relation<CourseUnit>;

  @Column()
  score: number;

  @CreateDateColumn()
  createdAt: Date;
}
