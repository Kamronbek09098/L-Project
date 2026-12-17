import { Body, Controller, Get, NotFoundException, Param, ParseIntPipe, Patch, Post, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiProperty } from '@nestjs/swagger';
import { IsArray, IsBoolean, IsEnum, IsOptional, IsString, MaxLength, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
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

export class GameMistakeDto {
  @IsString()
  @MaxLength(300)
  wrong: string;

  @IsString()
  @MaxLength(300)
  correct: string;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  note?: string;
}

export class GameMistakesDto {
  @IsString()
  @MaxLength(64)
  source: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => GameMistakeDto)
  items: GameMistakeDto[];
}

@Controller('v1/mistakes')
@ApiBearerAuth()
export class MistakePublicController {
  @Post('record-game')
  async recordGame(@Req() request: any, @Body() payload: GameMistakesDto) {
    const saved: Mistake[] = [];
    for (const item of payload.items) {
      const wrong = item.wrong.trim();
      const correct = item.correct.trim();
      if (!wrong || !correct) continue;

      let mistake = await Mistake.findOneBy({ userId: request.user.id, wrong, correct });
      if (mistake) {
        mistake.count += 1;
        mistake.fixed = false;
        mistake.source = payload.source;
        mistake.note = item.note?.trim() || mistake.note;
      } else {
        mistake = Mistake.create({
          userId: request.user.id,
          category: MistakeCategory.Vocabulary,
          source: payload.source,
          wrong,
          correct,
          note: item.note?.trim() || '',
          count: 1,
          fixed: false,
        });
      }
      saved.push(await Mistake.save(mistake));
    }
    return { added: saved.length };
  }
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
