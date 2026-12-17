import { Body, Controller, Get, NotFoundException, Param, ParseIntPipe, Patch, Post, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiProperty } from '@nestjs/swagger';
import { ArrayMaxSize, IsArray, IsBoolean, IsEnum, IsIn, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';
import { In, MoreThanOrEqual, Not } from 'typeorm';
import { User } from '../auth/entities/user.entity.js';
import { PublicUser } from '../auth/user/me.public.controller.js';
import { Requires } from '../core/decorators/requires.decorator.js';
import { Duel, DuelStatus } from '../duel/entities/duel.entity.js';
import { LeagueMember } from '../league/entities/league-member.entity.js';
import { AwardXp, CurrentStreak, GetMember, Today } from '../league/xp.js';
import { LearningStatus, UserWordProgress } from '../vocabulary/entities/user-word-progress.entity.js';
import { AskJson, SpendOne } from '../ai/ai.js';
import { SaveMistake } from '../ai/ai.public.controller.js';
import { MistakeCategory } from '../ai/entities/mistake.entity.js';
import { LessonProgress, UnitExam } from './entities/course.entity.js';
import {
  ActivityDay,
  CommunityComment,
  CommunityGroup,
  CommunityGroupMember,
  CommunityLike,
  CommunityPost,
  JournalEntry,
  type JournalFix,
  Notification,
  PostType,
  UserProfile,
} from './entities/social.entity.js';
import { Notify } from './learn.public.controller.js';
import { SeedLearn } from './seed.js';

export class PostFilterDto {
  @ApiProperty({ enum: PostType, required: false })
  @IsEnum(PostType)
  @IsOptional()
  type?: PostType;
}

export class PostCreateDto {
  @ApiProperty({ enum: PostType })
  @IsEnum(PostType)
  type: PostType;

  @ApiProperty()
  @IsString()
  @MinLength(3)
  @MaxLength(500)
  text: string;
}

export class CommentCreateDto {
  @ApiProperty()
  @IsString()
  @MinLength(1)
  @MaxLength(500)
  text: string;
}

export const JOURNAL_TOPICS = ['Bugun nima qildingiz?', 'Sevimli joyingiz', 'Kelajak rejalari'];

export class JournalCreateDto {
  @ApiProperty({ enum: JOURNAL_TOPICS })
  @IsIn(JOURNAL_TOPICS)
  topic: string;

  @ApiProperty()
  @IsString()
  @MinLength(10)
  @MaxLength(2000)
  text: string;
}

export const GOALS = ['travel', 'career', 'exam', 'move', 'talk', 'hobby'];

export class ProfileUpdateDto {
  @ApiProperty({ enum: GOALS, required: false })
  @IsIn(GOALS)
  @IsOptional()
  goal?: string;

  @ApiProperty({ type: [String], required: false })
  @IsArray()
  @ArrayMaxSize(12)
  @IsString({ each: true })
  @MaxLength(32, { each: true })
  @IsOptional()
  interests?: string[];

  @ApiProperty({ required: false })
  @IsInt()
  @IsIn([5, 10, 20, 30])
  @IsOptional()
  dailyMinutes?: number;

  @ApiProperty({ required: false })
  @IsIn(['A1', 'A2', 'B1', 'B2', 'C1'])
  @IsOptional()
  level?: string;

  @ApiProperty({ required: false })
  @Matches(/^([01][0-9]|2[0-3]):[0-5][0-9]$/)
  @IsOptional()
  reminder?: string;

  @ApiProperty({ required: false })
  @IsBoolean()
  @IsOptional()
  duelAlerts?: boolean;
}

async function Profile(userId: number) {
  const profile = await UserProfile.findOneBy({ userId });
  if (profile) return profile;
  return UserProfile.save(UserProfile.create({ userId })).catch(() => UserProfile.findOneByOrFail({ userId }));
}

async function Rank(member: LeagueMember | null) {
  if (!member) return null;
  return (await LeagueMember.countBy({ leagueId: member.leagueId, weeklyXp: MoreThanOrEqual(member.weeklyXp + 1) })) + 1;
}

// Profil statistikasi va nishonlar (o'z profili ham, ochiq profil ham)
async function Summary(userId: number) {
  const member = await GetMember(userId);
  const rank = await Rank(member);
  const mastered = await UserWordProgress.countBy({ userId, status: LearningStatus.Mastered });
  const words = await UserWordProgress.countBy({ userId });
  const duels = await Duel.find({ where: [{ challengerId: userId, status: DuelStatus.Finished }, { opponentId: userId, status: DuelStatus.Finished }] });
  const lessons = await LessonProgress.countBy({ userId, done: true });
  const exams = await UnitExam.countBy({ userId });
  const journals = await JournalEntry.countBy({ userId });
  const posts = await CommunityPost.countBy({ userId });
  const streak = CurrentStreak(member);
  const best = Math.max(streak, member?.streak ?? 0);
  const totalXp = member?.totalXp ?? 0;
  const won = duels.filter((x) => x.winnerId === userId).length;

  const badges = [
    { id: 'lesson-1', title: 'Birinchi dars', icon: 'gradcap', done: lessons >= 1 },
    { id: 'streak-7', title: '7 kun', icon: 'flame', done: best >= 7 },
    { id: 'streak-40', title: '40 kun', icon: 'fire', done: best >= 40 },
    { id: 'words-100', title: '100 so‘z', icon: 'book', done: words >= 100 },
    { id: 'words-1000', title: '1000 so‘z', icon: 'books', done: words >= 1000 },
    { id: 'duel-1', title: 'Birinchi g‘alaba', icon: 'medal', done: won >= 1 },
    { id: 'duel-50', title: '50 duel', icon: 'gamepad', done: duels.length >= 50 },
    { id: 'unit-1', title: 'Bo‘lim imtihoni', icon: 'star3', done: exams >= 1 },
    { id: 'journal-7', title: 'Yozuvchi', icon: 'pencil', done: journals >= 7 },
    { id: 'post-1', title: 'Hamjamiyat', icon: 'people', done: posts >= 1 },
    { id: 'top-3', title: 'Top-3', icon: 'trophy', done: rank !== null && rank <= 3 && (member?.weeklyXp ?? 0) > 0 },
    { id: 'xp-1000', title: 'Chempion', icon: 'crown', done: totalXp >= 1000 },
  ];

  return {
    streak,
    totalXp,
    words,
    mastered,
    league: member ? { title: member.league.title, icon: member.league.icon } : null,
    rank,
    duels: { total: duels.length, won },
    badges,
  };
}

@Controller('v1/profile')
@ApiBearerAuth()
export class ProfilePublicController {
  @Get('me')
  @Requires('profile:get')
  async me(@Req() request: any) {
    const userId = request.user.id;
    const since = new Date(`${Today()}T00:00:00Z`);
    since.setUTCDate(since.getUTCDate() - 365);
    const activity = await ActivityDay.find({ where: { userId, date: MoreThanOrEqual(since.toISOString().slice(0, 10)) }, order: { date: 'ASC' } });
    return { profile: await Profile(userId), summary: await Summary(userId), activity: activity.map((x) => ({ date: x.date, xp: x.xp })) };
  }

  @Patch('me')
  @Requires('profile:update')
  async update(@Req() request: any, @Body() payload: ProfileUpdateDto) {
    const profile = await Profile(request.user.id);
    Object.assign(profile, Object.fromEntries(Object.entries(payload).filter(([, v]) => v !== undefined)));
    return UserProfile.save(profile);
  }

  @Get(':username')
  @Requires('profile:get')
  async get(@Param('username') username: string) {
    const user = await User.findOneBy({ username });
    if (!user) {
      throw new NotFoundException('User does not exist');
    }
    const profile = await Profile(user.id);
    const recent = await Duel.find({ where: [{ challengerId: user.id, status: DuelStatus.Finished }, { opponentId: user.id, status: DuelStatus.Finished }], relations: { challenger: true, opponent: true }, order: { finishedAt: 'DESC' }, take: 3 });
    const lessons = await LessonProgress.find({ where: { userId: user.id, done: true }, relations: { lesson: true }, order: { createdAt: 'DESC' }, take: 3 });

    const activity = [
      ...recent.map((d) => {
        const mine = d.challengerId === user.id;
        const rival = mine ? d.opponent : d.challenger;
        const a = mine ? d.challengerScore : d.opponentScore;
        const b = mine ? d.opponentScore : d.challengerScore;
        const text = d.winnerId === user.id ? `Duelda ${rival.firstName}’ni ${a}:${b} hisobida yutdi` : `${rival.firstName} bilan duel · ${a}:${b}`;
        return { icon: 'gamepad', text, date: d.finishedAt ?? d.createdAt };
      }),
      ...lessons.map((x) => ({ icon: 'gradcap', text: `«${x.lesson.title}» darsini tugatdi`, date: x.createdAt })),
    ].sort((x, y) => +new Date(y.date) - +new Date(x.date));

    return { user: PublicUser(user), profile: { level: profile.level, goal: profile.goal, interests: profile.interests }, summary: await Summary(user.id), activity };
  }
}

@Controller('v1/community')
@ApiBearerAuth()
export class CommunityPublicController {
  @Get('posts')
  @Requires('community:get')
  async posts(@Req() request: any, @Query() filter: PostFilterDto) {
    const posts = await CommunityPost.find({ where: filter.type ? { type: filter.type } : {}, relations: { user: true }, order: { createdAt: 'DESC' }, take: 30 });
    const liked = posts.length ? await CommunityLike.findBy({ userId: request.user.id, postId: In(posts.map((x) => x.id)) }) : [];
    const profiles = posts.length ? await UserProfile.findBy({ userId: In([...new Set(posts.map((x) => x.userId))]) }) : [];
    return posts.map(({ user, ...x }) => ({
      ...x,
      user: PublicUser(user),
      level: profiles.find((p) => p.userId === user.id)?.level ?? null,
      liked: liked.some((l) => l.postId === x.id),
      mine: x.userId === request.user.id,
    }));
  }

  @Post('posts')
  @Requires('community:create')
  async create(@Req() request: any, @Body() payload: PostCreateDto) {
    return CommunityPost.save(CommunityPost.create({ userId: request.user.id, type: payload.type, text: payload.text.trim() }));
  }

  @Post('posts/:id/like')
  @Requires('community:create')
  async like(@Req() request: any, @Param('id', ParseIntPipe) id: number) {
    const userId = request.user.id;
    const post = await CommunityPost.findOneBy({ id });
    if (!post) {
      throw new NotFoundException('Post does not exist');
    }
    const old = await CommunityLike.findOneBy({ userId, postId: id });
    if (old) {
      await CommunityLike.remove(old);
    } else {
      await CommunityLike.save(CommunityLike.create({ userId, postId: id }));
      if (post.userId !== userId) {
        const user = await User.findOneByOrFail({ id: userId });
        await Notify(post.userId, 'star', `${user.firstName} postingizni yoqtirdi`, `«${post.text.slice(0, 40)}…»`, '/community');
      }
    }
    post.likes = await CommunityLike.countBy({ postId: id });
    await CommunityPost.save(post);
    return { likes: post.likes, liked: !old };
  }

  @Get('posts/:id/comments')
  @Requires('community:get')
  async comments(@Param('id', ParseIntPipe) id: number) {
    const comments = await CommunityComment.find({ where: { postId: id }, relations: { user: true }, order: { createdAt: 'ASC' } });
    return comments.map(({ user, ...x }) => ({ ...x, user: PublicUser(user) }));
  }

  @Post('posts/:id/comments')
  @Requires('community:create')
  async comment(@Req() request: any, @Param('id', ParseIntPipe) id: number, @Body() payload: CommentCreateDto) {
    const userId = request.user.id;
    const post = await CommunityPost.findOneBy({ id });
    if (!post) {
      throw new NotFoundException('Post does not exist');
    }
    const comment = await CommunityComment.save(CommunityComment.create({ postId: id, userId, text: payload.text.trim() }));
    post.comments = await CommunityComment.countBy({ postId: id });
    await CommunityPost.save(post);
    if (post.userId !== userId) {
      const user = await User.findOneByOrFail({ id: userId });
      await Notify(post.userId, 'pencil', `${user.firstName} izoh qoldirdi`, payload.text.trim(), '/community');
    }
    return comment;
  }

  @Get('groups')
  @Requires('community:get')
  async groups(@Req() request: any) {
    await SeedLearn();
    const groups = await CommunityGroup.find({ order: { id: 'ASC' } });
    const members = await CommunityGroupMember.find();
    return groups.map((g) => ({
      ...g,
      members: members.filter((m) => m.groupId === g.id).length,
      joined: members.some((m) => m.groupId === g.id && m.userId === request.user.id),
    }));
  }

  @Post('groups/:id/join')
  @Requires('community:create')
  async join(@Req() request: any, @Param('id', ParseIntPipe) id: number) {
    const userId = request.user.id;
    if (!(await CommunityGroup.existsBy({ id }))) {
      throw new NotFoundException('Group does not exist');
    }
    const old = await CommunityGroupMember.findOneBy({ userId, groupId: id });
    if (old) {
      await CommunityGroupMember.remove(old);
    } else {
      await CommunityGroupMember.save(CommunityGroupMember.create({ userId, groupId: id }));
    }
    return { joined: !old, members: await CommunityGroupMember.countBy({ groupId: id }) };
  }

  // Suhbatdosh: boshqa faol foydalanuvchilar
  @Get('partners')
  @Requires('community:get')
  async partners(@Req() request: any) {
    const users = await User.find({ where: { id: Not(request.user.id) }, order: { id: 'DESC' }, take: 6 });
    const profiles = users.length ? await UserProfile.findBy({ userId: In(users.map((x) => x.id)) }) : [];
    return users.map((u) => {
      const p = profiles.find((x) => x.userId === u.id);
      return { ...PublicUser(u), level: p?.level ?? null, goal: p?.goal ?? null };
    });
  }
}

type JournalAnswer = { corrected: string; fixes: JournalFix[] };

const JOURNAL_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['corrected', 'fixes'],
  properties: {
    corrected: { type: 'string', description: 'The whole text with only real mistakes fixed, keeping the author’s words where possible' },
    fixes: {
      type: 'array',
      maxItems: 8,
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['wrong', 'correct', 'note'],
        properties: {
          wrong: { type: 'string', description: 'Short wrong fragment, e.g. "go"' },
          correct: { type: 'string', description: 'Its correction, e.g. "went"' },
          note: { type: 'string', description: 'One short sentence in Uzbek (Latin) explaining why' },
        },
      },
    },
  },
};

function Words(text: string) {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function JournalStreak(dates: string[]) {
  const set = new Set(dates);
  const day = new Date(`${Today()}T00:00:00Z`);
  if (!set.has(Today())) day.setUTCDate(day.getUTCDate() - 1);
  let streak = 0;
  while (set.has(day.toISOString().slice(0, 10))) {
    streak = streak + 1;
    day.setUTCDate(day.getUTCDate() - 1);
  }
  return streak;
}

@Controller('v1/journal')
@ApiBearerAuth()
export class JournalPublicController {
  @Get()
  @Requires('journal:get')
  async getAll(@Req() request: any) {
    const entries = await JournalEntry.find({ where: { userId: request.user.id }, order: { createdAt: 'DESC' } });
    return {
      topics: JOURNAL_TOPICS,
      streak: JournalStreak(entries.map((x) => x.date)),
      totalWords: entries.reduce((sum, x) => sum + x.words, 0),
      week: [...Array(7)].map((_, i) => {
        const day = new Date(`${Today()}T00:00:00Z`);
        day.setUTCDate(day.getUTCDate() - (6 - i));
        const date = day.toISOString().slice(0, 10);
        return { date, done: entries.some((x) => x.date === date) };
      }),
      items: entries.slice(0, 20),
    };
  }

  @Post()
  @Requires('journal:create')
  async create(@Req() request: any, @Body() payload: JournalCreateDto) {
    const userId = request.user.id;
    await SpendOne(userId);
    const instructions = [
      'You are "AI Yor", an English writing tutor for Uzbek learners.',
      `The learner wrote a short diary entry on the topic "${payload.topic}".`,
      'Fix only real grammar and word-choice mistakes. Keep the meaning and style. Explanations must be in Uzbek (Latin script).',
    ].join('\n');
    const answer = await AskJson<JournalAnswer>('journal_check', instructions, [{ role: 'user', content: payload.text }], JOURNAL_SCHEMA, 1500);

    const entry = await JournalEntry.save(
      JournalEntry.create({ userId, topic: payload.topic, text: payload.text.trim(), corrected: answer.corrected, fixes: answer.fixes, words: Words(payload.text), date: Today() }),
    );
    for (const fix of answer.fixes) {
      if (fix.wrong && fix.correct) {
        await SaveMistake(userId, MistakeCategory.Grammar, 'Kundalik', fix);
      }
    }
    await AwardXp(userId, 5);
    return entry;
  }
}

@Controller('v1/notifications')
@ApiBearerAuth()
export class NotificationPublicController {
  @Get()
  @Requires('notification:get')
  async getAll(@Req() request: any) {
    const userId = request.user.id;
    const profile = await Profile(userId);
    const member = await GetMember(userId);
    const live: { key: string; icon: string; title: string; text: string; link: string; date: Date }[] = [];

    const streak = CurrentStreak(member);
    if (member && streak > 0 && member.lastActiveDate !== Today()) {
      live.push({ key: 'streak', icon: 'flame', title: 'Streak xavf ostida!', text: `Bugun hali mashq qilmadingiz — ${streak} kunlik seriyani saqlang`, link: '/review', date: new Date() });
    }
    if (profile.duelAlerts) {
      const invites = await Duel.find({ where: { opponentId: userId, status: DuelStatus.Pending }, relations: { challenger: true }, order: { createdAt: 'DESC' } });
      for (const d of invites) {
        live.push({ key: `duel-${d.id}`, icon: 'gamepad', title: `${d.challenger.firstName} sizni duelga chaqirdi`, text: `${d.questionCount} savol`, link: '/games/duel', date: d.createdAt });
      }
    }
    const rank = await Rank(member);
    if (member && rank && member.weeklyXp > 0) {
      live.push({ key: 'league', icon: 'trophy', title: `${member.league.title.replace(/ liga$/i, '')} ligada ${rank}-o‘rin`, text: 'Hafta yakshanba kuni yakunlanadi', link: '/league', date: new Date() });
    }

    const stored = await Notification.find({ where: { userId }, order: { createdAt: 'DESC' }, take: 40 });
    const items = [
      ...live.map((x) => ({ id: null, ...x, read: false })),
      ...stored.map((x) => ({ id: x.id, key: `n-${x.id}`, icon: x.icon, title: x.title, text: x.text, link: x.link, date: x.createdAt, read: x.read })),
    ];
    return {
      unread: items.filter((x) => !x.read).length,
      settings: { reminder: profile.reminder, duelAlerts: profile.duelAlerts },
      items,
    };
  }

  @Patch('read-all')
  @Requires('notification:update')
  async readAll(@Req() request: any) {
    await Notification.update({ userId: request.user.id, read: false }, { read: true });
    return { ok: true };
  }
}
