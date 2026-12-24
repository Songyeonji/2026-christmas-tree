import { connection } from 'next/server';
import { getTreeWishes } from '@/db/queries';

export async function GET() {
  await connection(); // 빌드 때 미리 렌더링하지 않는다
  try {
    return Response.json(await getTreeWishes(), {
      headers: { 'Cache-Control': 'public, max-age=0, s-maxage=5' },
    });
  } catch (error) {
    console.error('소원 조회 실패', error);
    return Response.json({ error: 'UNAVAILABLE' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
}
