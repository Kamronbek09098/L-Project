import { Body, Controller, Delete, Get, NotFoundException, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { ExampleCreateDto } from './dtos/example.create.dto';
import { Example } from '../entities/example.entity';
import { ExampleUpdateDto } from './dtos/example.update.dto';
import { Meaning } from '../entities/meaning.entity';
import { plainToInstance } from 'class-transformer';
import { ExampleListDto } from './dtos/example.list.dto';
import { ExampleFilterDto } from './dtos/example.filter.dto';
import { Requires } from '../../../core/decorators/requires.decorator';
import { ApiBearerAuth } from '@nestjs/swagger';

@Controller('v1/examples')
@ApiBearerAuth()
export class ExamplePublicController {
  @Post('create')
  @Requires('example:create')
  async create(@Body() payload: ExampleCreateDto) {
    const meaning = await Meaning.findOneBy({ id: payload.meaningId });
    if (!meaning) {
      throw new NotFoundException('Meaning with given id does not exist');
    }

    let newExample: Example = Example.create(payload as Example);
    await Example.save(newExample);
    return newExample;
  }

  @Get('get-all')
  async getAll(@Query() filter: ExampleFilterDto) {
    const examples = await Example.find({ where: { meaningId: filter.meaningId } });
    return plainToInstance(ExampleListDto, examples);
  }

  @Patch('update/:id')
  @Requires('example:update')
  async update(@Param('id', ParseIntPipe) id: number, @Body() payload: ExampleUpdateDto) {
    let example = await Example.findOneBy({ id: id });
    if (!example) {
      throw new NotFoundException('Example with given id does not exist');
    }

    example.value = payload.value ?? example.value;
    example.usage = payload.usage ?? example.usage;

    await Example.save(example);

    return example;
  }

  @Delete('delete/:id')
  @Requires('example:delete')
  async delete(@Param('id', ParseIntPipe) id: number) {
    let example = await Example.findOneBy({ id: id });
    if (!example) {
      throw new NotFoundException('Example with given id does not exist');
    }

    await Example.remove(example);
  }
}
