import { Controller, Get, Query } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { ApiBearerAuth } from '@nestjs/swagger';
import { Collocation } from '../entities/collocation.entity.js';
import { CollocationFilterDto } from './dtos/collocation.filter.dto.js';
import { CollocationListDto } from './dtos/collocation.list.dto.js';

@Controller('v1/collocations')
@ApiBearerAuth()
export class CollocationPublicController {
  @Get('get-all')
  async getAll(@Query() filter: CollocationFilterDto) {
    const collocations = await Collocation.find({
      where: { meaningId: filter.meaningId },
      order: { position: 'ASC', id: 'ASC' },
    });
    return plainToInstance(CollocationListDto, collocations);
  }
}
