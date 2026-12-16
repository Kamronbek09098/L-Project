import { HttpException, HttpStatus, ServiceUnavailableException } from '@nestjs/common';
import { OpenAI } from 'openai';
import { MoreThanOrEqual } from 'typeorm';
import { Today } from '../league/xp.js';
import { Subscription, SubscriptionStatus } from '../premium/entities/subscription.entity.js';
import { AiUsage } from './entities/ai-usage.entity.js';

// Model .env dan almashtiriladi: OPENAI_MODEL=gpt-6.1-terra
export const AiModel = () => process.env.OPENAI_MODEL || 'gpt-6-luna';

// Bepul foydalanuvchi uchun kunlik AI so'rovlar soni (Premium'da cheksiz)
export const FreeDailyLimit = () => Number(process.env.AI_FREE_DAILY_LIMIT || 20);

let client: OpenAI | null = null;

function Client(): OpenAI {
  if (!process.env.OPENAI_API_KEY) {
    throw new ServiceUnavailableException('AI is not configured');
  }
  client ??= new OpenAI();
  return client;
}

export function AiEnabled(): boolean {
  return Boolean(process.env.OPENAI_API_KEY);
}

export async function IsPremium(userId: number): Promise<boolean> {
  return Subscription.existsBy({ userId: userId, status: SubscriptionStatus.Active, endDate: MoreThanOrEqual(Today()) });
}

export async function UsageToday(userId: number) {
  const usage = await AiUsage.findOneBy({ userId: userId, date: Today() });
  const premium = await IsPremium(userId);
  return { used: usage?.count ?? 0, limit: premium ? null : FreeDailyLimit(), premium: premium };
}

// Limitni tekshiradi va so'rovni hisoblaydi
export async function SpendOne(userId: number) {
  Client();
  const usage = await UsageToday(userId);
  if (usage.limit !== null && usage.used >= usage.limit) {
    throw new HttpException('Daily AI limit reached', HttpStatus.TOO_MANY_REQUESTS);
  }
  const date = Today();
  if (await AiUsage.existsBy({ userId: userId, date: date })) {
    await AiUsage.getRepository().increment({ userId: userId, date: date }, 'count', 1);
    return;
  }
  // Bir vaqtda ikki so'rov kelsa, ikkinchisi unique xatoga tushadi va oshirishga o'tadi
  await AiUsage.save(AiUsage.create({ userId: userId, date: date, count: 1 })).catch(() =>
    AiUsage.getRepository().increment({ userId: userId, date: date }, 'count', 1),
  );
}

export type ChatTurn = { role: 'user' | 'assistant'; content: string };

// Modeldan JSON schema bo'yicha javob oladi
export async function AskJson<T>(name: string, instructions: string, turns: ChatTurn[], schema: Record<string, unknown>, maxTokens = 1200): Promise<T> {
  const response = await Client().responses.create({
    model: AiModel(),
    input: [{ role: 'developer', content: instructions }, ...turns],
    text: { format: { type: 'json_schema', name: name, schema: schema, strict: true } },
    max_output_tokens: maxTokens,
  });

  if (response.status === 'incomplete' || !response.output_text) {
    throw new ServiceUnavailableException('AI response was incomplete');
  }
  return JSON.parse(response.output_text) as T;
}
