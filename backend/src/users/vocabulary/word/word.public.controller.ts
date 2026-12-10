import { Controller, Get, NotFoundException, Param, ParseIntPipe, Query } from '@nestjs/common';
import { Word } from '../entities/word.entity.js';
import { ILike } from 'typeorm';
import { plainToInstance } from 'class-transformer';
import { WordListDto } from './dtos/word.list.dto.js';
import { WordFilterDto } from './dtos/word.filter.dto.js';
import { ApiBearerAuth } from '@nestjs/swagger';

@Controller('v1/words')
@ApiBearerAuth()
export class WordPublicController {
  @Get('get-all')
  async getAll(@Query() filter: WordFilterDto) {
    const page = filter.page ?? 1;
    const limit = filter.limit ?? 50;

    let where = {};
    if (filter.dictionaryId) {
      where = { ...where, dictionaryId: filter.dictionaryId };
    }
    if (filter.search) {
      where = { ...where, normalizedValue: ILike(`${filter.search.trim().toLowerCase()}%`) };
    }

    const [words, total] = await Word.findAndCount({
      where: where,
      order: { normalizedValue: 'ASC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    const totalPages = Math.ceil(total / limit);

    let previousPage: number | null = null;
    if (page > 1) {
      previousPage = page - 1;
    }

    let nextPage: number | null = null;
    if (page < totalPages) {
      nextPage = page + 1;
    }

    return {
      totalCount: total,
      totalPages: totalPages,
      previousPage: previousPage,
      currentPage: page,
      nextPage: nextPage,
      data: plainToInstance(WordListDto, words),
    };
  }

  @Get('get/:id')
  async get(@Param('id', ParseIntPipe) id: number) {
    const word = await Word.findOne({
      where: { id: id },
      relations: {
        partOfSpeech: true,
        meanings: { examples: true, domains: { domain: true }, properties: { property: true }, relations: { targetMeaning: true }, translations: true },
        pronunciations: { category: true },
      },
    });
    if (!word) {
      throw new NotFoundException('Word with given id does not exist');
    }

    return word;
  }
}
