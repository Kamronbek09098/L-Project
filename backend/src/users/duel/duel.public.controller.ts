import { BadRequestException, Body, Controller, ForbiddenException, Get, NotFoundException, Param, ParseIntPipe, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiProperty } from '@nestjs/swagger';
import { ArrayMaxSize, IsArray, IsBoolean, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { Requires } from '../core/decorators/requires.decorator.js';
import { PublicUser } from '../auth/user/me.public.controller.js';
import { User } from '../auth/entities/user.entity.js';
import { Dictionary } from '../vocabulary/entities/dictionary.entity.js';
import { BuildQuestions } from '../vocabulary/quiz/quiz.js';
import { AwardXp } from '../league/xp.js';
import { Duel, DuelStatus } from './entities/duel.entity.js';

export class DuelCreateDto {
  @ApiProperty({ description: 'Raqibning logini' })
  @IsString()
  @MaxLength(64)
  opponent: string;

  @ApiProperty({ required: false })
  @IsInt()
  @Min(1)
  @IsOptional()
  dictionaryId?: number;

  @ApiProperty({ required: false, default: 10 })
  @IsInt()
  @Min(5)
  @Max(20)
  @IsOptional()
  questionCount?: number;
}

export class DuelRespondDto {
  @ApiProperty()
  @IsBoolean()
  accept: boolean;
}

export class DuelAnswersDto {
  @ApiProperty({ type: [Number], description: 'Har bir savol uchun tanlangan variant indeksi (-1 — javobsiz)' })
  @IsArray()
  @ArrayMaxSize(20)
  @IsInt({ each: true })
  @Min(-1, { each: true })
  @Max(3, { each: true })
  answers: number[];
}

const WinXp = 30;
const PlayXp = 10;

function View(duel: Duel, userId: number) {
  const isChallenger = duel.challengerId === userId;
  return {
    id: duel.id,
    status: duel.status,
    questionCount: duel.questionCount,
    dictionary: duel.dictionary ? { id: duel.dictionary.id, title: duel.dictionary.title } : null,
    me: isChallenger ? 'challenger' : 'opponent',
    rival: PublicUser(isChallenger ? duel.opponent : duel.challenger),
    myScore: isChallenger ? duel.challengerScore : duel.opponentScore,
    rivalScore: duel.status === DuelStatus.Finished ? (isChallenger ? duel.opponentScore : duel.challengerScore) : null,
    rivalPlayed: (isChallenger ? duel.opponentScore : duel.challengerScore) !== null,
    winnerId: duel.winnerId,
    createdAt: duel.createdAt,
    finishedAt: duel.finishedAt,
  };
}

async function FindMine(id: number, userId: number) {
  const duel = await Duel.findOne({ where: [{ id: id, challengerId: userId }, { id: id, opponentId: userId }], relations: { challenger: true, opponent: true, dictionary: true } });
  if (!duel) {
    throw new NotFoundException('Duel with given id does not exist');
  }
  return duel;
}

@Controller('v1/duels')
@ApiBearerAuth()
export class DuelPublicController {
  @Get('get-all')
  @Requires('duel:get-all')
  async getAll(@Req() request: any) {
    const userId = request.user.id;
    const duels = await Duel.find({
      where: [{ challengerId: userId }, { opponentId: userId }],
      relations: { challenger: true, opponent: true, dictionary: true },
      order: { createdAt: 'DESC' },
      take: 50,
    });
    return duels.map((x) => View(x, userId));
  }

  @Post('create')
  @Requires('duel:create')
  async create(@Req() request: any, @Body() payload: DuelCreateDto) {
    const opponent = await User.findOneBy({ username: payload.opponent.trim() });
    if (!opponent) {
      throw new NotFoundException('User with given login does not exist');
    }
    if (opponent.id === request.user.id) {
      throw new BadRequestException('You cannot challenge yourself');
    }
    if (payload.dictionaryId && !(await Dictionary.existsBy({ id: payload.dictionaryId }))) {
      throw new NotFoundException('Dictionary with given id does not exist');
    }

    const duel = await Duel.save(
      Duel.create({ challengerId: request.user.id, opponentId: opponent.id, dictionaryId: payload.dictionaryId ?? null, questionCount: payload.questionCount ?? 10 }),
    );
    return View(await FindMine(duel.id, request.user.id), request.user.id);
  }

  // Raqib chaqiruvni qabul qiladi yoki rad etadi
  @Post('respond/:id')
  @Requires('duel:respond')
  async respond(@Req() request: any, @Param('id', ParseIntPipe) id: number, @Body() payload: DuelRespondDto) {
    const duel = await FindMine(id, request.user.id);
    if (duel.opponentId !== request.user.id) {
      throw new ForbiddenException('Only the challenged user can respond');
    }
    if (duel.status !== DuelStatus.Pending) {
      throw new BadRequestException('Duel is not waiting for an answer');
    }

    duel.status = payload.accept === false ? DuelStatus.Declined : DuelStatus.Active;
    await Duel.save(duel);
    return View(duel, request.user.id);
  }

  // Savollar (to'g'ri javobsiz) — ikkala o'yinchiga bir xil
  @Get('questions/:id')
  @Requires('duel:play')
  async questions(@Req() request: any, @Param('id', ParseIntPipe) id: number) {
    const duel = await FindMine(id, request.user.id);
    if (duel.status !== DuelStatus.Active) {
      throw new BadRequestException('Duel is not active');
    }

    const questions = await BuildQuestions(duel.questionCount, duel.id * 7919, duel.dictionaryId);
    if (questions.length === 0) {
      throw new BadRequestException('There are no words with translations for this duel');
    }
    return questions.map((q) => ({ wordId: q.wordId, word: q.word, options: q.options }));
  }

  @Post('submit/:id')
  @Requires('duel:play')
  async submit(@Req() request: any, @Param('id', ParseIntPipe) id: number, @Body() payload: DuelAnswersDto) {
    const userId = request.user.id;
    const duel = await FindMine(id, userId);
    if (duel.status !== DuelStatus.Active) {
      throw new BadRequestException('Duel is not active');
    }

    const isChallenger = duel.challengerId === userId;
    if ((isChallenger ? duel.challengerScore : duel.opponentScore) !== null) {
      throw new BadRequestException('You have already played this duel');
    }

    // Ball serverda hisoblanadi: savollar shu duel uchun qayta tuziladi
    const questions = await BuildQuestions(duel.questionCount, duel.id * 7919, duel.dictionaryId);
    const score = questions.filter((q, i) => payload.answers[i] === q.answer).length;
    if (isChallenger) duel.challengerScore = score;
    else duel.opponentScore = score;

    await AwardXp(userId, PlayXp);

    if (duel.challengerScore !== null && duel.opponentScore !== null) {
      duel.status = DuelStatus.Finished;
      duel.finishedAt = new Date();
      if (duel.challengerScore !== duel.opponentScore) {
        duel.winnerId = duel.challengerScore > duel.opponentScore ? duel.challengerId : duel.opponentId;
        await AwardXp(duel.winnerId, WinXp);
      }
    }

    await Duel.save(duel);
    return { score: score, total: questions.length, correct: questions.map((q) => q.answer), duel: View(duel, userId) };
  }
}
