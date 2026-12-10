import { BadRequestException, Body, Controller, Delete, Get, NotFoundException, Param, ParseIntPipe, Patch, Post, Query, Req } from '@nestjs/common';
import { WordListCategoryCreateDto } from './dtos/word-list-category.create.dto.js';
import { WordListCategory } from '../entities/word-list-category.entity.js';
import { WordListCategoryUpdateDto } from './dtos/word-list-category.update.dto.js';
import { WordList } from '../entities/word-list.entity.js';
import { plainToInstance } from 'class-transformer';
import { WordListCategoryListDto } from './dtos/word-list-category.list.dto.js';
import { WordListCategoryFilterDto } from './dtos/word-list-category.filter.dto.js';
import { Dictionary } from '../entities/dictionary.entity.js';
import { Auth } from '../../core/decorators/auth.decorator.js';
import { ApiBearerAuth } from '@nestjs/swagger';
import { Requires } from '../../core/decorators/requires.decorator.js';

@Controller('v1/word-list-categories')
@ApiBearerAuth()
export class WordListCategoryPublicController {
  @Post('create')
  @Requires('word-list-category:create')
  @Auth()
  async create(@Req() request: any, @Body() payload: WordListCategoryCreateDto) {
    const dictionary = await Dictionary.findOneBy({ id: payload.dictionaryId });
    if (!dictionary) {
      throw new NotFoundException('Dictionary with given id does not exist');
    }

    if (payload.parentId) {
      const parent = await WordListCategory.findOneBy({ id: payload.parentId, userId: request.user.id });
      if (!parent) {
        throw new NotFoundException('Parent category does not exist');
      }

      if (parent.dictionaryId !== payload.dictionaryId) {
        throw new BadRequestException('Parent category is from another dictionary');
      }
    }

    let newCategory: WordListCategory = WordListCategory.create(payload as WordListCategory);
    newCategory.userId = request.user.id;
    await WordListCategory.save(newCategory);
    return newCategory;
  }

  @Get('get-all')
  @Requires('word-list-category:get-all')
  @Auth()
  async getAll(@Req() request: any, @Query() filter: WordListCategoryFilterDto) {
    let where = {};
    if (filter.dictionaryId) {
      where = { userId: request.user.id, dictionaryId: filter.dictionaryId };
    } else {
      where = { userId: request.user.id };
    }

    const categories = await WordListCategory.find({
      where: where,
      order: { position: 'ASC' },
    });
    return plainToInstance(WordListCategoryListDto, categories);
  }

  @Patch('update/:id')
  @Requires('word-list-category:update')
  @Auth()
  async update(@Req() request: any, @Param('id', ParseIntPipe) id: number, @Body() payload: WordListCategoryUpdateDto) {
    let category = await WordListCategory.findOneBy({ id: id, userId: request.user.id });
    if (!category) {
      throw new NotFoundException('Category with given id does not exist');
    }

    if (payload.parentId) {
      if (payload.parentId === category.id) {
        throw new BadRequestException('Category cannot be its own parent');
      }

      const parent = await WordListCategory.findOneBy({ id: payload.parentId, userId: request.user.id });
      if (!parent) {
        throw new NotFoundException('Parent category does not exist');
      }

      if (parent.dictionaryId !== category.dictionaryId) {
        throw new BadRequestException('Parent category is from another dictionary');
      }
    }

    category.parentId = payload.parentId ?? category.parentId;
    category.title = payload.title ?? category.title;
    category.description = payload.description ?? category.description;
    category.position = payload.position ?? category.position;

    await WordListCategory.save(category);

    return category;
  }

  @Delete('delete/:id')
  @Requires('word-list-category:delete')
  @Auth()
  async delete(@Req() request: any, @Param('id', ParseIntPipe) id: number) {
    let category = await WordListCategory.findOneBy({ id: id, userId: request.user.id });
    if (!category) {
      throw new NotFoundException('Category with given id does not exist');
    }

    const hasChildren = await WordListCategory.existsBy({ parentId: id });
    const hasLists = await WordList.existsBy({ categoryId: id });
    if (hasChildren || hasLists) {
      throw new BadRequestException('Category is being used');
    }

    await WordListCategory.remove(category);
  }
}
