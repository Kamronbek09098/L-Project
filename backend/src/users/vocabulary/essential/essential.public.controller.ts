import { Controller, Get, NotFoundException, Param, ParseIntPipe, Post, Req } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { In } from 'typeorm';
import { Auth } from '../../core/decorators/auth.decorator.js';
import { Requires } from '../../core/decorators/requires.decorator.js';
import { Dictionary } from '../entities/dictionary.entity.js';
import { Example } from '../entities/example.entity.js';
import { Language } from '../entities/language.entity.js';
import { Meaning } from '../entities/meaning.entity.js';
import { PartOfSpeech } from '../entities/part-of-speech.entity.js';
import { Translation } from '../entities/translation.entity.js';
import { WordListCategory } from '../entities/word-list-category.entity.js';
import { WordListItem } from '../entities/word-list-item.entity.js';
import { WordList } from '../entities/word-list.entity.js';
import { Word } from '../entities/word.entity.js';
import { ESSENTIAL_UNITS } from './essential.data.js';

const BOOK = '4000 Essential English Words 1';

const POS: Record<string, [string, string]> = {
  n: ['Ot', 'n.'],
  v: ["Fe'l", 'v.'],
  adj: ['Sifat', 'adj.'],
  adv: ['Ravish', 'adv.'],
  prep: ['Predlog', 'prep.'],
  pron: ['Olmosh', 'pron.'],
  conj: ["Bog'lovchi", 'conj.'],
};

type Entry = { unit: number; value: string; key: string; pos: string; translations: string[]; example: string; usage: string };

const ENTRIES: Entry[] = ESSENTIAL_UNITS.flatMap((text, i) =>
  text.split('\n').map((line) => {
    const [value, pos, translations, example, usage] = line.split('|').map((x) => x.trim());
    return { unit: i + 1, value, key: value.toLowerCase(), pos, translations: translations.split(',').map((x) => x.trim()), example, usage };
  }),
);

let seeded: Promise<number> | null = null;

// So'zlar lug'atda bo'lmasa bir marta qo'shiladi, lug'at id si qaytadi
function SeedEssential(): Promise<number> {
  seeded ??= Word.getRepository()
    .manager.transaction(async (m) => {
      await m.query('SELECT pg_advisory_xact_lock(40001)');

      let en = await m.findOneBy(Language, { shortCode: 'en' });
      en ??= await m.save(m.create(Language, { title: 'English', nativeTitle: 'English', shortCode: 'en' }));
      let uz = await m.findOneBy(Language, { shortCode: 'uz' });
      uz ??= await m.save(m.create(Language, { title: "O'zbek", nativeTitle: "O'zbekcha", shortCode: 'uz' }));

      let dictionary = await m.findOne(Dictionary, { where: { sourceLanguageId: en.id, targetLanguageId: uz.id }, order: { id: 'ASC' } });
      dictionary ??= await m.save(m.create(Dictionary, { title: "Inglizcha–O'zbekcha", sourceLanguageId: en.id, targetLanguageId: uz.id }));

      const existing = await m.find(Word, { where: { dictionaryId: dictionary.id, normalizedValue: In(ENTRIES.map((x) => x.key)) } });
      const known = new Set(existing.map((x) => x.normalizedValue));
      const missing = ENTRIES.filter((x) => !known.has(x.key));
      if (!missing.length) return dictionary.id;

      const parts = new Map<string, number>();
      for (const [code, [title, shortTitle]] of Object.entries(POS)) {
        let part = await m.findOneBy(PartOfSpeech, { languageId: en.id, title });
        part ??= await m.save(m.create(PartOfSpeech, { languageId: en.id, title, shortTitle, position: Object.keys(POS).indexOf(code) + 1 }));
        parts.set(code, part.id);
      }

      const words = await m.save(missing.map((x) => m.create(Word, { dictionaryId: dictionary.id, partOfSpeechId: parts.get(x.pos)!, value: x.value, normalizedValue: x.key })));
      const meanings = await m.save(
        missing.map((x, i) => {
          const main = x.translations[0];
          return m.create(Meaning, { wordId: words[i].id, shortValue: main.charAt(0).toUpperCase() + main.slice(1), value: x.translations.join(', '), normalizedValue: main.toLowerCase(), position: 1 });
        }),
      );
      await m.save(
        missing.flatMap((x, i) =>
          x.translations.map((t, j) => m.create(Translation, { dictionaryId: dictionary.id, wordId: words[i].id, meaningId: meanings[i].id, value: t, normalizedValue: t.toLowerCase(), position: j + 1 })),
        ),
      );
      await m.save(missing.map((x, i) => m.create(Example, { meaningId: meanings[i].id, value: x.example, usage: x.usage })));

      dictionary.wordCount = await m.countBy(Word, { dictionaryId: dictionary.id });
      await m.save(dictionary);
      return dictionary.id;
    })
    .catch((error) => {
      seeded = null;
      throw error;
    });
  return seeded;
}

async function UnitWords(dictionaryId: number) {
  const words = await Word.find({ where: { dictionaryId, normalizedValue: In(ENTRIES.map((x) => x.key)) }, order: { id: 'ASC' } });
  const ids = new Map<string, number>();
  for (const word of words) if (!ids.has(word.normalizedValue)) ids.set(word.normalizedValue, word.id);
  return ids;
}

@Controller('v1/essential')
@ApiBearerAuth()
export class EssentialPublicController {
  @Get()
  @Requires('word-list:get-all')
  @Auth()
  async getAll(@Req() request: any) {
    const dictionaryId = await SeedEssential();
    const ids = await UnitWords(dictionaryId);

    const category = await WordListCategory.findOneBy({ userId: request.user.id, dictionaryId, title: BOOK });
    const lists = category ? await WordList.findBy({ categoryId: category.id }) : [];

    return {
      title: BOOK,
      dictionaryId,
      units: ESSENTIAL_UNITS.map((_, i) => ({
        unit: i + 1,
        listId: lists.find((x) => x.title === `Unit ${i + 1}`)?.id ?? null,
        words: ENTRIES.filter((x) => x.unit === i + 1).map((x) => ({
          id: ids.get(x.key) ?? null,
          value: x.value,
          pos: POS[x.pos][1],
          translation: x.translations.join(', '),
          example: x.example,
          usage: x.usage,
        })),
      })),
    };
  }

  @Post(':unit/add')
  @Requires('word-list:create')
  @Auth()
  async add(@Req() request: any, @Param('unit', ParseIntPipe) unit: number) {
    if (unit < 1 || unit > ESSENTIAL_UNITS.length) throw new NotFoundException('Unit does not exist');

    const dictionaryId = await SeedEssential();
    const ids = await UnitWords(dictionaryId);
    const wordIds = ENTRIES.filter((x) => x.unit === unit)
      .map((x) => ids.get(x.key))
      .filter((x): x is number => x !== undefined);

    let category = await WordListCategory.findOneBy({ userId: request.user.id, dictionaryId, title: BOOK });
    if (!category) {
      const position = (await WordListCategory.countBy({ userId: request.user.id })) + 1;
      category = await WordListCategory.save(WordListCategory.create({ userId: request.user.id, dictionaryId, title: BOOK, description: '30 bo\'lim × 20 so\'z', position }));
    }

    const title = `Unit ${unit}`;
    let list = await WordList.findOneBy({ categoryId: category.id, title });
    if (!list) {
      list = await WordList.save(WordList.create({ categoryId: category.id, title, position: unit }));
      category.listCount = category.listCount + 1;
    }

    const present = new Set((await WordListItem.findBy({ wordListId: list.id })).map((x) => x.wordId));
    const fresh = wordIds.filter((x) => !present.has(x));
    if (fresh.length) {
      await WordListItem.save(fresh.map((wordId) => WordListItem.create({ wordListId: list.id, wordId, position: wordIds.indexOf(wordId) + 1 })));
      list.wordCount = list.wordCount + fresh.length;
      category.wordCount = category.wordCount + fresh.length;
      await WordList.save(list);
    }
    await WordListCategory.save(category);

    return { listId: list.id, added: fresh.length };
  }
}
