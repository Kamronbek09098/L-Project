import { randomUUID } from 'node:crypto';
import { DeviceSession, DeviceStatus } from '../entities/device-session.entity.js';

// Yangi qurilma o'zidan oldin ulangan qurilmalarni shu vaqt o'tmaguncha chiqara olmaydi
// (token o'g'irlansa, egasini akkauntdan chiqarib yubormasligi uchun)
export const REVOKE_LOCK_MS = 24 * 60 * 60 * 1000;

// lastSeenAt har so'rovda emas, shu oraliqda bir marta yangilanadi
const TOUCH_MS = 5 * 60 * 1000;

function Ip(request: any): string | null {
  const forwarded = String(request.headers?.['x-forwarded-for'] ?? '').split(',')[0].trim();
  return (forwarded || request.ip || null)?.slice(0, 64) ?? null;
}

// Kirish yoki ro'yxatdan o'tishda chaqiriladi: tokenga yoziladigan deviceId ni qaytaradi
export async function OpenDevice(userId: number, request: any): Promise<string> {
  const deviceId = randomUUID();
  await DeviceSession.save(
    DeviceSession.create({
      userId: userId,
      deviceId: deviceId,
      userAgent: String(request.headers?.['user-agent'] ?? '').slice(0, 400) || null,
      ipAddress: Ip(request),
      lastSeenAt: new Date(),
    }),
  );
  return deviceId;
}

// Guard uchun: qurilma faolmi (chiqarilgan bo'lsa token yaroqsiz)
export async function CheckDevice(userId: number, deviceId: string, request: any): Promise<boolean> {
  const session = await DeviceSession.findOneBy({ userId: userId, deviceId: deviceId });
  if (!session || session.status !== DeviceStatus.Active) {
    return false;
  }
  if (Date.now() - session.lastSeenAt.getTime() > TOUCH_MS) {
    await DeviceSession.update({ id: session.id }, { lastSeenAt: new Date(), ipAddress: Ip(request) ?? session.ipAddress });
  }
  return true;
}

export function RevokeLockedUntil(current: DeviceSession | null, other: DeviceSession): Date | null {
  if (!current || other.createdAt >= current.createdAt) {
    return null;
  }
  const until = new Date(current.createdAt.getTime() + REVOKE_LOCK_MS);
  return until.getTime() > Date.now() ? until : null;
}
