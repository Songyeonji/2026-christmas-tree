/** 아직 적용하지 않은 drizzle/ 마이그레이션을 DB에 반영한다. Vercel 빌드 때 자동으로 실행된다. */
import { neon } from '@neondatabase/serverless';
import { config } from 'dotenv';
import { drizzle } from 'drizzle-orm/neon-http';
import { migrate } from 'drizzle-orm/neon-http/migrator';

config({ path: '.env.local', quiet: true });

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.warn('DATABASE_URL이 없어 테이블 생성을 건너뜁니다. DB를 연결한 뒤 다시 배포해 주세요.');
    return;
  }
  await migrate(drizzle(neon(url)), { migrationsFolder: 'drizzle' });
  console.log('테이블이 준비됐습니다.');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
