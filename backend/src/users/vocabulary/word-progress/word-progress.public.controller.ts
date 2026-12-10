import { Body, Controller, Delete, Get, NotFoundException, Param, ParseIntPipe, Put, Query, Req, UnauthorizedException } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { Requires } from '../../core/decorators/requires.decorator.js';
import { LearningStatus, UserWordProgress } from '../entities/user-word-progress.entity.js';
import { Word } from '../entities/word.entity.js';
import { WordProgressSetDto } from './dtos/word-progress.set.dto.js';
import { WordProgressFilterDto } from './dtos/word-progress.filter.dto.js';
import { WordProgressListDto, WordProgressStatsDto } from './dtos/word-progress.list.dto.js';

// Har bir foydalanuvchi faqat o'z progressini ko'radi va o'zgartiradi
function CurrentUserId(request: any): number {
  if (!request.user) {
    throw new UnauthorizedException('Login required');
  }
  return request.user.id;
}

@Controller('v1/word-progress')
@ApiBearerAuth()
export class WordProgressPublicController {
  @Put('set')
  @Requires('word-progress:set')
  async set(@Req() request: any, @Body() payload: WordProgressSetDto) {
    const userId = CurrentUserId(request);

    const word = await Word.findOneBy({ id: payload.wordId });
    if (!word) {
      throw new NotFoundException('Word with given id does not exist');
    }

    const progress = UserWordProgress.create({
      userId: userId,
      wordId: payload.wordId,
      status: payload.status,
    });
    await UserWordProgress.save(progress);

    return progress;
  }

  @Get('get-all')
  @Requires('word-progress:get-all')
  async getAll(@Req() request: any, @Query() filter: WordProgressFilterDto) {
    let where: any = { userId: CurrentUserId(request) };
    if (filter.status) {
      where = { ...where, status: filter.status };
    }
    if (filter.dictionaryId) {
      where = { ...where, word: { dictionaryId: filter.dictionaryId } };
    }

    const items = await UserWordProgress.find({
      where: where,
      relations: { word: true },
    });

    return items.map((x) => {
      const dto = new WordProgressListDto();
      dto.wordId = x.wordId;
      dto.value = x.word.value;
      dto.dictionaryId = x.word.dictionaryId;
      dto.status = x.status;
      return dto;
    });
  }

  @Get('stats')
  @Requires('word-progress:stats')
  async stats(@Req() request: any, @Query() filter: WordProgressFilterDto) {
    let where: any = { userId: CurrentUserId(request) };
    if (filter.dictionaryId) {
      where = { ...where, word: { dictionaryId: filter.dictionaryId } };
    }

    const items = await UserWordProgress.find({
      where: where,
      relations: { word: true },
    });

    const stats = new WordProgressStatsDto();
    stats.new = items.filter((x) => x.status === LearningStatus.New).length;
    stats.learning = items.filter((x) => x.status === LearningStatus.Learning).length;
    stats.mastered = items.filter((x) => x.status === LearningStatus.Mastered).length;
    stats.total = items.length;
    return stats;
  }

  @Delete('delete/:wordId')
  @Requires('word-progress:delete')
  async delete(@Req() request: any, @Param('wordId', ParseIntPipe) wordId: number) {
    const progress = await UserWordProgress.findOneBy({ userId: CurrentUserId(request), wordId: wordId });
    if (!progress) {
      throw new NotFoundException('Progress for given word does not exist');
    }

    await UserWordProgress.remove(progress);
  }
}
