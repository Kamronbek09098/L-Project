import { Body, Controller, Get, NotFoundException, Param, ParseIntPipe, Patch, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsEnum, IsOptional } from 'class-validator';
import { Requires } from '../core/decorators/requires.decorator.js';
import { Mistake, MistakeCategory } from './entities/mistake.entity.js';

export class MistakeFilterDto {
  @ApiProperty({ enum: MistakeCategory, required: false })
  @IsEnum(MistakeCategory)
  @IsOptional()
  category?: MistakeCategory;
}

export class MistakeFixDto {
  @ApiProperty()
  @IsBoolean()
  fixed: boolean;
}

@Controller('v1/mistakes')
@ApiBearerAuth()
export class MistakePublicController {
  @Get('get-all')
  @Requires('mistake:get-all')
  async getAll(@Req() request: any, @Query() filter: MistakeFilterDto) {
    const all = await Mistake.find({ where: { userId: request.user.id }, order: { fixed: 'ASC', count: 'DESC', updatedAt: 'DESC' } });
    const byCategory = Object.values(MistakeCategory).map((x) => ({ category: x, count: all.filter((m) => m.category === x).length }));
    return {
      total: all.length,
      fixed: all.filter((x) => x.fixed).length,
      byCategory: byCategory,
      items: filter.category ? all.filter((x) => x.category === filter.category) : all,
    };
  }

  @Patch(':id')
  @Requires('mistake:update')
  async fix(@Req() request: any, @Param('id', ParseIntPipe) id: number, @Body() payload: MistakeFixDto) {
    const mistake = await Mistake.findOneBy({ id: id, userId: request.user.id });
    if (!mistake) {
      throw new NotFoundException('Mistake with given id does not exist');
    }
    mistake.fixed = payload.fixed;
    return Mistake.save(mistake);
  }
}
