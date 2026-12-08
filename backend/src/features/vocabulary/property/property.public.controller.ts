import { BadRequestException, Body, ConflictException, Controller, Delete, Get, NotFoundException, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { PropertyCreateDto } from './dtos/property.create.dto';
import { Property } from '../entities/property.entity';
import { ILike, Not } from 'typeorm';
import { PropertyUpdateDto } from './dtos/property.update.dto';
import { PropertyCategory } from '../entities/property-category.entity';
import { plainToInstance } from 'class-transformer';
import { PropertyListDto } from './dtos/property.list.dto';
import { PropertyFilterDto } from './dtos/property.filter.dto';
import { MeaningProperty } from '../entities/meaning-property.entity';
import { Requires } from '../../../core/decorators/requires.decorator';
import { ApiBearerAuth } from '@nestjs/swagger';

@Controller('v1/properties')
@ApiBearerAuth()
export class PropertyPublicController {
  @Post('create')
  @Requires('property:create')
  async create(@Body() payload: PropertyCreateDto) {
    const category = await PropertyCategory.findOneBy({ id: payload.categoryId });
    if (!category) {
      throw new NotFoundException('Property category with given id does not exist');
    }

    const alreadyExists = await Property.existsBy({ categoryId: payload.categoryId, value: ILike(payload.value) });
    if (alreadyExists) {
      throw new ConflictException('Property with given value already exists');
    }

    let newProperty: Property = Property.create(payload as Property);
    await Property.save(newProperty);
    return newProperty;
  }

  @Get('get-all')
  async getAll(@Query() filter: PropertyFilterDto) {
    let where = {};
    if (filter.categoryId) {
      where = { categoryId: filter.categoryId };
    }

    const properties = await Property.find({
      where: where,
      order: { position: 'ASC' },
    });
    return plainToInstance(PropertyListDto, properties);
  }

  @Patch('update/:id')
  @Requires('property:update')
  async update(@Param('id', ParseIntPipe) id: number, @Body() payload: PropertyUpdateDto) {
    let property = await Property.findOneBy({ id: id });
    if (!property) {
      throw new NotFoundException('Property with given id does not exist');
    }

    property.value = payload.value ?? property.value;
    property.description = payload.description ?? property.description;
    property.position = payload.position ?? property.position;

    const alreadyExists = await Property.existsBy({
      id: Not(property.id),
      categoryId: property.categoryId,
      value: ILike(property.value),
    });
    if (alreadyExists) {
      throw new ConflictException('Property with given value already exists');
    }

    await Property.save(property);

    return property;
  }

  @Delete('delete/:id')
  @Requires('property:delete')
  async delete(@Param('id', ParseIntPipe) id: number) {
    let property = await Property.findOneBy({ id: id });
    if (!property) {
      throw new NotFoundException('Property with given id does not exist');
    }

    const isUsed = await MeaningProperty.existsBy({ propertyId: id });
    if (isUsed) {
      throw new BadRequestException('Property is being used');
    }

    await Property.remove(property);
  }
}
