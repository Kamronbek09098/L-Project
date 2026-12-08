import { BadRequestException, Body, ConflictException, Controller, Delete, Get, NotFoundException, Param, ParseEnumPipe, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { MeaningCreateDto } from './dtos/meaning.create.dto';
import { Meaning } from '../entities/meaning.entity';
import { MeaningUpdateDto } from './dtos/meaning.update.dto';
import { MeaningDomain } from '../entities/meaning-domain.entity';
import { Domain } from '../entities/domain.entity';
import { plainToInstance } from 'class-transformer';
import { MeaningListDto } from './dtos/meaning.list.dto';
import { MeaningFilterDto } from './dtos/meaning.filter.dto';
import { MeaningDomainDto } from './dtos/meaning.domain.dto';
import { Word } from '../entities/word.entity';
import { MeaningProperty } from '../entities/meaning-property.entity';
import { MeaningPropertyDto } from './dtos/meaning.property.dto';
import { Property } from '../entities/property.entity';
import { MeaningRelationDto } from './dtos/meaning.relation.dto';
import { RelationRule, ReverseRelationType, ThesaurusRelationType } from '../entities/relation-rule.entity';
import { MeaningRelation } from '../entities/meaning-relation.entity';
import { PartOfSpeechPropertyCategory } from '../entities/part-of-speech-property-category.entity';
import { Requires } from '../../../core/decorators/requires.decorator';
import { ApiBearerAuth } from '@nestjs/swagger';

@Controller('v1/meanings')
@ApiBearerAuth()
export class MeaningPublicController {
  @Post('create')
  @Requires('meaning:create')
  async create(@Body() payload: MeaningCreateDto) {
    const word = await Word.findOneBy({ id: payload.wordId });
    if (!word) {
      throw new NotFoundException('Word with given id does not exist');
    }

    let newMeaning: Meaning = Meaning.create(payload as Meaning);
    newMeaning.normalizedValue = newMeaning.value.trim().toLowerCase();
    await Meaning.save(newMeaning);
    return newMeaning;
  }

  @Get('get-all')
  async getAll(@Query() filter: MeaningFilterDto) {
    const meanings = await Meaning.find({
      where: { wordId: filter.wordId },
      order: { position: 'ASC' },
    });
    return plainToInstance(MeaningListDto, meanings);
  }

  @Patch('update/:id')
  @Requires('meaning:update')
  async update(@Param('id', ParseIntPipe) id: number, @Body() payload: MeaningUpdateDto) {
    let meaning = await Meaning.findOneBy({ id: id });
    if (!meaning) {
      throw new NotFoundException('Meaning with given id does not exist');
    }

    meaning.shortValue = payload.shortValue ?? meaning.shortValue;
    meaning.value = payload.value ?? meaning.value;
    meaning.normalizedValue = meaning.value.trim().toLowerCase();
    meaning.notes = payload.notes ?? meaning.notes;
    meaning.cefrLevel = payload.cefrLevel ?? meaning.cefrLevel;
    meaning.position = payload.position ?? meaning.position;

    await Meaning.save(meaning);

    return meaning;
  }

  @Delete('delete/:id')
  @Requires('meaning:delete')
  async delete(@Param('id', ParseIntPipe) id: number) {
    let meaning = await Meaning.findOneBy({ id: id });
    if (!meaning) {
      throw new NotFoundException('Meaning with given id does not exist');
    }

    await Meaning.remove(meaning);
  }

  @Post('add-domain/:id')
  @Requires('meaning:add-domain')
  async addDomain(@Param('id', ParseIntPipe) id: number, @Body() payload: MeaningDomainDto) {
    const meaning = await Meaning.findOne({ where: { id: id }, relations: { word: { dictionary: true } } });
    if (!meaning) {
      throw new NotFoundException('Meaning with given id does not exist');
    }

    const domain = await Domain.findOneBy({ id: payload.domainId });
    if (!domain) {
      throw new NotFoundException('Domain with given id does not exist');
    }

    if (domain.languageId !== meaning.word.dictionary.sourceLanguageId) {
      throw new BadRequestException('Domain belongs to another language');
    }

    const alreadyExists = await MeaningDomain.existsBy({ meaningId: id, domainId: payload.domainId });
    if (alreadyExists) {
      throw new ConflictException('Meaning already has this domain');
    }

    let newMeaningDomain = MeaningDomain.create({ meaningId: id, domainId: payload.domainId });
    await MeaningDomain.save(newMeaningDomain);
  }

  @Delete('remove-domain/:id/:domainId')
  @Requires('meaning:remove-domain')
  async removeDomain(@Param('id', ParseIntPipe) id: number, @Param('domainId', ParseIntPipe) domainId: number) {
    let meaningDomain = await MeaningDomain.findOneBy({ meaningId: id, domainId: domainId });
    if (!meaningDomain) {
      throw new NotFoundException('Meaning does not have this domain');
    }

    await MeaningDomain.remove(meaningDomain);
  }

  @Post('add-property/:id')
  @Requires('meaning:add-property')
  async addProperty(@Param('id', ParseIntPipe) id: number, @Body() payload: MeaningPropertyDto) {
    const meaning = await Meaning.findOne({ where: { id: id }, relations: { word: { dictionary: true } } });
    if (!meaning) {
      throw new NotFoundException('Meaning with given id does not exist');
    }

    const property = await Property.findOne({ where: { id: payload.propertyId }, relations: { category: true } });
    if (!property) {
      throw new NotFoundException('Property with given id does not exist');
    }

    if (property.category.languageId !== meaning.word.dictionary.sourceLanguageId) {
      throw new BadRequestException('Property belongs to another language');
    }

    const isAllowed = await PartOfSpeechPropertyCategory.existsBy({
      partOfSpeechId: meaning.word.partOfSpeechId,
      propertyCategoryId: property.categoryId,
    });
    if (!isAllowed) {
      throw new BadRequestException('Property is not allowed for this word');
    }

    const alreadyExists = await MeaningProperty.existsBy({ meaningId: id, propertyId: payload.propertyId });
    if (alreadyExists) {
      throw new ConflictException('Meaning already has this property');
    }

    if (property.category.isMutuallyExclusive) {
      const hasOther = await MeaningProperty.existsBy({ meaningId: id, property: { categoryId: property.categoryId } });
      if (hasOther) {
        throw new ConflictException('Meaning already has a property from this category');
      }
    }

    let newMeaningProperty = MeaningProperty.create({ meaningId: id, propertyId: payload.propertyId });
    await MeaningProperty.save(newMeaningProperty);
  }

  @Delete('remove-property/:id/:propertyId')
  @Requires('meaning:remove-property')
  async removeProperty(@Param('id', ParseIntPipe) id: number, @Param('propertyId', ParseIntPipe) propertyId: number) {
    let meaningProperty = await MeaningProperty.findOneBy({ meaningId: id, propertyId: propertyId });
    if (!meaningProperty) {
      throw new NotFoundException('Meaning does not have this property');
    }

    await MeaningProperty.remove(meaningProperty);
  }

  @Post('add-relation/:id')
  @Requires('meaning:add-relation')
  async addRelation(@Param('id', ParseIntPipe) id: number, @Body() payload: MeaningRelationDto) {
    const meaning = await Meaning.findOne({ where: { id: id }, relations: { word: true } });
    if (!meaning) {
      throw new NotFoundException('Meaning with given id does not exist');
    }

    const target = await Meaning.findOne({ where: { id: payload.targetMeaningId }, relations: { word: true } });
    if (!target) {
      throw new NotFoundException('Target meaning does not exist');
    }

    if (meaning.id === target.id) {
      throw new BadRequestException('Meaning cannot be related to itself');
    }

    if (meaning.word.dictionaryId !== target.word.dictionaryId) {
      throw new BadRequestException('Meanings are from different dictionaries');
    }

    const isAllowed = await RelationRule.existsBy({
      sourcePartOfSpeechId: meaning.word.partOfSpeechId,
      targetPartOfSpeechId: target.word.partOfSpeechId,
      relationType: payload.relationType,
    });
    if (!isAllowed) {
      throw new BadRequestException('Relation is not allowed for these words');
    }

    const alreadyExists = await MeaningRelation.existsBy({
      sourceMeaningId: id,
      targetMeaningId: payload.targetMeaningId,
      relationType: payload.relationType,
    });
    if (alreadyExists) {
      throw new ConflictException('Meanings already have this relation');
    }

    let newRelation = MeaningRelation.create({
      sourceMeaningId: id,
      targetMeaningId: payload.targetMeaningId,
      relationType: payload.relationType,
    });
    await MeaningRelation.save(newRelation);

    const reverseType = ReverseRelationType[payload.relationType];
    if (reverseType) {
      const reverseExists = await MeaningRelation.existsBy({ sourceMeaningId: target.id, targetMeaningId: id, relationType: reverseType });
      if (!reverseExists) {
        let reverseRelation = MeaningRelation.create({ sourceMeaningId: target.id, targetMeaningId: id, relationType: reverseType });
        await MeaningRelation.save(reverseRelation);
      }
    }
  }

  @Delete('remove-relation/:id/:targetMeaningId/:relationType')
  @Requires('meaning:remove-relation')
  async removeRelation(
    @Param('id', ParseIntPipe) id: number,
    @Param('targetMeaningId', ParseIntPipe) targetMeaningId: number,
    @Param('relationType', new ParseEnumPipe(ThesaurusRelationType)) relationType: ThesaurusRelationType,
  ) {
    let relation = await MeaningRelation.findOneBy({ sourceMeaningId: id, targetMeaningId: targetMeaningId, relationType: relationType });
    if (!relation) {
      throw new NotFoundException('Meanings do not have this relation');
    }

    await MeaningRelation.remove(relation);

    const reverseType = ReverseRelationType[relationType];
    if (reverseType) {
      let reverseRelation = await MeaningRelation.findOneBy({ sourceMeaningId: targetMeaningId, targetMeaningId: id, relationType: reverseType });
      if (reverseRelation) {
        await MeaningRelation.remove(reverseRelation);
      }
    }
  }
}
