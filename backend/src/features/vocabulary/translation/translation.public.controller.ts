import { Body, ConflictException, Controller, Delete, Get, NotFoundException, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { TranslationCreateDto } from './dtos/translation.create.dto';
import { Translation } from '../entities/translation.entity';
import { Not } from 'typeorm';
import { TranslationUpdateDto } from './dtos/translation.update.dto';
import { Meaning } from '../entities/meaning.entity';
import { plainToInstance } from 'class-transformer';
import { TranslationListDto } from './dtos/translation.list.dto';
import { TranslationFilterDto } from './dtos/translation.filter.dto';
import { Requires } from '../../../core/decorators/requires.decorator';
import { ApiBearerAuth } from '@nestjs/swagger';

@Controller('v1/translations')
@ApiBearerAuth()
export class TranslationPublicController {
  @Post('create')
  @Requires('translation:create')
  async create(@Body() payload: TranslationCreateDto) {
    const meaning = await Meaning.findOne({ where: { id: payload.meaningId }, relations: { word: true } });
    if (!meaning) {
      throw new NotFoundException('Meaning with given id does not exist');
    }

    let newTranslation: Translation = Translation.create(payload as Translation);
    newTranslation.wordId = meaning.wordId;
    newTranslation.dictionaryId = meaning.word.dictionaryId;
    newTranslation.normalizedValue = newTranslation.value.trim().toLowerCase();

    const alreadyExists = await Translation.existsBy({
      meaningId: newTranslation.meaningId,
      normalizedValue: newTranslation.normalizedValue,
    });
    if (alreadyExists) {
      throw new ConflictException('Translation with given value already exists');
    }

    await Translation.save(newTranslation);
    return newTranslation;
  }

  @Get('get-all')
  async getAll(@Query() filter: TranslationFilterDto) {
    const translations = await Translation.find({
      where: { meaningId: filter.meaningId },
      order: { position: 'ASC' },
    });
    return plainToInstance(TranslationListDto, translations);
  }

  @Patch('update/:id')
  @Requires('translation:update')
  async update(@Param('id', ParseIntPipe) id: number, @Body() payload: TranslationUpdateDto) {
    let translation = await Translation.findOneBy({ id: id });
    if (!translation) {
      throw new NotFoundException('Translation with given id does not exist');
    }

    translation.value = payload.value ?? translation.value;
    translation.normalizedValue = translation.value.trim().toLowerCase();
    translation.notes = payload.notes ?? translation.notes;
    translation.position = payload.position ?? translation.position;

    const alreadyExists = await Translation.existsBy({
      id: Not(translation.id),
      meaningId: translation.meaningId,
      normalizedValue: translation.normalizedValue,
    });
    if (alreadyExists) {
      throw new ConflictException('Translation with given value already exists');
    }

    await Translation.save(translation);

    return translation;
  }

  @Delete('delete/:id')
  @Requires('translation:delete')
  async delete(@Param('id', ParseIntPipe) id: number) {
    let translation = await Translation.findOneBy({ id: id });
    if (!translation) {
      throw new NotFoundException('Translation with given id does not exist');
    }

    await Translation.remove(translation);
  }
}
