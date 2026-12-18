import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { In, Raw } from 'typeorm';
import { Auth } from '../../core/decorators/auth.decorator.js';
import { Requires } from '../../core/decorators/requires.decorator.js';
import { Dictionary } from '../entities/dictionary.entity.js';
import { Example } from '../entities/example.entity.js';
import { Language } from '../entities/language.entity.js';
import { Meaning } from '../entities/meaning.entity.js';
import { PartOfSpeech } from '../entities/part-of-speech.entity.js';
import { Translation } from '../entities/translation.entity.js';
import { Word } from '../entities/word.entity.js';
import { ESSENTIAL_UNITS } from './essential.data.js';
import { ESSENTIAL2_UNITS } from './essential2.data.js';
import { LEVELS, WORD_LEVEL } from './levels.data.js';

const BOOKS: Record<number, { title: string; units: string[] }> = {
  1: { title: '4000 Essential English Words 1', units: ESSENTIAL_UNITS },
  2: { title: '4000 Essential English Words 2', units: ESSENTIAL2_UNITS },
};

const POS: Record<string, [string, string]> = {
  n: ['Ot', 'n.'],
  v: ["Fe'l", 'v.'],
  adj: ['Sifat', 'adj.'],
  adv: ['Ravish', 'adv.'],
  prep: ['Predlog', 'prep.'],
  pron: ['Olmosh', 'pron.'],
  conj: ["Bog'lovchi", 'conj.'],
};

type Entry = { book: number; unit: number; value: string; key: string; pos: string; translations: string[]; example: string; usage: string };

const ENTRIES: Entry[] = Object.entries(BOOKS).flatMap(([book, { units }]) =>
  units.flatMap((text, i) =>
    text.split('\n').map((line) => {
      const [value, pos, translations, example, usage] = line.split('|').map((x) => x.trim());
      return { book: Number(book), unit: i + 1, value, key: value.toLowerCase(), pos: pos === 'aux' ? 'v' : pos, translations: translations.split(',').map((x) => x.trim()), example, usage };
    }),
  ),
);

// Kitobdagi so'zlar (lug'at filtri uchun)
export function EssentialKeys(book: number) {
  return [...new Set(ENTRIES.filter((x) => x.book === book).map((x) => x.key))];
}

let leveled: Promise<void> | null = null;

// So'zlarning darajasi (A1, A2, ...) bo'sh yoki boshqacha bo'lsa yoziladi, har ishga tushganda bir marta tekshiriladi
export function ApplyLevels(): Promise<void> {
  leveled ??= (async () => {
    for (const level of Object.keys(LEVELS)) {
      const keys = [...WORD_LEVEL].filter(([, x]) => x === level).map(([word]) => word);
      await Word.update({ normalizedValue: In(keys), level: Raw((a) => `(${a} IS NULL OR ${a} <> :level)`, { level }) }, { level });
    }
  })().catch((error) => {
    leveled = null;
    throw error;
  });
  return leveled;
}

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
      const missing = [...new Map(ENTRIES.filter((x) => !known.has(x.key)).map((x) => [x.key, x])).values()];
      if (!missing.length) return dictionary.id;

      const parts = new Map<string, number>();
      for (const [code, [title, shortTitle]] of Object.entries(POS)) {
        let part = await m.findOneBy(PartOfSpeech, { languageId: en.id, title });
        part ??= await m.save(m.create(PartOfSpeech, { languageId: en.id, title, shortTitle, position: Object.keys(POS).indexOf(code) + 1 }));
        parts.set(code, part.id);
      }

      const words = await m.save(missing.map((x) => m.create(Word, { dictionaryId: dictionary.id, partOfSpeechId: parts.get(x.pos)!, value: x.value, normalizedValue: x.key, level: WORD_LEVEL.get(x.key) ?? null })));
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
  async getAll(@Query('book') book?: string) {
    const number = BOOKS[Number(book)] ? Number(book) : 1;
    const dictionaryId = await SeedEssential();
    await ApplyLevels();
    const ids = await UnitWords(dictionaryId);

    return {
      book: number,
      title: BOOKS[number].title,
      dictionaryId,
      units: BOOKS[number].units.map((_, i) => ({
        unit: i + 1,
        words: ENTRIES.filter((x) => x.book === number && x.unit === i + 1).map((x) => ({
          id: ids.get(x.key) ?? null,
          value: x.value,
          pos: POS[x.pos][1],
          level: WORD_LEVEL.get(x.key) ?? null,
          translation: x.translations.join(', '),
          example: x.example,
          usage: x.usage,
        })),
      })),
    };
  }

}
