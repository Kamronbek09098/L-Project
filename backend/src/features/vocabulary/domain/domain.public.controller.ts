import { BadRequestException, Body, ConflictException, Controller, Delete, Get, NotFoundException, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { DomainCreateDto } from './dtos/domain.create.dto';
import { Domain } from '../entities/domain.entity';
import { ILike, IsNull, Not } from 'typeorm';
import { DomainUpdateDto } from './dtos/domain.update.dto';
import { MeaningDomain } from '../entities/meaning-domain.entity';
import { plainToInstance } from 'class-transformer';
import { DomainListDto } from './dtos/domain.list.dto';
import { LanguageFilterDto } from '../dtos/language.filter.dto';
import { Language } from '../entities/language.entity';
import { Requires } from '../../../core/decorators/requires.decorator';
import { ApiBearerAuth } from '@nestjs/swagger';

@Controller('v1/domains')
@ApiBearerAuth()
export class DomainPublicController {
  @Post('create')
  @Requires('domain:create')
  async create(@Body() payload: DomainCreateDto) {
    const language = await Language.findOneBy({ id: payload.languageId });
    if (!language) {
      throw new NotFoundException('Language with given id does not exist');
    }

    if (payload.parentId) {
      const parent = await Domain.findOneBy({ id: payload.parentId });
      if (!parent) {
        throw new NotFoundException('Parent domain does not exist');
      }

      if (parent.languageId !== payload.languageId) {
        throw new BadRequestException('Parent domain is from another language');
      }
    }

    const alreadyExists = await Domain.existsBy({
      languageId: payload.languageId,
      parentId: payload.parentId ?? IsNull(),
      title: ILike(payload.title),
    });
    if (alreadyExists) {
      throw new ConflictException('Domain with given title already exists');
    }

    let newDomain: Domain = Domain.create(payload as Domain);
    await Domain.save(newDomain);
    return newDomain;
  }

  @Get('get-all')
  async getAll(@Query() filter: LanguageFilterDto) {
    let where = {};
    if (filter.languageId) {
      where = { languageId: filter.languageId };
    }

    const domains = await Domain.find({
      where: where,
      order: { position: 'ASC' },
    });
    return plainToInstance(DomainListDto, domains);
  }

  @Patch('update/:id')
  @Requires('domain:update')
  async update(@Param('id', ParseIntPipe) id: number, @Body() payload: DomainUpdateDto) {
    let domain = await Domain.findOneBy({ id: id });
    if (!domain) {
      throw new NotFoundException('Domain with given id does not exist');
    }

    if (payload.parentId) {
      if (payload.parentId === domain.id) {
        throw new BadRequestException('Domain cannot be its own parent');
      }

      const parent = await Domain.findOneBy({ id: payload.parentId });
      if (!parent) {
        throw new NotFoundException('Parent domain does not exist');
      }

      if (parent.languageId !== domain.languageId) {
        throw new BadRequestException('Parent domain is from another language');
      }
    }

    domain.parentId = payload.parentId ?? domain.parentId;
    domain.title = payload.title ?? domain.title;
    domain.description = payload.description ?? domain.description;
    domain.position = payload.position ?? domain.position;

    const alreadyExists = await Domain.existsBy({
      id: Not(domain.id),
      languageId: domain.languageId,
      parentId: domain.parentId ?? IsNull(),
      title: ILike(domain.title),
    });
    if (alreadyExists) {
      throw new ConflictException('Domain with given title already exists');
    }

    await Domain.save(domain);

    return domain;
  }

  @Delete('delete/:id')
  @Requires('domain:delete')
  async delete(@Param('id', ParseIntPipe) id: number) {
    let domain = await Domain.findOneBy({ id: id });
    if (!domain) {
      throw new NotFoundException('Domain with given id does not exist');
    }

    const hasChildren = await Domain.existsBy({ parentId: id });
    const isUsed = await MeaningDomain.existsBy({ domainId: id });
    if (hasChildren || isUsed) {
      throw new BadRequestException('Domain is being used');
    }

    await Domain.remove(domain);
  }
}
