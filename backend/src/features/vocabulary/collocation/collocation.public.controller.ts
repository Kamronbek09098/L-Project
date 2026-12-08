import { Body, ConflictException, Controller, Delete, Get, NotFoundException, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { Not } from 'typeorm';
import { plainToInstance } from 'class-transformer';
import { ApiBearerAuth } from '@nestjs/swagger';
import { Collocation } from '../entities/collocation.entity';
import { Meaning } from '../entities/meaning.entity';
import { CollocationCreateDto } from './dtos/collocation.create.dto';
import { CollocationUpdateDto } from './dtos/collocation.update.dto';
import { CollocationFilterDto } from './dtos/collocation.filter.dto';
import { CollocationListDto } from './dtos/collocation.list.dto';
import { Requires } from '../../../core/decorators/requires.decorator';

@Controller('v1/collocations')
@ApiBearerAuth()
export class CollocationPublicController {
  @Post('create')
  @Requires('collocation:create')
  async create(@Body() payload: CollocationCreateDto) {
    const meaning = await Meaning.findOneBy({ id: payload.meaningId });
    if (!meaning) {
      throw new NotFoundException('Meaning with given id does not exist');
    }

    const newCollocation: Collocation = Collocation.create(payload as Collocation);
    newCollocation.normalizedValue = newCollocation.value.trim().toLowerCase();

    const exists = await Collocation.existsBy({
      meaningId: newCollocation.meaningId,
      normalizedValue: newCollocation.normalizedValue,
    });
    if (exists) {
      throw new ConflictException('This collocation already exists for given meaning');
    }

    await Collocation.save(newCollocation);
    return newCollocation;
  }

  @Get('get-all')
  async getAll(@Query() filter: CollocationFilterDto) {
    const collocations = await Collocation.find({
      where: { meaningId: filter.meaningId },
      order: { position: 'ASC', id: 'ASC' },
    });
    return plainToInstance(CollocationListDto, collocations);
  }

  @Patch('update/:id')
  @Requires('collocation:update')
  async update(@Param('id', ParseIntPipe) id: number, @Body() payload: CollocationUpdateDto) {
    const collocation = await Collocation.findOneBy({ id: id });
    if (!collocation) {
      throw new NotFoundException('Collocation with given id does not exist');
    }

    if (payload.value !== undefined) {
      collocation.value = payload.value;
      collocation.normalizedValue = payload.value.trim().toLowerCase();

      const exists = await Collocation.existsBy({
        id: Not(collocation.id),
        meaningId: collocation.meaningId,
        normalizedValue: collocation.normalizedValue,
      });
      if (exists) {
        throw new ConflictException('This collocation already exists for given meaning');
      }
    }

    collocation.notes = payload.notes !== undefined ? payload.notes : collocation.notes;
    collocation.position = payload.position ?? collocation.position;

    await Collocation.save(collocation);
    return collocation;
  }

  @Delete('delete/:id')
  @Requires('collocation:delete')
  async delete(@Param('id', ParseIntPipe) id: number) {
    const collocation = await Collocation.findOneBy({ id: id });
    if (!collocation) {
      throw new NotFoundException('Collocation with given id does not exist');
    }

    await Collocation.remove(collocation);
  }
}
