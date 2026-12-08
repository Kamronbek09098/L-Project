import { BadRequestException, Body, ConflictException, Controller, Delete, Get, NotFoundException, Param, ParseIntPipe, Patch, Post, Query, Req } from '@nestjs/common';
import { WordListCreateDto } from './dtos/word-list.create.dto';
import { WordList } from '../entities/word-list.entity';
import { WordListUpdateDto } from './dtos/word-list.update.dto';
import { WordListItem } from '../entities/word-list-item.entity';
import { WordListCategory } from '../entities/word-list-category.entity';
import { plainToInstance } from 'class-transformer';
import { WordListListDto } from './dtos/word-list.list.dto';
import { WordListFilterDto } from './dtos/word-list.filter.dto';
import { WordListWordDto } from './dtos/word-list.word.dto';
import { Word } from '../entities/word.entity';
import { Requires } from '../../../core/decorators/requires.decorator';
import { ApiBearerAuth } from '@nestjs/swagger';

@Controller('v1/word-lists')
@ApiBearerAuth()
export class WordListPublicController {
  @Post('create')
  @Requires('word-list:create')
  async create(@Req() request: any, @Body() payload: WordListCreateDto) {
    const category = await WordListCategory.findOneBy({ id: payload.categoryId, userId: request.user.id });
    if (!category) {
      throw new NotFoundException('Category with given id does not exist');
    }

    let newWordList: WordList = WordList.create(payload as WordList);
    await WordList.save(newWordList);

    category.listCount = category.listCount + 1;
    await WordListCategory.save(category);

    return newWordList;
  }

  @Get('get-all')
  @Requires('word-list:get-all')
  async getAll(@Req() request: any, @Query() filter: WordListFilterDto) {
    const wordLists = await WordList.find({
      where: { categoryId: filter.categoryId, category: { userId: request.user.id } },
      order: { position: 'ASC' },
    });
    return plainToInstance(WordListListDto, wordLists);
  }

  @Get('get/:id')
  @Requires('word-list:get')
  async get(@Req() request: any, @Param('id', ParseIntPipe) id: number) {
    const wordList = await WordList.findOne({
      where: { id: id, category: { userId: request.user.id } },
      relations: { items: { word: true } },
    });
    if (!wordList) {
      throw new NotFoundException('Word list with given id does not exist');
    }

    return {
      ...plainToInstance(WordListListDto, wordList),
      words: wordList.items.map((x) => x.word),
    };
  }

  @Patch('update/:id')
  @Requires('word-list:update')
  async update(@Req() request: any, @Param('id', ParseIntPipe) id: number, @Body() payload: WordListUpdateDto) {
    let wordList = await WordList.findOneBy({ id: id, category: { userId: request.user.id } });
    if (!wordList) {
      throw new NotFoundException('Word list with given id does not exist');
    }

    wordList.title = payload.title ?? wordList.title;
    wordList.description = payload.description ?? wordList.description;
    wordList.position = payload.position ?? wordList.position;

    await WordList.save(wordList);

    return wordList;
  }

  @Delete('delete/:id')
  @Requires('word-list:delete')
  async delete(@Req() request: any, @Param('id', ParseIntPipe) id: number) {
    let wordList = await WordList.findOne({
      where: { id: id, category: { userId: request.user.id } },
      relations: { category: true },
    });
    if (!wordList) {
      throw new NotFoundException('Word list with given id does not exist');
    }

    let category = wordList.category;
    category.listCount = category.listCount - 1;
    category.wordCount = category.wordCount - wordList.wordCount;

    await WordList.remove(wordList);
    await WordListCategory.save(category);
  }

  @Post('add-word/:id')
  @Requires('word-list:add-word')
  async addWord(@Req() request: any, @Param('id', ParseIntPipe) id: number, @Body() payload: WordListWordDto) {
    const wordList = await WordList.findOne({
      where: { id: id, category: { userId: request.user.id } },
      relations: { category: true },
    });
    if (!wordList) {
      throw new NotFoundException('Word list with given id does not exist');
    }

    const word = await Word.findOneBy({ id: payload.wordId });
    if (!word) {
      throw new NotFoundException('Word with given id does not exist');
    }

    if (word.dictionaryId !== wordList.category.dictionaryId) {
      throw new BadRequestException('Word is from another dictionary');
    }

    const alreadyExists = await WordListItem.existsBy({ wordListId: id, wordId: payload.wordId });
    if (alreadyExists) {
      throw new ConflictException('Word is already in this list');
    }

    let newItem = WordListItem.create({ wordListId: id, wordId: payload.wordId, position: payload.position });
    await WordListItem.save(newItem);

    let category = wordList.category;
    wordList.wordCount = wordList.wordCount + 1;
    category.wordCount = category.wordCount + 1;
    await WordList.save(wordList);
    await WordListCategory.save(category);
  }

  @Delete('remove-word/:id/:wordId')
  @Requires('word-list:remove-word')
  async removeWord(@Req() request: any, @Param('id', ParseIntPipe) id: number, @Param('wordId', ParseIntPipe) wordId: number) {
    const wordList = await WordList.findOne({
      where: { id: id, category: { userId: request.user.id } },
      relations: { category: true },
    });
    if (!wordList) {
      throw new NotFoundException('Word list with given id does not exist');
    }

    let item = await WordListItem.findOneBy({ wordListId: id, wordId: wordId });
    if (!item) {
      throw new NotFoundException('Word is not in this list');
    }

    await WordListItem.remove(item);

    let category = wordList.category;
    wordList.wordCount = wordList.wordCount - 1;
    category.wordCount = category.wordCount - 1;
    await WordList.save(wordList);
    await WordListCategory.save(category);
  }
}
