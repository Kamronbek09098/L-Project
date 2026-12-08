import { BadRequestException, Body, ConflictException, Controller, Delete, Get, NotFoundException, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { PartOfSpeechCreateDto } from './dtos/part-of-speech.create.dto';
import { PartOfSpeech } from '../entities/part-of-speech.entity';
import { ILike, Not } from 'typeorm';
import { PartOfSpeechUpdateDto } from './dtos/part-of-speech.update.dto';
import { PartOfSpeechPropertyCategory } from '../entities/part-of-speech-property-category.entity';
import { PropertyCategory } from '../entities/property-category.entity';
import { plainToInstance } from 'class-transformer';
import { PartOfSpeechListDto } from './dtos/part-of-speech.list.dto';
import { PartOfSpeechPropertyCategoryDto } from './dtos/part-of-speech.property-category.dto';
import { LanguageFilterDto } from '../dtos/language.filter.dto';
import { Language } from '../entities/language.entity';
import { Word } from '../entities/word.entity';
import { RelationRule } from '../entities/relation-rule.entity';
import { Requires } from '../../../core/decorators/requires.decorator';
import { ApiBearerAuth } from '@nestjs/swagger';

@Controller('v1/parts-of-speech')
@ApiBearerAuth()
export class PartOfSpeechPublicController {
  @Post('create')
  @Requires('part-of-speech:create')
  async create(@Body() payload: PartOfSpeechCreateDto) {
    const language = await Language.findOneBy({ id: payload.languageId });
    if (!language) {
      throw new NotFoundException('Language with given id does not exist');
    }

    const alreadyExists = await PartOfSpeech.existsBy({ languageId: payload.languageId, title: ILike(payload.title) });
    if (alreadyExists) {
      throw new ConflictException('Part of speech with given title already exists');
    }

    let newPartOfSpeech: PartOfSpeech = PartOfSpeech.create(payload as PartOfSpeech);
    await PartOfSpeech.save(newPartOfSpeech);
    return newPartOfSpeech;
  }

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

  @Patch('update/:id')
  @Requires('part-of-speech:update')
  async update(@Param('id', ParseIntPipe) id: number, @Body() payload: PartOfSpeechUpdateDto) {
    let partOfSpeech = await PartOfSpeech.findOneBy({ id: id });
    if (!partOfSpeech) {
      throw new NotFoundException('Part of speech with given id does not exist');
    }

    partOfSpeech.title = payload.title ?? partOfSpeech.title;
    partOfSpeech.shortTitle = payload.shortTitle ?? partOfSpeech.shortTitle;
    partOfSpeech.description = payload.description ?? partOfSpeech.description;
    partOfSpeech.position = payload.position ?? partOfSpeech.position;

    const alreadyExists = await PartOfSpeech.existsBy({
      id: Not(partOfSpeech.id),
      languageId: partOfSpeech.languageId,
      title: ILike(partOfSpeech.title),
    });
    if (alreadyExists) {
      throw new ConflictException('Part of speech with given title already exists');
    }

    await PartOfSpeech.save(partOfSpeech);

    return partOfSpeech;
  }

  @Delete('delete/:id')
  @Requires('part-of-speech:delete')
  async delete(@Param('id', ParseIntPipe) id: number) {
    let partOfSpeech = await PartOfSpeech.findOneBy({ id: id });
    if (!partOfSpeech) {
      throw new NotFoundException('Part of speech with given id does not exist');
    }

    const isUsed = await Word.existsBy({ partOfSpeechId: id });
    const hasRules = await RelationRule.exists({ where: [{ sourcePartOfSpeechId: id }, { targetPartOfSpeechId: id }] });
    if (isUsed || hasRules) {
      throw new BadRequestException('Part of speech is being used');
    }

    await PartOfSpeech.remove(partOfSpeech);
  }

  @Post('add-property-category/:id')
  @Requires('part-of-speech:add-property-category')
  async addPropertyCategory(@Param('id', ParseIntPipe) id: number, @Body() payload: PartOfSpeechPropertyCategoryDto) {
    const partOfSpeech = await PartOfSpeech.findOneBy({ id: id });
    if (!partOfSpeech) {
      throw new NotFoundException('Part of speech with given id does not exist');
    }

    const propertyCategory = await PropertyCategory.findOneBy({ id: payload.propertyCategoryId });
    if (!propertyCategory) {
      throw new NotFoundException('Property category with given id does not exist');
    }

    if (propertyCategory.languageId !== partOfSpeech.languageId) {
      throw new BadRequestException('Property category belongs to another language');
    }

    const alreadyExists = await PartOfSpeechPropertyCategory.existsBy({ partOfSpeechId: id, propertyCategoryId: payload.propertyCategoryId });
    if (alreadyExists) {
      throw new ConflictException('Part of speech already has this property category');
    }

    let newLink = PartOfSpeechPropertyCategory.create({ partOfSpeechId: id, propertyCategoryId: payload.propertyCategoryId });
    await PartOfSpeechPropertyCategory.save(newLink);
  }

  @Delete('remove-property-category/:id/:propertyCategoryId')
  @Requires('part-of-speech:remove-property-category')
  async removePropertyCategory(@Param('id', ParseIntPipe) id: number, @Param('propertyCategoryId', ParseIntPipe) propertyCategoryId: number) {
    let link = await PartOfSpeechPropertyCategory.findOneBy({ partOfSpeechId: id, propertyCategoryId: propertyCategoryId });
    if (!link) {
      throw new NotFoundException('Part of speech does not have this property category');
    }

    await PartOfSpeechPropertyCategory.remove(link);
  }
}
