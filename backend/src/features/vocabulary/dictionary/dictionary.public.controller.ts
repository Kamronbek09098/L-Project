import { BadRequestException, Body, Controller, Delete, Get, NotFoundException, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { DictionaryCreateDto } from './dtos/dictionary.create.dto';
import { Dictionary } from '../entities/dictionary.entity';
import { DictionaryUpdateDto } from './dtos/dictionary.update.dto';
import { Language } from '../entities/language.entity';
import { Word } from '../entities/word.entity';
import { plainToInstance } from 'class-transformer';
import { DictionaryListDto } from './dtos/dictionary.list.dto';
import { WordListCategory } from '../entities/word-list-category.entity';
import { Requires } from '../../../core/decorators/requires.decorator';
import { ApiBearerAuth } from '@nestjs/swagger';

@Controller('v1/dictionaries')
@ApiBearerAuth()
export class DictionaryPublicController {
  @Post('create')
  @Requires('dictionary:create')
  async create(@Body() payload: DictionaryCreateDto) {
    const sourceLanguage = await Language.findOneBy({ id: payload.sourceLanguageId });
    if (!sourceLanguage) {
      throw new NotFoundException('Language with given id does not exist');
    }

    const targetLanguage = await Language.findOneBy({ id: payload.targetLanguageId });
    if (!targetLanguage) {
      throw new NotFoundException('Language with given id does not exist');
    }

    let newDictionary: Dictionary = Dictionary.create(payload as Dictionary);
    await Dictionary.save(newDictionary);
    return newDictionary;
  }

  @Get('get-all')
  async getAll() {
    const dictionaries = await Dictionary.find();
    return plainToInstance(DictionaryListDto, dictionaries);
  }

  @Patch('update/:id')
  @Requires('dictionary:update')
  async update(@Param('id', ParseIntPipe) id: number, @Body() payload: DictionaryUpdateDto) {
    let dictionary = await Dictionary.findOneBy({ id: id });
    if (!dictionary) {
      throw new NotFoundException('Dictionary with given id does not exist');
    }

    const sourceChanged = payload.sourceLanguageId && payload.sourceLanguageId !== dictionary.sourceLanguageId;
    const targetChanged = payload.targetLanguageId && payload.targetLanguageId !== dictionary.targetLanguageId;
    if (sourceChanged || targetChanged) {
      const hasWords = await Word.existsBy({ dictionaryId: id });
      if (hasWords) {
        throw new BadRequestException('Dictionary is being used');
      }
    }

    dictionary.title = payload.title ?? dictionary.title;
    dictionary.description = payload.description ?? dictionary.description;
    dictionary.sourceLanguageId = payload.sourceLanguageId ?? dictionary.sourceLanguageId;
    dictionary.targetLanguageId = payload.targetLanguageId ?? dictionary.targetLanguageId;
    dictionary.isActive = payload.isActive ?? dictionary.isActive;

    const sourceLanguage = await Language.findOneBy({ id: dictionary.sourceLanguageId });
    if (!sourceLanguage) {
      throw new NotFoundException('Language with given id does not exist');
    }

    const targetLanguage = await Language.findOneBy({ id: dictionary.targetLanguageId });
    if (!targetLanguage) {
      throw new NotFoundException('Language with given id does not exist');
    }

    await Dictionary.save(dictionary);

    return dictionary;
  }

  @Delete('delete/:id')
  @Requires('dictionary:delete')
  async delete(@Param('id', ParseIntPipe) id: number) {
    let dictionary = await Dictionary.findOneBy({ id: id });
    if (!dictionary) {
      throw new NotFoundException('Dictionary with given id does not exist');
    }

    const hasWords = await Word.existsBy({ dictionaryId: id });
    const hasCategories = await WordListCategory.existsBy({ dictionaryId: id });
    if (hasWords || hasCategories) {
      throw new BadRequestException('Dictionary is being used');
    }

    await Dictionary.remove(dictionary);
  }
}
