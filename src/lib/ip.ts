import 'server-only';
import { createHmac } from 'node:crypto';
import { headers } from 'next/headers';

export async function getIpHash() {
  const secret = process.env.IP_HASH_SECRET;
  if (!secret) throw new Error('IP_HASH_SECRET이 설정되지 않았습니다.');
  const ip = (await headers()).get('x-forwarded-for')?.split(',')[0].trim() || 'unknown';
  return createHmac('sha256', secret).update(ip).digest('hex');
}
