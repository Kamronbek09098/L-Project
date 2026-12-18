import { Controller, Get, NotFoundException, Param, ParseIntPipe, Query } from '@nestjs/common';
import { Word } from '../entities/word.entity.js';
import { In } from 'typeorm';
import { Example } from '../entities/example.entity.js';
import { Meaning } from '../entities/meaning.entity.js';
import { Translation } from '../entities/translation.entity.js';
import { ApplyLevels, EssentialKeys } from '../essential/essential.public.controller.js';
import { plainToInstance } from 'class-transformer';
import { WordListDto } from './dtos/word.list.dto.js';
import { WordFilterDto } from './dtos/word.filter.dto.js';
import { ApiBearerAuth } from '@nestjs/swagger';

@Controller('v1/words')
@ApiBearerAuth()
export class WordPublicController {
  @Get('get-all')
  async getAll(@Query() filter: WordFilterDto) {
    await ApplyLevels();
    const page = filter.page ?? 1;
    const limit = filter.limit ?? 50;

    const query = Word.createQueryBuilder('w').innerJoin('w.dictionary', 'd');
    if (filter.dictionaryId) {
      query.andWhere('w.dictionaryId = :dictionaryId', { dictionaryId: filter.dictionaryId });
    }
    if (filter.sourceLanguageId) {
      query.andWhere('d.sourceLanguageId = :sourceLanguageId', { sourceLanguageId: filter.sourceLanguageId });
    }
    if (filter.targetLanguageId) {
      query.andWhere('d.targetLanguageId = :targetLanguageId', { targetLanguageId: filter.targetLanguageId });
    }
    if (filter.partOfSpeechId) {
      query.andWhere('w.partOfSpeechId = :partOfSpeechId', { partOfSpeechId: filter.partOfSpeechId });
    }
    if (filter.level) {
      query.andWhere('w.level = :level', { level: filter.level });
    }
    if (filter.letter) {
      query.andWhere('w.normalizedValue ILIKE :letter', { letter: `${filter.letter.toLowerCase()}%` });
    }
    if (filter.book) {
      query.andWhere('w.normalizedValue IN (:...keys)', { keys: EssentialKeys(filter.book) });
    }
    if (filter.hasExamples) {
      const examples = query.subQuery().select('1').from(Example, 'e').innerJoin('e.meaning', 'em').where('em.wordId = w.id').getQuery();
      query.andWhere(`EXISTS ${examples}`);
    }
    const search = filter.search?.trim().toLowerCase();
    if (search && filter.searchIn === 'translation') {
      const translations = query.subQuery().select('1').from(Translation, 't').where('t.wordId = w.id').andWhere('t.normalizedValue ILIKE :search').getQuery();
      query.andWhere(`EXISTS ${translations}`, { search: `%${search}%` });
    } else if (search) {
      query.andWhere('w.normalizedValue ILIKE :search', { search: `${search}%` });
    }

    const sort = filter.sort ?? 'az';
    if (sort === 'new' || sort === 'old') {
      query.orderBy('w.id', sort === 'new' ? 'DESC' : 'ASC');
    } else if (sort === 'short' || sort === 'long') {
      query.addSelect('LENGTH(w.normalizedValue)', 'size').orderBy('size', sort === 'short' ? 'ASC' : 'DESC').addOrderBy('w.normalizedValue', 'ASC');
    } else {
      query.orderBy('w.normalizedValue', sort === 'za' ? 'DESC' : 'ASC');
    }

    const [words, total] = await Promise.all([
      query
        .clone()
        .offset((page - 1) * limit)
        .limit(limit)
        .getMany(),
      query.getCount(),
    ]);

    const meanings = words.length ? await Meaning.find({ where: { wordId: In(words.map((x) => x.id)) }, order: { position: 'ASC', id: 'ASC' } }) : [];
    const translations = new Map<number, string>();
    for (const meaning of meanings) if (!translations.has(meaning.wordId) && meaning.shortValue) translations.set(meaning.wordId, meaning.shortValue);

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
      data: plainToInstance(WordListDto, words.map((x) => ({ ...x, translation: translations.get(x.id) ?? null }))),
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
