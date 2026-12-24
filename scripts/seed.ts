/** 첫 방문자가 빈 트리를 보지 않도록 운영자 소원을 단다. 내용은 자유롭게 바꾼다. */
import { neon } from '@neondatabase/serverless';
import { config } from 'dotenv';
import { drizzle } from 'drizzle-orm/neon-http';
import { wishes } from '../src/db/schema';

config({ path: '.env.local', quiet: true });

const messages = [
  '이 트리에 소원이 가득 달리게 해주세요',
  '내년에는 금요일 저녁 배포가 없기를',
  '모두의 빌드가 한 번에 통과하길',
  '따뜻한 집에서 따뜻한 밥 먹는 연말이 되길',
  '올해 고생한 모든 사람에게 푹 쉬는 하루를',
  '새해에는 미뤄둔 사이드 프로젝트를 끝내게 해주세요',
  '아픈 사람 없이 건강한 한 해가 되길',
  '오늘 밤, 눈이 예쁘게 내리길',
];

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('.env.local에 DATABASE_URL을 넣어 주세요.');
  const db = drizzle(neon(url));
  if ((await db.select({ id: wishes.id }).from(wishes).limit(1)).length > 0) {
    console.log('이미 소원이 있어서 건너뜁니다.');
    return;
  }
  await db.insert(wishes).values(messages.map((message, i) => ({ nickname: '트리지기', message, color: i % 4 })));
  console.log(`소원 ${messages.length}개를 달았습니다.`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
