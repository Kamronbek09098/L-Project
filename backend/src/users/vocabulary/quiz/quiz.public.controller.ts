import { Controller, Get, NotFoundException, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';
import { In } from 'typeorm';
import { Requires } from '../../core/decorators/requires.decorator.js';
import { LearningStatus, UserWordProgress } from '../entities/user-word-progress.entity.js';
import { WordList } from '../entities/word-list.entity.js';
import { WordListItem } from '../entities/word-list-item.entity.js';
import { BuildQuestions } from './quiz.js';

export class QuizFilterDto {
  @ApiProperty({ required: false, enum: ['dictionary', 'learning', 'list'], default: 'dictionary' })
  @IsIn(['dictionary', 'learning', 'list'])
  @IsOptional()
  source?: 'dictionary' | 'learning' | 'list';

  @ApiProperty({ required: false })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  dictionaryId?: number;

  @ApiProperty({ required: false })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  listId?: number;

  @ApiProperty({ required: false, default: 10 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(30)
  @IsOptional()
  count?: number;
}

@Controller('v1/quiz')
@ApiBearerAuth()
export class QuizPublicController {
  // Takrorlash va o'yinlar uchun savollar (javob indeksi bilan, chunki tekshiruv brauzerda)
  @Get('questions')
  @Requires('quiz:get')
  async questions(@Req() request: any, @Query() filter: QuizFilterDto) {
    const count = filter.count ?? 10;
    const seed = Date.now() % 2147483646;

    if (filter.source === 'list') {
      const list = await WordList.findOneBy({ id: filter.listId ?? 0, category: { userId: request.user.id } });
      if (!list) {
        throw new NotFoundException('Word list with given id does not exist');
      }
      const items = await WordListItem.findBy({ wordListId: list.id });
      return BuildQuestions(count, seed, null, items.map((x) => x.wordId));
    }

    if (filter.source === 'learning') {
      const progress = await UserWordProgress.find({
        where: { userId: request.user.id, status: In([LearningStatus.New, LearningStatus.Learning]), ...(filter.dictionaryId ? { word: { dictionaryId: filter.dictionaryId } } : {}) },
      });
      return BuildQuestions(count, seed, null, progress.map((x) => x.wordId));
    }

    return BuildQuestions(count, seed, filter.dictionaryId ?? null);
  }
}
