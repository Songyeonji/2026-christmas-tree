import type { NextRequest } from 'next/server';
import { getWishLog } from '@/db/queries';

export async function GET(request: NextRequest) {
  const raw = request.nextUrl.searchParams.get('before');
  const before = raw === null ? null : Number(raw);
  if (before !== null && !(Number.isInteger(before) && before > 0 && before <= 2147483647)) {
    return Response.json({ error: 'INVALID' }, { status: 400 });
  }
  try {
    return Response.json(
      { wishes: await getWishLog(before) },
      { headers: { 'Cache-Control': 'public, max-age=0, s-maxage=5' } },
    );
  } catch (error) {
    console.error('소원 목록 조회 실패', error);
    return Response.json({ error: 'UNAVAILABLE' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
}
