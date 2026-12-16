import { League } from './entities/league.entity.js';
import { LeagueMember } from './entities/league-member.entity.js';
import { ActivityDay } from '../learn/entities/social.entity.js';

// Toshkent vaqti bo'yicha bugungi sana: YYYY-MM-DD
export function Today(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tashkent' }).format(new Date());
}

function Yesterday(): string {
  const date = new Date(`${Today()}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
}

// Foydalanuvchining liga a'zoligi; bo'lmasa eng past ligaga qo'shiladi
export async function GetMember(userId: number): Promise<LeagueMember | null> {
  let member = await LeagueMember.findOne({ where: { userId: userId }, relations: { league: true } });
  if (member) {
    return member;
  }

  const lowest = await League.findOne({ where: {}, order: { level: 'ASC' } });
  if (!lowest) {
    return null;
  }

  await LeagueMember.save(LeagueMember.create({ userId: userId, leagueId: lowest.id }));
  return LeagueMember.findOne({ where: { userId: userId }, relations: { league: true } });
}

// Streak bugun uzilganmi (oxirgi faollik kecha ham, bugun ham emas)
export function CurrentStreak(member: LeagueMember | null): number {
  if (!member || !member.lastActiveDate) {
    return 0;
  }
  return member.lastActiveDate === Today() || member.lastActiveDate === Yesterday() ? member.streak : 0;
}

// XP qo'shadi va streakni yangilaydi
export async function AwardXp(userId: number, amount: number): Promise<LeagueMember | null> {
  const member = await GetMember(userId);
  if (!member) {
    return null;
  }

  const today = Today();
  if (member.lastActiveDate !== today) {
    member.streak = member.lastActiveDate === Yesterday() ? member.streak + 1 : 1;
    member.lastActiveDate = today;
  }

  member.weeklyXp = member.weeklyXp + amount;
  member.totalXp = member.totalXp + amount;
  await LeagueMember.save(member);

  // Profildagi faollik xaritasi uchun kunlik XP
  const day = await ActivityDay.findOneBy({ userId: userId, date: today });
  if (day) {
    await ActivityDay.getRepository().increment({ id: day.id }, 'xp', amount);
  } else {
    await ActivityDay.save(ActivityDay.create({ userId: userId, date: today, xp: amount })).catch(() => ActivityDay.getRepository().increment({ userId: userId, date: today }, 'xp', amount));
  }
  return member;
}
