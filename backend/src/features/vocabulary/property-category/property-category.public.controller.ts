import { BadRequestException, Body, ConflictException, Controller, Delete, Get, NotFoundException, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { PropertyCategoryCreateDto } from './dtos/property-category.create.dto';
import { PropertyCategory } from '../entities/property-category.entity';
import { ILike, Not } from 'typeorm';
import { PropertyCategoryUpdateDto } from './dtos/property-category.update.dto';
import { Property } from '../entities/property.entity';
import { plainToInstance } from 'class-transformer';
import { PropertyCategoryListDto } from './dtos/property-category.list.dto';
import { LanguageFilterDto } from '../dtos/language.filter.dto';
import { Language } from '../entities/language.entity';
import { Requires } from '../../../core/decorators/requires.decorator';
import { ApiBearerAuth } from '@nestjs/swagger';

@Controller('v1/property-categories')
@ApiBearerAuth()
export class PropertyCategoryPublicController {
  @Post('create')
  @Requires('property-category:create')
  async create(@Body() payload: PropertyCategoryCreateDto) {
    const language = await Language.findOneBy({ id: payload.languageId });
    if (!language) {
      throw new NotFoundException('Language with given id does not exist');
    }

    const alreadyExists = await PropertyCategory.existsBy({ languageId: payload.languageId, title: ILike(payload.title) });
    if (alreadyExists) {
      throw new ConflictException('Property category with given title already exists');
    }

    let newCategory: PropertyCategory = PropertyCategory.create(payload as PropertyCategory);
    await PropertyCategory.save(newCategory);
    return newCategory;
  }

  @Get('get-all')
  async getAll(@Query() filter: LanguageFilterDto) {
    let where = {};
    if (filter.languageId) {
      where = { languageId: filter.languageId };
    }

    const categories = await PropertyCategory.find({
      where: where,
      order: { position: 'ASC' },
    });
    return plainToInstance(PropertyCategoryListDto, categories);
  }

  @Patch('update/:id')
  @Requires('property-category:update')
  async update(@Param('id', ParseIntPipe) id: number, @Body() payload: PropertyCategoryUpdateDto) {
    let category = await PropertyCategory.findOneBy({ id: id });
    if (!category) {
      throw new NotFoundException('Property category with given id does not exist');
    }

    category.title = payload.title ?? category.title;
    category.description = payload.description ?? category.description;
    category.isMutuallyExclusive = payload.isMutuallyExclusive ?? category.isMutuallyExclusive;
    category.position = payload.position ?? category.position;

    const alreadyExists = await PropertyCategory.existsBy({
      id: Not(category.id),
      languageId: category.languageId,
      title: ILike(category.title),
    });
    if (alreadyExists) {
      throw new ConflictException('Property category with given title already exists');
    }

    await PropertyCategory.save(category);

    return category;
  }

  @Delete('delete/:id')
  @Requires('property-category:delete')
  async delete(@Param('id', ParseIntPipe) id: number) {
    let category = await PropertyCategory.findOneBy({ id: id });
    if (!category) {
      throw new NotFoundException('Property category with given id does not exist');
    }

    const isUsed = await Property.existsBy({ categoryId: id });
    if (isUsed) {
      throw new BadRequestException('Property category is being used');
    }

    await PropertyCategory.remove(category);
  }
}
