import { BadRequestException, Body, ConflictException, Controller, Delete, Get, NotFoundException, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { PronunciationCategoryCreateDto } from './dtos/pronunciation-category.create.dto';
import { PronunciationCategory } from '../entities/pronunciation-category.entity';
import { ILike, Not } from 'typeorm';
import { PronunciationCategoryUpdateDto } from './dtos/pronunciation-category.update.dto';
import { Pronunciation } from '../entities/pronunciation.entity';
import { plainToInstance } from 'class-transformer';
import { PronunciationCategoryListDto } from './dtos/pronunciation-category.list.dto';
import { LanguageFilterDto } from '../dtos/language.filter.dto';
import { Language } from '../entities/language.entity';
import { Requires } from '../../../core/decorators/requires.decorator';
import { ApiBearerAuth } from '@nestjs/swagger';

@Controller('v1/pronunciation-categories')
@ApiBearerAuth()
export class PronunciationCategoryPublicController {
  @Post('create')
  @Requires('pronunciation-category:create')
  async create(@Body() payload: PronunciationCategoryCreateDto) {
    const language = await Language.findOneBy({ id: payload.languageId });
    if (!language) {
      throw new NotFoundException('Language with given id does not exist');
    }

    const alreadyExists = await PronunciationCategory.existsBy({ languageId: payload.languageId, title: ILike(payload.title) });
    if (alreadyExists) {
      throw new ConflictException('Pronunciation category with given title already exists');
    }

    let newCategory: PronunciationCategory = PronunciationCategory.create(payload as PronunciationCategory);
    await PronunciationCategory.save(newCategory);
    return newCategory;
  }

  @Get('get-all')
  async getAll(@Query() filter: LanguageFilterDto) {
    let where = {};
    if (filter.languageId) {
      where = { languageId: filter.languageId };
    }

    const categories = await PronunciationCategory.find({
      where: where,
      order: { position: 'ASC' },
    });
    return plainToInstance(PronunciationCategoryListDto, categories);
  }

  @Patch('update/:id')
  @Requires('pronunciation-category:update')
  async update(@Param('id', ParseIntPipe) id: number, @Body() payload: PronunciationCategoryUpdateDto) {
    let category = await PronunciationCategory.findOneBy({ id: id });
    if (!category) {
      throw new NotFoundException('Pronunciation category with given id does not exist');
    }

    category.title = payload.title ?? category.title;
    category.description = payload.description ?? category.description;
    category.position = payload.position ?? category.position;

    const alreadyExists = await PronunciationCategory.existsBy({
      id: Not(category.id),
      languageId: category.languageId,
      title: ILike(category.title),
    });
    if (alreadyExists) {
      throw new ConflictException('Pronunciation category with given title already exists');
    }

    await PronunciationCategory.save(category);

    return category;
  }

  @Delete('delete/:id')
  @Requires('pronunciation-category:delete')
  async delete(@Param('id', ParseIntPipe) id: number) {
    let category = await PronunciationCategory.findOneBy({ id: id });
    if (!category) {
      throw new NotFoundException('Pronunciation category with given id does not exist');
    }

    const isUsed = await Pronunciation.existsBy({ categoryId: id });
    if (isUsed) {
      throw new BadRequestException('Pronunciation category is being used');
    }

    await PronunciationCategory.remove(category);
  }
}
