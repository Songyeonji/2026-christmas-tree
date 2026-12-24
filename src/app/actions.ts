'use server';

import { sql } from 'drizzle-orm';
import { getDb } from '@/db';
import { wishes } from '@/db/schema';
import { getIpHash } from '@/lib/ip';
import { isBlocked } from '@/lib/moderation';
import type { WishResult } from '@/lib/types';
import { WishInput } from '@/lib/wish-input';

export async function createWish(input: unknown): Promise<WishResult> {
  const parsed = WishInput.safeParse(input);
  if (!parsed.success) return { ok: false, code: 'INVALID' };
  if (isBlocked(parsed.data.nickname, parsed.data.message)) return { ok: false, code: 'BLOCKED' };

  try {
    const db = getDb();
    const ipHash = await getIpHash();

    // 확인과 기록을 한 문장으로 처리해 동시에 온 요청도 하나만 통과시킨다.
    const pass = await db.execute(sql`
      insert into rate_limits (ip_hash, last_at) values (${ipHash}, now())
      on conflict (ip_hash) do update set last_at = now()
      where rate_limits.last_at < now() - interval '15 seconds'
      returning ip_hash`);
    if (pass.rows.length === 0) return { ok: false, code: 'RATE_LIMITED' };

    const [row] = await db.insert(wishes).values(parsed.data).returning();
    return {
      ok: true,
      wish: {
        id: row.id,
        nickname: row.nickname,
        message: row.message,
        color: row.color,
        createdAt: row.createdAt.toISOString(),
      },
    };
  } catch (error) {
    console.error('createWish 실패', error);
    return { ok: false, code: 'SERVER' };
  }
}
