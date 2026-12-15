import { Controller, Get, NotFoundException, Param, ParseIntPipe, Query } from '@nestjs/common';
import { PartOfSpeech } from '../entities/part-of-speech.entity.js';
import { plainToInstance } from 'class-transformer';
import { PartOfSpeechListDto } from './dtos/part-of-speech.list.dto.js';
import { LanguageFilterDto } from '../dtos/language.filter.dto.js';
import { ApiBearerAuth } from '@nestjs/swagger';

@Controller('v1/parts-of-speech')
@ApiBearerAuth()
export class PartOfSpeechPublicController {
  @Get('get-all')
  async getAll(@Query() filter: LanguageFilterDto) {
    let where = {};
    if (filter.languageId) {
      where = { languageId: filter.languageId };
    }

    const partsOfSpeech = await PartOfSpeech.find({
      where: where,
      order: { position: 'ASC' },
    });
    return plainToInstance(PartOfSpeechListDto, partsOfSpeech);
  }

  @Get('get/:id')
  async get(@Param('id', ParseIntPipe) id: number) {
    const partOfSpeech = await PartOfSpeech.findOne({
      where: { id: id },
      relations: { propertyCategories: { propertyCategory: true } },
    });
    if (!partOfSpeech) {
      throw new NotFoundException('Part of speech with given id does not exist');
    }

    return {
      ...plainToInstance(PartOfSpeechListDto, partOfSpeech),
      propertyCategories: partOfSpeech.propertyCategories.map((x) => x.propertyCategory),
    };
  }
}
