import { Controller, Get } from '@nestjs/common';
import { Dictionary } from '../entities/dictionary.entity.js';
import { Language } from '../entities/language.entity.js';
import { plainToInstance } from 'class-transformer';
import { DictionaryListDto } from './dtos/dictionary.list.dto.js';
import { ApiBearerAuth } from '@nestjs/swagger';

@Controller('v1/dictionaries')
@ApiBearerAuth()
export class DictionaryPublicController {
  @Get('get-all')
  async getAll() {
    const dictionaries = await Dictionary.find();
    return plainToInstance(DictionaryListDto, dictionaries);
  }

  @Get('languages')
  async languages() {
    return Language.find({ order: { id: 'ASC' } });
  }
}
