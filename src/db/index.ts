import 'server-only';
import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';

function connect() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL이 설정되지 않았습니다.');
  return drizzle(neon(url));
}

let client: ReturnType<typeof connect> | undefined;

/** 환경 변수 없이도 빌드가 되도록 첫 요청 때 연결한다. */
export function getDb() {
  return (client ??= connect());
}
