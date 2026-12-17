import { BadRequestException, Body, Controller, Get, Patch, Post, Query, Req, UnauthorizedException } from '@nestjs/common';
import { ApiBearerAuth, ApiProperty } from '@nestjs/swagger';
import { IsDateString, IsEnum, IsIn, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';
import { ILike, In, MoreThanOrEqual, Not } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { Gender, User } from '../entities/user.entity.js';
import { Requires } from '../../core/decorators/requires.decorator.js';
import { GetUserPermissions } from '../../core/guards/authentication.guard.js';
import { AwardXp, CurrentStreak, GetMember, Today } from '../../league/xp.js';
import { LearningStatus, UserWordProgress } from '../../vocabulary/entities/user-word-progress.entity.js';
import { WordListCategory } from '../../vocabulary/entities/word-list-category.entity.js';
import { WordList } from '../../vocabulary/entities/word-list.entity.js';
import { Subscription, SubscriptionStatus } from '../../premium/entities/subscription.entity.js';
import { Duel, DuelStatus } from '../../duel/entities/duel.entity.js';
import { LeagueMember } from '../../league/entities/league-member.entity.js';
import { DeviceSession, DeviceStatus } from '../entities/device-session.entity.js';

export class MeUpdateDto {
  @ApiProperty({ required: false })
  @IsString()
  @MinLength(1)
  @MaxLength(32)
  @IsOptional()
  firstName?: string;

  @ApiProperty({ required: false })
  @IsString()
  @MinLength(1)
  @MaxLength(32)
  @IsOptional()
  lastName?: string;

  @ApiProperty({ required: false })
  @IsString()
  @Matches(/^\+?[0-9]{7,15}$/)
  @IsOptional()
  phoneNumber?: string;

  @ApiProperty({ required: false })
  @IsString()
  @MaxLength(256)
  @IsOptional()
  profileImage?: string;

  @ApiProperty({ required: false })
  @IsString()
  @Matches(/^[a-zA-Z0-9_.]{3,64}$/)
  @IsOptional()
  username?: string;

  @ApiProperty({ required: false, enum: Gender })
  @IsEnum(Gender)
  @IsOptional()
  gender?: Gender;

  @ApiProperty({ required: false, example: '2005-01-31' })
  @IsDateString()
  @IsOptional()
  birthDate?: string;

  @ApiProperty({ required: false })
  @IsString()
  @MaxLength(100)
  @IsOptional()
  currentPassword?: string;

  @ApiProperty({ required: false })
  @IsString()
  @MinLength(6)
  @MaxLength(100)
  @IsOptional()
  newPassword?: string;
}

export class MeXpDto {
  @ApiProperty({ description: 'Bir martada 1–50 XP' })
  @IsInt()
  @Min(1)
  @Max(50)
  amount: number;

  @ApiProperty({ enum: ['review', 'game', 'word-rain', 'list'] })
  @IsIn(['review', 'game', 'word-rain', 'list'])
  source: string;
}

export class UserSearchDto {
  @ApiProperty()
  @IsString()
  @MinLength(2)
  @MaxLength(64)
  q: string;
}

function UserId(request: any): number {
  if (!request.user) {
    throw new UnauthorizedException('Login required');
  }
  return request.user.id;
}

export function PublicUser(user: User) {
  return { id: user.id, username: user.username, firstName: user.firstName, lastName: user.lastName, profileImage: user.profileImage };
}

@Controller('v1/me')
@ApiBearerAuth()
export class MePublicController {
  @Get()
  @Requires('me:get')
  async get(@Req() request: any) {
    const userId = UserId(request);
    const user = await User.findOneByOrFail({ id: userId });
    const member = await GetMember(userId);

    const subscription = await Subscription.findOne({
      where: { userId: userId, status: SubscriptionStatus.Active, endDate: MoreThanOrEqual(Today()) },
      relations: { plan: true },
      order: { endDate: 'DESC' },
    });

    let rank: number | null = null;
    if (member) {
      rank = (await LeagueMember.countBy({ leagueId: member.leagueId, weeklyXp: MoreThanOrEqual(member.weeklyXp + 1) })) + 1;
    }

    return {
      user: { ...PublicUser(user), gender: user.gender, birthDate: user.birthDate, phoneNumber: user.phoneNumber },
      permissions: await GetUserPermissions(userId),
      league: member ? { id: member.league.id, title: member.league.title, level: member.league.level, icon: member.league.icon } : null,
      rank: rank,
      weeklyXp: member?.weeklyXp ?? 0,
      totalXp: member?.totalXp ?? 0,
      streak: CurrentStreak(member),
      activeToday: member?.lastActiveDate === Today(),
      premium: subscription ? { plan: subscription.plan.title, endDate: subscription.endDate } : null,
    };
  }

  @Patch()
  @Requires('me:update')
  async update(@Req() request: any, @Body() payload: MeUpdateDto) {
    const user = await User.findOneByOrFail({ id: UserId(request) });

    if (payload.newPassword) {
      if (!payload.currentPassword || !(await bcrypt.compare(payload.currentPassword, user.password))) {
        throw new BadRequestException('Current password is wrong');
      }
      user.password = await bcrypt.hash(payload.newPassword, 10);

      // Parol almashsa, joriy qurilmadan boshqa hamma qurilmalar chiqariladi
      await DeviceSession.update(
        { userId: user.id, status: DeviceStatus.Active, ...(request.user.deviceId ? { deviceId: Not(request.user.deviceId) } : {}) },
        { status: DeviceStatus.Revoked, revokedAt: new Date() },
      );
    }

    if (payload.username && payload.username !== user.username) {
      if (await User.existsBy({ username: payload.username, id: Not(user.id) })) {
        throw new BadRequestException('Username is already taken');
      }
      user.username = payload.username;
    }
    user.gender = payload.gender ?? user.gender;
    user.birthDate = payload.birthDate ?? user.birthDate;
    user.firstName = payload.firstName ?? user.firstName;
    user.lastName = payload.lastName ?? user.lastName;
    user.phoneNumber = payload.phoneNumber ?? user.phoneNumber;
    if (payload.profileImage !== undefined) {
      user.profileImage = payload.profileImage || null;
    }

    await User.save(user);
    return PublicUser(user);
  }

  // O'yin va takrorlashdan keyin XP qo'shiladi (streak ham shu yerda yangilanadi)
  @Post('xp')
  @Requires('me:xp')
  async xp(@Req() request: any, @Body() payload: MeXpDto) {
    const member = await AwardXp(UserId(request), payload.amount);
    return { weeklyXp: member?.weeklyXp ?? 0, totalXp: member?.totalXp ?? 0, streak: CurrentStreak(member) };
  }

  @Get('stats')
  @Requires('me:get')
  async stats(@Req() request: any) {
    const userId = UserId(request);
    const progress = await UserWordProgress.find({ where: { userId: userId }, relations: { word: { dictionary: true } } });

    const byDictionary = new Map<number, { id: number; title: string; new: number; learning: number; mastered: number }>();
    for (const item of progress) {
      const dictionary = item.word.dictionary;
      const row = byDictionary.get(dictionary.id) ?? { id: dictionary.id, title: dictionary.title, new: 0, learning: 0, mastered: 0 };
      row[item.status] = row[item.status] + 1;
      byDictionary.set(dictionary.id, row);
    }

    const categories = await WordListCategory.findBy({ userId: userId });
    const lists = categories.length ? await WordList.countBy({ categoryId: In(categories.map((x) => x.id)) }) : 0;
    const duels = await Duel.find({ where: [{ challengerId: userId, status: DuelStatus.Finished }, { opponentId: userId, status: DuelStatus.Finished }] });
    const member = await GetMember(userId);

    return {
      words: {
        total: progress.length,
        new: progress.filter((x) => x.status === LearningStatus.New).length,
        learning: progress.filter((x) => x.status === LearningStatus.Learning).length,
        mastered: progress.filter((x) => x.status === LearningStatus.Mastered).length,
      },
      dictionaries: [...byDictionary.values()],
      categories: categories.length,
      lists: lists,
      listWords: categories.reduce((sum, x) => sum + x.wordCount, 0),
      duels: {
        total: duels.length,
        won: duels.filter((x) => x.winnerId === userId).length,
        lost: duels.filter((x) => x.winnerId !== null && x.winnerId !== userId).length,
      },
      weeklyXp: member?.weeklyXp ?? 0,
      totalXp: member?.totalXp ?? 0,
      streak: CurrentStreak(member),
    };
  }
}

@Controller('v1/users')
@ApiBearerAuth()
export class UserSearchPublicController {
  // Duelga raqib tanlash uchun foydalanuvchi qidirish
  @Get('search')
  @Requires('user:search')
  async search(@Req() request: any, @Query() filter: UserSearchDto) {
    const text = filter.q.trim().replace(/[%_\\]/g, (x) => `\\${x}`);
    const users = await User.find({
      where: [
        { id: Not(UserId(request)), username: ILike(`%${text}%`) },
        { id: Not(UserId(request)), firstName: ILike(`%${text}%`) },
      ],
      take: 10,
      order: { username: 'ASC' },
    });
    return users.map(PublicUser);
  }
}
