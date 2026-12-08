import { BadRequestException, Body, ConflictException, Controller, Delete, Get, NotFoundException, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { LanguageCreateDto } from './dtos/language.create.dto';
import { Language } from '../entities/language.entity';
import { ILike, Not } from 'typeorm';
import { LanguageUpdateDto } from './dtos/language.update.dto';
import { PartOfSpeech } from '../entities/part-of-speech.entity';
import { PropertyCategory } from '../entities/property-category.entity';
import { PronunciationCategory } from '../entities/pronunciation-category.entity';
import { plainToInstance } from 'class-transformer';
import { LanguageListDto } from './dtos/language.list.dto';
import { Dictionary } from '../entities/dictionary.entity';
import { Domain } from '../entities/domain.entity';
import { Requires } from '../../../core/decorators/requires.decorator';
import { ApiBearerAuth } from '@nestjs/swagger';

@Controller('v1/languages')
@ApiBearerAuth()
export class LanguagePublicController {
  @Post('create')
  @Requires('language:create')
  async create(@Body() payload: LanguageCreateDto) {
    const titleExists = await Language.existsBy({ title: ILike(payload.title) });
    if (titleExists) {
      throw new ConflictException('Language with given title already exists');
    }

    const nativeTitleExists = await Language.existsBy({ nativeTitle: ILike(payload.nativeTitle) });
    if (nativeTitleExists) {
      throw new ConflictException('Language with given native title already exists');
    }

    const shortCodeExists = await Language.existsBy({ shortCode: ILike(payload.shortCode) });
    if (shortCodeExists) {
      throw new ConflictException('Language with given short code already exists');
    }

    let newLanguage: Language = Language.create(payload as Language);
    await Language.save(newLanguage);
    return newLanguage;
  }

  @Get('get-all')
  async getAll() {
    const languages = await Language.find();
    return plainToInstance(LanguageListDto, languages);
  }

  @Patch('update/:id')
  @Requires('language:update')
  async update(@Param('id', ParseIntPipe) id: number, @Body() payload: LanguageUpdateDto) {
    let language = await Language.findOneBy({ id: id });
    if (!language) {
      throw new NotFoundException('Language with given id does not exist');
    }

    language.title = payload.title ?? language.title;
    language.nativeTitle = payload.nativeTitle ?? language.nativeTitle;
    language.shortCode = payload.shortCode ?? language.shortCode;
    language.isRtl = payload.isRtl ?? language.isRtl;

    const titleExists = await Language.existsBy({ id: Not(language.id), title: ILike(language.title) });
    if (titleExists) {
      throw new ConflictException('Language with given title already exists');
    }

    const nativeTitleExists = await Language.existsBy({ id: Not(language.id), nativeTitle: ILike(language.nativeTitle) });
    if (nativeTitleExists) {
      throw new ConflictException('Language with given native title already exists');
    }

    const shortCodeExists = await Language.existsBy({ id: Not(language.id), shortCode: ILike(language.shortCode) });
    if (shortCodeExists) {
      throw new ConflictException('Language with given short code already exists');
    }

    await Language.save(language);

    return language;
  }

  @Delete('delete/:id')
  @Requires('language:delete')
  async delete(@Param('id', ParseIntPipe) id: number) {
    let language = await Language.findOneBy({ id: id });
    if (!language) {
      throw new NotFoundException('Language with given id does not exist');
    }

    const hasPartsOfSpeech = await PartOfSpeech.existsBy({ languageId: id });
    const hasPropertyCategories = await PropertyCategory.existsBy({ languageId: id });
    const hasPronunciationCategories = await PronunciationCategory.existsBy({ languageId: id });
    const hasDomains = await Domain.existsBy({ languageId: id });
    const hasDictionaries = await Dictionary.exists({ where: [{ sourceLanguageId: id }, { targetLanguageId: id }] });
    if (hasPartsOfSpeech || hasPropertyCategories || hasPronunciationCategories || hasDomains || hasDictionaries) {
      throw new BadRequestException('Language is being used');
    }

    await Language.remove(language);
  }
}
