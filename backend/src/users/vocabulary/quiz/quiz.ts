import { In } from 'typeorm';
import { Translation } from '../entities/translation.entity.js';

export type Question = { wordId: number; word: string; options: string[]; answer: number };

// Bir xil "seed" bilan har doim bir xil savollar chiqadi (duelda ikkala o'yinchi uchun)
function Random(seed: number) {
  let value = seed % 2147483647;
  if (value <= 0) value += 2147483646;
  return () => {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
}

function Shuffle<T>(items: T[], random: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// So'z -> to'g'ri tarjima + 3 ta noto'g'ri variant
export async function BuildQuestions(count: number, seed: number, dictionaryId?: number | null, wordIds?: number[]): Promise<Question[]> {
  const where: any = {};
  if (dictionaryId) where.word = { dictionaryId: dictionaryId };
  if (wordIds) where.wordId = In(wordIds);

  const translations = await Translation.find({ where: where, relations: { word: true }, order: { id: 'ASC' } });
  const firstByWord = new Map<number, Translation>();
  for (const t of translations) {
    if (!firstByWord.has(t.wordId) || t.position < firstByWord.get(t.wordId)!.position) firstByWord.set(t.wordId, t);
  }

  // Noto'g'ri variantlar uchun shu lug'atdagi boshqa tarjimalar
  let pool = translations;
  if (wordIds) {
    const dictionaries = [...new Set(translations.map((t) => t.word.dictionaryId))];
    pool = dictionaries.length ? await Translation.find({ where: { word: { dictionaryId: In(dictionaries) } }, relations: { word: true } }) : [];
  }
  const values = [...new Set(pool.map((t) => t.value))];

  const random = Random(seed);
  const chosen = Shuffle([...firstByWord.values()], random).slice(0, count);

  return chosen.map((t) => {
    const wrong = Shuffle(values.filter((v) => v !== t.value), random).slice(0, 3);
    const options = Shuffle([t.value, ...wrong], random);
    return { wordId: t.wordId, word: t.word.value, options: options, answer: options.indexOf(t.value) };
  });
}
