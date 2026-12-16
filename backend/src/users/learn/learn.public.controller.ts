import { BadRequestException, Body, Controller, ForbiddenException, Get, NotFoundException, Param, ParseIntPipe, Patch, Post, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsInt, IsOptional, Max, Min } from 'class-validator';
import { In } from 'typeorm';
import { AwardXp } from '../league/xp.js';
import { LearningStatus, UserWordProgress } from '../vocabulary/entities/user-word-progress.entity.js';
import { CourseLesson, CourseUnit, LessonProgress, UnitExam } from './entities/course.entity.js';
import { ContentItem, ContentProgress, ContentType, GrammarTopic } from './entities/library.entity.js';
import { Notification } from './entities/social.entity.js';
import { Requires } from '../core/decorators/requires.decorator.js';
import { SeedLearn } from './seed.js';

export class ResultDto {
  @ApiProperty()
  @IsInt()
  @Min(0)
  @Max(100)
  correct: number;

  @ApiProperty()
  @IsInt()
  @Min(1)
  @Max(100)
  total: number;
}

export class ContentFilterDto {
  @ApiProperty({ enum: ContentType, required: false })
  @IsEnum(ContentType)
  @IsOptional()
  type?: ContentType;
}

export class ContentProgressDto {
  @ApiProperty()
  @IsInt()
  @Min(0)
  @Max(100)
  percent: number;
}

const EXAM_REWARD = 50;

export async function Notify(userId: number, icon: string, title: string, text: string, link: string | null = null) {
  await Notification.save(Notification.create({ userId, icon, title: title.slice(0, 120), text: text.slice(0, 200), link }));
}

function Stars(correct: number, total: number) {
  const share = correct / total;
  return share >= 0.9 ? 3 : share >= 0.7 ? 2 : 1;
}

// Bo'limlar, darslar va foydalanuvchi holati: tugallangan / hozirgi / qulflangan
async function CourseState(userId: number) {
  await SeedLearn();
  const units = await CourseUnit.find({ relations: { lessons: true }, order: { position: 'ASC', lessons: { position: 'ASC' } } });
  const progress = await LessonProgress.findBy({ userId });
  const exams = await UnitExam.findBy({ userId });
  const done = new Map(progress.filter((x) => x.done).map((x) => [x.lessonId, x.stars]));

  let open = true;
  return units.map((unit) => {
    const unlocked = open;
    let previous = true;
    const lessons = unit.lessons.map((lesson) => {
      const finished = done.has(lesson.id);
      const status = !unlocked ? 'locked' : finished ? 'done' : previous ? 'current' : 'locked';
      previous = finished;
      return { id: lesson.id, position: lesson.position, title: lesson.title, icon: lesson.icon, total: lesson.exercises.length, stars: done.get(lesson.id) ?? 0, status };
    });
    const completed = lessons.every((x) => x.status === 'done');
    open = unlocked && completed;
    const exam = exams.find((x) => x.unitId === unit.id);
    return {
      id: unit.id,
      position: unit.position,
      title: unit.title,
      description: unit.description,
      level: unit.level,
      grammarSlug: unit.grammarSlug,
      status: !unlocked ? 'locked' : completed ? 'done' : 'current',
      doneCount: lessons.filter((x) => x.status === 'done').length,
      exam: exam ? { score: exam.score } : null,
      lessons,
    };
  });
}

@Controller('v1/course')
@ApiBearerAuth()
export class CoursePublicController {
  @Get()
  @Requires('course:get')
  async get(@Req() request: any) {
    const units = await CourseState(request.user.id);
    const current = units.find((x) => x.status === 'current') ?? units.at(-1) ?? null;
    return { current: current?.id ?? null, reward: EXAM_REWARD, units };
  }

  @Get('lessons/:id')
  @Requires('course:get')
  async lesson(@Req() request: any, @Param('id', ParseIntPipe) id: number) {
    const units = await CourseState(request.user.id);
    const unit = units.find((x) => x.lessons.some((l) => l.id === id));
    const state = unit?.lessons.find((x) => x.id === id);
    if (!unit || !state) {
      throw new NotFoundException('Lesson with given id does not exist');
    }
    if (state.status === 'locked') {
      throw new ForbiddenException('Lesson is locked');
    }
    const lesson = await CourseLesson.findOneByOrFail({ id });
    return { id: lesson.id, title: lesson.title, unit: { id: unit.id, position: unit.position, title: unit.title, level: unit.level }, exercises: lesson.exercises };
  }

  @Post('lessons/:id/finish')
  @Requires('course:update')
  async finish(@Req() request: any, @Param('id', ParseIntPipe) id: number, @Body() payload: ResultDto) {
    const userId = request.user.id;
    const units = await CourseState(userId);
    const unit = units.find((x) => x.lessons.some((l) => l.id === id));
    const state = unit?.lessons.find((x) => x.id === id);
    if (!unit || !state) {
      throw new NotFoundException('Lesson with given id does not exist');
    }
    if (state.status === 'locked') {
      throw new ForbiddenException('Lesson is locked');
    }
    if (payload.correct > payload.total) {
      throw new BadRequestException('Correct answers exceed total');
    }

    const stars = Stars(payload.correct, payload.total);
    const old = await LessonProgress.findOneBy({ userId, lessonId: id });
    await LessonProgress.save(LessonProgress.create({ ...(old ?? {}), userId, lessonId: id, done: true, stars: Math.max(stars, old?.stars ?? 0) }));

    const xp = old?.done ? 2 : 5 + stars * 2;
    await AwardXp(userId, xp);

    if (!old?.done && unit.lessons.filter((x) => x.status !== 'done').length === 1) {
      await Notify(userId, 'trophy', "Bo'lim tugallandi", `«${unit.title}» · imtihon ochildi`, '/course');
    }
    return { stars, xp };
  }

  // Bo'lim imtihoni: bo'limdagi barcha darslardan 10 ta savol
  @Get('units/:id/exam')
  @Requires('course:get')
  async exam(@Req() request: any, @Param('id', ParseIntPipe) id: number) {
    const unit = (await CourseState(request.user.id)).find((x) => x.id === id);
    if (!unit) {
      throw new NotFoundException('Unit with given id does not exist');
    }
    if (unit.status !== 'done') {
      throw new ForbiddenException('Finish all lessons first');
    }
    const lessons = await CourseLesson.findBy({ unitId: id });
    const all = lessons.flatMap((x) => x.exercises);
    const picked = all.sort(() => Math.random() - 0.5).slice(0, 10);
    return { id: unit.id, title: unit.title, level: unit.level, reward: EXAM_REWARD, exercises: picked };
  }

  @Post('units/:id/exam')
  @Requires('course:update')
  async passExam(@Req() request: any, @Param('id', ParseIntPipe) id: number, @Body() payload: ResultDto) {
    const userId = request.user.id;
    const unit = (await CourseState(userId)).find((x) => x.id === id);
    if (!unit || unit.status !== 'done') {
      throw new ForbiddenException('Finish all lessons first');
    }
    const score = Math.round((Math.min(payload.correct, payload.total) / payload.total) * 100);
    const passed = score >= 70;
    let reward = 0;
    if (passed && !unit.exam) {
      await UnitExam.save(UnitExam.create({ userId, unitId: id, score }));
      await AwardXp(userId, EXAM_REWARD);
      reward = EXAM_REWARD;
      await Notify(userId, 'medal', "Bo'lim imtihoni topshirildi", `«${unit.title}» · ${score}% · +${EXAM_REWARD} olmos`, '/course');
    }
    return { score, passed, reward };
  }
}

@Controller('v1/grammar')
@ApiBearerAuth()
export class GrammarPublicController {
  @Get()
  @Requires('grammar:get')
  async getAll() {
    await SeedLearn();
    const topics = await GrammarTopic.find({ order: { position: 'ASC' } });
    return topics.map(({ body, ...x }) => x);
  }

  @Get(':slug')
  @Requires('grammar:get')
  async get(@Param('slug') slug: string) {
    await SeedLearn();
    const topic = await GrammarTopic.findOneBy({ slug });
    if (!topic) {
      throw new NotFoundException('Grammar topic does not exist');
    }
    return topic;
  }
}

// Eng ko'p uchraydigan so'zlar: tanishlik foizini hisoblashda "biladi" deb olinadi
const COMMON = new Set(
  (
    'a an the and or but if so because as of to in on at by for with from up down out off over into about after before than then when while where who what which how why ' +
    'i you he she it we they me him her us them my your his its our their this that these those there here ' +
    'is are was were be been being am do does did done have has had will would can could should must may might shall ' +
    'not no yes all any some many much more most other another each every few little lot one two three five six first last next new old ' +
    'good great small big long short high low fast best better only also very just still even again always often usually never ' +
    'go goes went get got take takes make made know think see look come came give find tell ask use work call try feel leave put keep let begin help talk turn start show hear play run move live buy pay ' +
    'day days week weeks year years time minute minutes way people man woman world life place thing friend home house room city train ticket station money water tea food ' +
    'like want need say said says remember follow ready simple short open friendly clear end ' +
    "can't don't isn't it's i'm you'll we're that's let's " +
    'too well really maybe sure because until since both such same own few just ago yet already soon later today tomorrow yesterday night morning evening ' +
    'year month hour second name word words question answer story part test card bag shop street road car bus plane flight airport hotel cafe coffee family mother father child children school student teacher job office company team ' +
    'book read write speak listen watch learn study teach travel visit stay sleep eat drink sit stand walk open close wait send bring hold carry sign check ask fix break ' +
    'important different possible usually also together important easy hard free full main real right wrong true sure late early far near carefully usually ' +
    'first second third four seven eight nine ten twenty hundred thousand half everyone someone something anything nothing everything people person way life'
  ).split(' '),
);

async function KnownWords(userId: number) {
  const progress = await UserWordProgress.find({ where: { userId, status: In([LearningStatus.Learning, LearningStatus.Mastered]) }, relations: { word: true } });
  return new Set(progress.map((x) => x.word.normalizedValue.toLowerCase()));
}

function Familiarity(body: string, known: Set<string>) {
  const tokens = body.toLowerCase().match(/[a-z]+(?:['’][a-z]+)?/g) ?? [];
  if (!tokens.length) return 0;
  const hit = tokens.filter((t) => COMMON.has(t) || known.has(t) || known.has(t.replace(/s$/, ''))).length;
  return Math.round((hit / tokens.length) * 100);
}

@Controller('v1/content')
@ApiBearerAuth()
export class ContentPublicController {
  @Get()
  @Requires('content:get')
  async getAll(@Req() request: any, @Query() filter: ContentFilterDto) {
    await SeedLearn();
    const userId = request.user.id;
    const items = await ContentItem.find({ where: filter.type ? { type: filter.type } : {}, order: { featured: 'DESC', id: 'ASC' } });
    const known = await KnownWords(userId);
    const progress = await ContentProgress.findBy({ userId });
    return items.map(({ body, words, ...x }) => ({
      ...x,
      familiarity: Familiarity(body, known),
      progress: progress.find((p) => p.contentId === x.id)?.percent ?? 0,
      updatedAt: progress.find((p) => p.contentId === x.id)?.updatedAt ?? null,
    }));
  }

  @Get(':id')
  @Requires('content:get')
  async get(@Req() request: any, @Param('id', ParseIntPipe) id: number) {
    await SeedLearn();
    const item = await ContentItem.findOneBy({ id });
    if (!item) {
      throw new NotFoundException('Content with given id does not exist');
    }
    const progress = await ContentProgress.findOneBy({ userId: request.user.id, contentId: id });
    return { ...item, familiarity: Familiarity(item.body, await KnownWords(request.user.id)), progress: progress?.percent ?? 0 };
  }

  @Patch(':id/progress')
  @Requires('content:update')
  async progress(@Req() request: any, @Param('id', ParseIntPipe) id: number, @Body() payload: ContentProgressDto) {
    const userId = request.user.id;
    if (!(await ContentItem.existsBy({ id }))) {
      throw new NotFoundException('Content with given id does not exist');
    }
    const old = await ContentProgress.findOneBy({ userId, contentId: id });
    const percent = Math.max(payload.percent, old?.percent ?? 0);
    await ContentProgress.save(ContentProgress.create({ ...(old ?? {}), userId, contentId: id, percent }));
    if (percent === 100 && (old?.percent ?? 0) < 100) {
      await AwardXp(userId, 5);
    }
    return { percent };
  }
}
