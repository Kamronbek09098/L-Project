import { Body, Controller, Get, NotFoundException, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsIn, IsString, MaxLength, MinLength, ValidateNested } from 'class-validator';
import { Requires } from '../core/decorators/requires.decorator.js';
import { AiEnabled, AiModel, AskJson, type ChatTurn, SpendOne, UsageToday } from './ai.js';
import { Mistake, MistakeCategory } from './entities/mistake.entity.js';
import { TranslatorHistory } from './entities/translator-history.entity.js';

// AI Yor sahnalari: suhbat shu vaziyatda o'tadi
export const SCENES = [
  { id: 'airport', title: 'Aeroportda', subtitle: "Ro'yxatdan o'tish", level: 'B1', start: 'Good morning! Where are you flying today?', role: 'a friendly airline check-in agent at an international airport' },
  { id: 'cafe', title: 'Kafeda', subtitle: 'Buyurtma', level: 'A2', start: 'Hi there! What can I get for you today?', role: 'a barista in a busy London cafe' },
  { id: 'interview', title: 'Ish intervyusi', subtitle: 'Karyera', level: 'B2', start: 'Thanks for coming in. Could you tell me a little about yourself?', role: 'a polite HR manager interviewing a candidate for an office job' },
  { id: 'hotel', title: 'Mehmonxonada', subtitle: 'Joylashish', level: 'B1', start: 'Welcome to the Grand Hotel! Do you have a reservation?', role: 'a hotel receptionist checking in a guest' },
];

const LANGUAGES: Record<string, string> = { uz: "O'zbekcha", en: 'English', ru: 'Русский' };

export class ChatTurnDto {
  @ApiProperty({ enum: ['user', 'assistant'] })
  @IsIn(['user', 'assistant'])
  role: 'user' | 'assistant';

  @ApiProperty()
  @IsString()
  @MinLength(1)
  @MaxLength(1000)
  content: string;
}

export class ChatDto {
  @ApiProperty({ enum: SCENES.map((x) => x.id) })
  @IsIn(SCENES.map((x) => x.id))
  scene: string;

  @ApiProperty({ type: [ChatTurnDto], description: "Suhbat tarixi, oxirgisi foydalanuvchi xabari" })
  @IsArray()
  @ArrayMaxSize(40)
  @ValidateNested({ each: true })
  @Type(() => ChatTurnDto)
  messages: ChatTurnDto[];
}

export class TranslateDto {
  @ApiProperty()
  @IsString()
  @MinLength(1)
  @MaxLength(5000)
  text: string;

  @ApiProperty({ enum: ['auto', ...Object.keys(LANGUAGES)] })
  @IsIn(['auto', ...Object.keys(LANGUAGES)])
  source: string;

  @ApiProperty({ enum: Object.keys(LANGUAGES) })
  @IsIn(Object.keys(LANGUAGES))
  target: string;
}

type ChatAnswer = {
  reply: string;
  replyUz: string;
  correction: { hasMistake: boolean; category: 'grammar' | 'vocabulary'; wrong: string; correct: string; note: string };
  newWords: string[];
  analysis: { grammar: number; vocabulary: number; fluency: number };
};

const CHAT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['reply', 'replyUz', 'correction', 'newWords', 'analysis'],
  properties: {
    reply: { type: 'string', description: 'Your next line in the role-play, in English, 1-3 short sentences' },
    replyUz: { type: 'string', description: 'Uzbek (Latin) translation of reply' },
    correction: {
      type: 'object',
      additionalProperties: false,
      required: ['hasMistake', 'category', 'wrong', 'correct', 'note'],
      properties: {
        hasMistake: { type: 'boolean' },
        category: { type: 'string', enum: ['grammar', 'vocabulary'] },
        wrong: { type: 'string', description: "The learner's wrong phrase, empty if no mistake" },
        correct: { type: 'string', description: 'The corrected phrase, empty if no mistake' },
        note: { type: 'string', description: 'Short explanation in Uzbek (Latin), empty if no mistake' },
      },
    },
    newWords: { type: 'array', maxItems: 4, items: { type: 'string' }, description: 'Up to 4 useful English words or phrases from this turn' },
    analysis: {
      type: 'object',
      additionalProperties: false,
      required: ['grammar', 'vocabulary', 'fluency'],
      properties: {
        grammar: { type: 'integer', minimum: 0, maximum: 100 },
        vocabulary: { type: 'integer', minimum: 0, maximum: 100 },
        fluency: { type: 'integer', minimum: 0, maximum: 100 },
      },
    },
  },
};

type TranslateAnswer = { detected: string; translation: string; explanation: string; variants: { text: string; label: string }[] };

const TRANSLATE_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['detected', 'translation', 'explanation', 'variants'],
  properties: {
    detected: { type: 'string', enum: ['uz', 'en', 'ru', 'other'], description: 'Language of the source text' },
    translation: { type: 'string' },
    explanation: { type: 'string', description: 'Why it is translated this way, in Uzbek (Latin), 1-3 sentences' },
    variants: {
      type: 'array',
      maxItems: 3,
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['text', 'label'],
        properties: {
          text: { type: 'string' },
          label: { type: 'string', description: "One Uzbek word describing the variant, e.g. rasmiy, qisqa, so'zlashuv" },
        },
      },
    },
  },
};

@Controller('v1/ai')
@ApiBearerAuth()
export class AiPublicController {
  @Get('status')
  @Requires('ai:chat')
  async status(@Req() request: any) {
    return { enabled: AiEnabled(), model: AiModel(), scenes: SCENES.map(({ role, ...x }) => x), ...(await UsageToday(request.user.id)) };
  }

  @Post('chat')
  @Requires('ai:chat')
  async chat(@Req() request: any, @Body() payload: ChatDto) {
    const scene = SCENES.find((x) => x.id === payload.scene);
    const last = payload.messages.at(-1);
    if (!scene || !last || last.role !== 'user') {
      throw new NotFoundException('Scene or message not found');
    }
    await SpendOne(request.user.id);

    const instructions = [
      `You are "AI Yor", an English speaking partner for Uzbek learners. Play ${scene.role}.`,
      `Speak at CEFR ${scene.level} level: short, natural sentences. Always stay in the role and keep the conversation going with a question.`,
      "Check only the learner's LAST message. If it has a real grammar or word-choice mistake, fill correction; otherwise hasMistake=false and empty strings.",
      'Explanations and translations must be in Uzbek (Latin script). Scores reflect the whole conversation so far.',
    ].join('\n');

    const turns: ChatTurn[] = [{ role: 'assistant', content: scene.start }, ...payload.messages.slice(-12)];
    const answer = await AskJson<ChatAnswer>('ai_yor_turn', instructions, turns, CHAT_SCHEMA);

    if (answer.correction.hasMistake && answer.correction.wrong && answer.correction.correct) {
      await SaveMistake(request.user.id, answer.correction.category as MistakeCategory, `AI Yor · ${scene.title}`, answer.correction);
    }
    return answer;
  }

  @Post('translate')
  @Requires('ai:translate')
  async translate(@Req() request: any, @Body() payload: TranslateDto) {
    await SpendOne(request.user.id);
    const instructions = [
      payload.source === 'auto'
        ? `Detect the language of the text and translate it to ${LANGUAGES[payload.target]}.`
        : `Translate from ${LANGUAGES[payload.source]} to ${LANGUAGES[payload.target]}.`,
      'Keep the meaning, tone and formatting of the original; the result must sound natural to a native speaker.',
      'Give the main translation, up to 3 alternative variants with a one-word Uzbek label each, and a short explanation in Uzbek (Latin script) of the key choices (word order, tense, idioms).',
    ].join('\n');
    const answer = await AskJson<TranslateAnswer>('translation', instructions, [{ role: 'user', content: payload.text }], TRANSLATE_SCHEMA, 1500);

    await TranslatorHistory.save(
      TranslatorHistory.create({ userId: request.user.id, source: payload.source === 'auto' && answer.detected in LANGUAGES ? answer.detected : payload.source, target: payload.target, text: payload.text.slice(0, 5000), translation: answer.translation }),
    );
    return answer;
  }

  @Get('translate/history')
  @Requires('ai:translate')
  async history(@Req() request: any) {
    return TranslatorHistory.find({ where: { userId: request.user.id }, order: { createdAt: 'DESC' }, take: 20 });
  }
}

// Xato avval ham bo'lgan bo'lsa, soni oshadi va yana "tuzatilmagan" bo'ladi
export async function SaveMistake(userId: number, category: MistakeCategory, source: string, x: { wrong: string; correct: string; note: string }) {
  const wrong = x.wrong.trim().slice(0, 300);
  const correct = x.correct.trim().slice(0, 300);
  const existing = await Mistake.findOneBy({ userId: userId, wrong: wrong, correct: correct });
  if (existing) {
    existing.count = existing.count + 1;
    existing.fixed = false;
    existing.source = source;
    await Mistake.save(existing);
    return;
  }
  await Mistake.save(Mistake.create({ userId: userId, category: category, source: source, wrong: wrong, correct: correct, note: x.note.trim().slice(0, 500) }));
}
