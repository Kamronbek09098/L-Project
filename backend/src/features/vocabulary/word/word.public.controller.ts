import { BadRequestException, Body, ConflictException, Controller, Delete, Get, NotFoundException, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { WordCreateDto } from './dtos/word.create.dto';
import { Word } from '../entities/word.entity';
import { ILike, Not } from 'typeorm';
import { WordUpdateDto } from './dtos/word.update.dto';
import { Dictionary } from '../entities/dictionary.entity';
import { PartOfSpeech } from '../entities/part-of-speech.entity';
import { plainToInstance } from 'class-transformer';
import { WordListDto } from './dtos/word.list.dto';
import { WordFilterDto } from './dtos/word.filter.dto';
import { WordListItem } from '../entities/word-list-item.entity';
import { WordList } from '../entities/word-list.entity';
import { WordListCategory } from '../entities/word-list-category.entity';
import { Requires } from '../../../core/decorators/requires.decorator';
import { ApiBearerAuth } from '@nestjs/swagger';

@Controller('v1/words')
@ApiBearerAuth()
export class WordPublicController {
  @Post('create')
  @Requires('word:create')
  async create(@Body() payload: WordCreateDto) {
    const dictionary = await Dictionary.findOneBy({ id: payload.dictionaryId });
    if (!dictionary) {
      throw new NotFoundException('Dictionary with given id does not exist');
    }

    const partOfSpeech = await PartOfSpeech.findOneBy({ id: payload.partOfSpeechId });
    if (!partOfSpeech) {
      throw new NotFoundException('Part of speech with given id does not exist');
    }

    if (partOfSpeech.languageId !== dictionary.sourceLanguageId) {
      throw new BadRequestException('Part of speech belongs to another language');
    }

    let newWord: Word = Word.create(payload as Word);
    newWord.normalizedValue = newWord.value.trim().toLowerCase();

    const alreadyExists = await Word.existsBy({
      dictionaryId: newWord.dictionaryId,
      partOfSpeechId: newWord.partOfSpeechId,
      normalizedValue: newWord.normalizedValue,
    });
    if (alreadyExists) {
      throw new ConflictException('Word with given value already exists');
    }

    await Word.save(newWord);

    dictionary.wordCount = dictionary.wordCount + 1;
    await Dictionary.save(dictionary);

    return newWord;
  }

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

  @Patch('update/:id')
  @Requires('word:update')
  async update(@Param('id', ParseIntPipe) id: number, @Body() payload: WordUpdateDto) {
    let word = await Word.findOne({ where: { id: id }, relations: { dictionary: true } });
    if (!word) {
      throw new NotFoundException('Word with given id does not exist');
    }

    word.partOfSpeechId = payload.partOfSpeechId ?? word.partOfSpeechId;
    word.value = payload.value ?? word.value;
    word.normalizedValue = word.value.trim().toLowerCase();

    const partOfSpeech = await PartOfSpeech.findOneBy({ id: word.partOfSpeechId });
    if (!partOfSpeech) {
      throw new NotFoundException('Part of speech with given id does not exist');
    }

    if (partOfSpeech.languageId !== word.dictionary.sourceLanguageId) {
      throw new BadRequestException('Part of speech belongs to another language');
    }

    const alreadyExists = await Word.existsBy({
      id: Not(word.id),
      dictionaryId: word.dictionaryId,
      partOfSpeechId: word.partOfSpeechId,
      normalizedValue: word.normalizedValue,
    });
    if (alreadyExists) {
      throw new ConflictException('Word with given value already exists');
    }

    await Word.save(word);

    return word;
  }

  @Delete('delete/:id')
  @Requires('word:delete')
  async delete(@Param('id', ParseIntPipe) id: number) {
    let word = await Word.findOne({ where: { id: id }, relations: { dictionary: true } });
    if (!word) {
      throw new NotFoundException('Word with given id does not exist');
    }

    const items = await WordListItem.find({ where: { wordId: id }, relations: { wordList: true } });
    for (let item of items) {
      let wordList = item.wordList;
      wordList.wordCount = wordList.wordCount - 1;
      await WordList.save(wordList);

      let category = await WordListCategory.findOneBy({ id: wordList.categoryId });
      if (category) {
        category.wordCount = category.wordCount - 1;
        await WordListCategory.save(category);
      }
    }
    await WordListItem.remove(items);

    let dictionary = word.dictionary;
    await Word.remove(word);

    dictionary.wordCount = dictionary.wordCount - 1;
    await Dictionary.save(dictionary);
  }
}
