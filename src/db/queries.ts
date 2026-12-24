import 'server-only';
import { and, desc, eq, gt, lt, sql } from 'drizzle-orm';
import { SLOTS } from '@/lib/tree';
import { getDb } from '.';
import { wishes } from './schema';

const publicColumns = {
  id: wishes.id,
  nickname: wishes.nickname,
  message: wishes.message,
  color: wishes.color,
  createdAt: wishes.createdAt,
};

export async function getTreeWishes() {
  const db = getDb();
  const [{ latestId }] = await db
    .select({ latestId: sql<number>`coalesce(max(${wishes.id}), 0)`.mapWith(Number) })
    .from(wishes);
  const rows = await db
    .select(publicColumns)
    .from(wishes)
    .where(and(eq(wishes.hidden, false), gt(wishes.id, latestId - SLOTS)))
    .orderBy(desc(wishes.id))
    .limit(SLOTS);
  return { latestId, wishes: rows };
}

export const LOG_PAGE = 30;

export function getWishLog(before: number | null) {
  return getDb()
    .select(publicColumns)
    .from(wishes)
    .where(and(eq(wishes.hidden, false), before === null ? undefined : lt(wishes.id, before)))
    .orderBy(desc(wishes.id))
    .limit(LOG_PAGE);
}
