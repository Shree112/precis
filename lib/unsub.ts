import { createHmac, timingSafeEqual } from 'crypto';

/** Per-reader code for the email's Unsubscribe link, so nobody can unsubscribe someone else. Server only. */
export function unsubToken(userId: string): string {
  return createHmac('sha256', process.env.CRON_SECRET || '').update(`unsub:${userId}`).digest('hex').slice(0, 32);
}

export function unsubOk(userId: string, token: string): boolean {
  if (!process.env.CRON_SECRET || !userId || !token) return false;
  const a = Buffer.from(unsubToken(userId));
  const b = Buffer.from(token);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function unsubUrl(base: string, userId: string): string {
  return `${base}/unsubscribe?u=${encodeURIComponent(userId)}&t=${unsubToken(userId)}`;
}
