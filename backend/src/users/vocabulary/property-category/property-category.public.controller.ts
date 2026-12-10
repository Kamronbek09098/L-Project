import { Controller, Get, Query } from '@nestjs/common';
import { PropertyCategory } from '../entities/property-category.entity.js';
import { plainToInstance } from 'class-transformer';
import { PropertyCategoryListDto } from './dtos/property-category.list.dto.js';
import { LanguageFilterDto } from '../dtos/language.filter.dto.js';
import { ApiBearerAuth } from '@nestjs/swagger';

@Controller('v1/property-categories')
@ApiBearerAuth()
export class PropertyCategoryPublicController {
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
}
