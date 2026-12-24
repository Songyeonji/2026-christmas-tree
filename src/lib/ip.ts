import 'server-only';
import { createHmac } from 'node:crypto';
import { headers } from 'next/headers';

export async function getIpHash() {
  // 따로 정하지 않으면 이미 비밀인 DB 연결 문자열을 키로 쓴다
  const secret = process.env.IP_HASH_SECRET || process.env.DATABASE_URL;
  if (!secret) throw new Error('DATABASE_URL이 설정되지 않았습니다.');
  const ip = (await headers()).get('x-forwarded-for')?.split(',')[0].trim() || 'unknown';
  return createHmac('sha256', secret).update(ip).digest('hex');
}
