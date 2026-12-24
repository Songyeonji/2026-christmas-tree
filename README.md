# 소원 트리

닉네임과 소원을 적으면 코드 글자로 만든 3D 크리스마스 트리에 구슬로 달립니다. 구슬을 누르면 `git show`처럼 소원이 열립니다.

![코드 글자로 만든 크리스마스 트리](src/app/opengraph-image.png)

휠, 두 손가락, `+` `-` 버튼으로 확대하고, 끌어서 돌립니다. 선물 상자 7개에는 각각 다른 장난이 숨어 있습니다.

Next.js 16, React Three Fiber, Neon(Postgres) + Drizzle, Tone.js를 씁니다.

## 실행

1. [Neon](https://neon.com)에서 프로젝트를 만들고 연결 문자열을 복사합니다.
2. `.env.example`을 `.env.local`로 복사하고 `DATABASE_URL`을 채웁니다.

3. 설치하고 테이블을 만든 뒤 실행합니다.

   ```bash
   npm install
   npm run db:migrate # 테이블 생성
   npm run db:seed    # 첫 소원 8개 (선택)
   npm run dev
   ```

`http://localhost:3000/?to=연지`처럼 열면 이름을 넣어 인사합니다.

## 배포

Vercel에서 이 저장소를 가져오고 Storage 탭에서 Neon을 연결하면 `DATABASE_URL`이 자동으로 등록됩니다. 테이블은 빌드할 때 만들어집니다. DB를 나중에 연결했다면 한 번 다시 배포합니다.

## 운영

Neon 콘솔의 SQL Editor에서 실행합니다.

```sql
-- 소원 숨기기. 열려 있는 화면에는 약 15초 안에 반영됩니다.
update wishes set hidden = true where id = 123;

-- 카드에 보이는 커밋 해시 대신 내용으로 id 찾기
select id, nickname, message from wishes where message like '%찾을 말%';

-- 행사가 끝나면 도배 방지용 IP 해시 지우기
delete from rate_limits;
```

막을 표현은 `src/lib/moderation.ts`에 추가합니다. 같은 IP에서는 15초에 하나씩 쓸 수 있습니다.

## 바꾸기

| 바꿀 것 | 파일 |
| --- | --- |
| 색 | `src/lib/palette.ts`, `src/app/globals.css` |
| 트리 모양 | `src/lib/tree.ts`의 `treeRadius` |
| 트리의 글자와 단어 | `src/lib/tree-text.ts` |
| 선물 상자 | `src/components/scene/Gifts.tsx` |
| 선물 속 장난 | `src/lib/surprises.ts`, `src/components/scene/Surprises.tsx` |
| 하늘과 설산 | `src/components/scene/Landscape.tsx` |
| 캐롤 | `src/audio/scores.ts` |

`three`는 0.187.0으로 고정했습니다. `postprocessing`이 아직 0.188을 지원하지 않습니다.

## 검사

```bash
npm test && npm run lint && npm run typecheck && npm run build
```
