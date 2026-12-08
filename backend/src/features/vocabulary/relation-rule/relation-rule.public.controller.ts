import { BadRequestException, Body, ConflictException, Controller, Delete, Get, NotFoundException, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { RelationRuleCreateDto } from './dtos/relation-rule.create.dto';
import { RelationRule } from '../entities/relation-rule.entity';
import { Not } from 'typeorm';
import { RelationRuleUpdateDto } from './dtos/relation-rule.update.dto';
import { PartOfSpeech } from '../entities/part-of-speech.entity';
import { plainToInstance } from 'class-transformer';
import { RelationRuleListDto } from './dtos/relation-rule.list.dto';
import { LanguageFilterDto } from '../dtos/language.filter.dto';
import { Language } from '../entities/language.entity';
import { Requires } from '../../../core/decorators/requires.decorator';
import { ApiBearerAuth } from '@nestjs/swagger';

@Controller('v1/relation-rules')
@ApiBearerAuth()
export class RelationRulePublicController {
  @Post('create')
  @Requires('relation-rule:create')
  async create(@Body() payload: RelationRuleCreateDto) {
    const language = await Language.findOneBy({ id: payload.languageId });
    if (!language) {
      throw new NotFoundException('Language with given id does not exist');
    }

    const source = await PartOfSpeech.findOneBy({ id: payload.sourcePartOfSpeechId });
    const target = await PartOfSpeech.findOneBy({ id: payload.targetPartOfSpeechId });
    if (!source || !target) {
      throw new NotFoundException('Part of speech with given id does not exist');
    }

    if (source.languageId !== payload.languageId || target.languageId !== payload.languageId) {
      throw new BadRequestException('Part of speech belongs to another language');
    }

    const alreadyExists = await RelationRule.existsBy({
      sourcePartOfSpeechId: payload.sourcePartOfSpeechId,
      targetPartOfSpeechId: payload.targetPartOfSpeechId,
      relationType: payload.relationType,
    });
    if (alreadyExists) {
      throw new ConflictException('Relation rule already exists');
    }

    let newRule: RelationRule = RelationRule.create(payload as RelationRule);
    await RelationRule.save(newRule);
    return newRule;
  }

  @Get('get-all')
  async getAll(@Query() filter: LanguageFilterDto) {
    let where = {};
    if (filter.languageId) {
      where = { languageId: filter.languageId };
    }

    const rules = await RelationRule.find({
      where: where,
      order: { id: 'ASC' },
    });
    return plainToInstance(RelationRuleListDto, rules);
  }

  @Patch('update/:id')
  @Requires('relation-rule:update')
  async update(@Param('id', ParseIntPipe) id: number, @Body() payload: RelationRuleUpdateDto) {
    let rule = await RelationRule.findOneBy({ id: id });
    if (!rule) {
      throw new NotFoundException('Relation rule with given id does not exist');
    }

    rule.sourcePartOfSpeechId = payload.sourcePartOfSpeechId ?? rule.sourcePartOfSpeechId;
    rule.targetPartOfSpeechId = payload.targetPartOfSpeechId ?? rule.targetPartOfSpeechId;
    rule.relationType = payload.relationType ?? rule.relationType;

    const source = await PartOfSpeech.findOneBy({ id: rule.sourcePartOfSpeechId });
    const target = await PartOfSpeech.findOneBy({ id: rule.targetPartOfSpeechId });
    if (!source || !target) {
      throw new NotFoundException('Part of speech with given id does not exist');
    }

    if (source.languageId !== rule.languageId || target.languageId !== rule.languageId) {
      throw new BadRequestException('Part of speech belongs to another language');
    }

    const alreadyExists = await RelationRule.existsBy({
      id: Not(rule.id),
      sourcePartOfSpeechId: rule.sourcePartOfSpeechId,
      targetPartOfSpeechId: rule.targetPartOfSpeechId,
      relationType: rule.relationType,
    });
    if (alreadyExists) {
      throw new ConflictException('Relation rule already exists');
    }

    await RelationRule.save(rule);

    return rule;
  }

  @Delete('delete/:id')
  @Requires('relation-rule:delete')
  async delete(@Param('id', ParseIntPipe) id: number) {
    let rule = await RelationRule.findOneBy({ id: id });
    if (!rule) {
      throw new NotFoundException('Relation rule with given id does not exist');
    }

    await RelationRule.remove(rule);
  }
}
