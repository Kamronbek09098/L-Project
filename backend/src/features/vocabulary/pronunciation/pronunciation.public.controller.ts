import { BadRequestException, Body, Controller, Delete, Get, NotFoundException, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { PronunciationCreateDto } from './dtos/pronunciation.create.dto';
import { Pronunciation } from '../entities/pronunciation.entity';
import { PronunciationUpdateDto } from './dtos/pronunciation.update.dto';
import { PronunciationCategory } from '../entities/pronunciation-category.entity';
import { plainToInstance } from 'class-transformer';
import { PronunciationListDto } from './dtos/pronunciation.list.dto';
import { PronunciationFilterDto } from './dtos/pronunciation.filter.dto';
import { Word } from '../entities/word.entity';
import { Requires } from '../../../core/decorators/requires.decorator';
import { ApiBearerAuth } from '@nestjs/swagger';

@Controller('v1/pronunciations')
@ApiBearerAuth()
export class PronunciationPublicController {
  @Post('create')
  @Requires('pronunciation:create')
  async create(@Body() payload: PronunciationCreateDto) {
    const word = await Word.findOne({ where: { id: payload.wordId }, relations: { dictionary: true } });
    if (!word) {
      throw new NotFoundException('Word with given id does not exist');
    }

    const category = await PronunciationCategory.findOneBy({ id: payload.categoryId });
    if (!category) {
      throw new NotFoundException('Pronunciation category with given id does not exist');
    }

    if (category.languageId !== word.dictionary.sourceLanguageId) {
      throw new BadRequestException('Pronunciation category belongs to another language');
    }

    let newPronunciation: Pronunciation = Pronunciation.create(payload as Pronunciation);
    await Pronunciation.save(newPronunciation);
    return newPronunciation;
  }

  @Get('get-all')
  async getAll(@Query() filter: PronunciationFilterDto) {
    const pronunciations = await Pronunciation.find({ where: { wordId: filter.wordId } });
    return plainToInstance(PronunciationListDto, pronunciations);
  }

  @Patch('update/:id')
  @Requires('pronunciation:update')
  async update(@Param('id', ParseIntPipe) id: number, @Body() payload: PronunciationUpdateDto) {
    let pronunciation = await Pronunciation.findOne({ where: { id: id }, relations: { word: { dictionary: true } } });
    if (!pronunciation) {
      throw new NotFoundException('Pronunciation with given id does not exist');
    }

    pronunciation.categoryId = payload.categoryId ?? pronunciation.categoryId;
    pronunciation.value = payload.value ?? pronunciation.value;
    pronunciation.audio = payload.audio ?? pronunciation.audio;

    const category = await PronunciationCategory.findOneBy({ id: pronunciation.categoryId });
    if (!category) {
      throw new NotFoundException('Pronunciation category with given id does not exist');
    }

    if (category.languageId !== pronunciation.word.dictionary.sourceLanguageId) {
      throw new BadRequestException('Pronunciation category belongs to another language');
    }

    await Pronunciation.save(pronunciation);

    return pronunciation;
  }

  @Delete('delete/:id')
  @Requires('pronunciation:delete')
  async delete(@Param('id', ParseIntPipe) id: number) {
    let pronunciation = await Pronunciation.findOneBy({ id: id });
    if (!pronunciation) {
      throw new NotFoundException('Pronunciation with given id does not exist');
    }

    await Pronunciation.remove(pronunciation);
  }
}
