import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isBlocked } from '../src/lib/moderation';
import { facingRotation, shortestTurn, SLOTS, wishPosition } from '../src/lib/tree';
import type { Wish } from '../src/lib/types';
import { WishInput } from '../src/lib/wish-input';
import { commitHash, mergeWishes } from '../src/lib/wishes';

const wish = (id: number): Wish => ({ id, nickname: 'n', message: 'm', color: 0, createdAt: '' });

test('연속한 소원 300개는 자리가 겹치지 않는다', () => {
  const seen = new Set(Array.from({ length: SLOTS }, (_, i) => wishPosition(i + 1234).join()));
  assert.equal(seen.size, SLOTS);
});

test('facingRotation은 소원을 카메라 쪽으로 돌린다', () => {
  for (let id = 1; id <= SLOTS; id++) {
    const [x, , z] = wishPosition(id);
    const a = facingRotation(id);
    assert.ok(Math.abs(x * Math.cos(a) + z * Math.sin(a)) < 1e-9);
    assert.ok(-x * Math.sin(a) + z * Math.cos(a) > 0);
  }
  assert.ok(Math.abs(shortestTurn(0.1, 6.2)) < Math.PI);
});

test('내 소원은 서버 목록에 들어오면 한 번만 보인다', () => {
  assert.deepEqual(mergeWishes({ latestId: 1, wishes: [wish(1)] }, [wish(2)]).map((w) => w.id), [2, 1]);
  assert.deepEqual(mergeWishes({ latestId: 2, wishes: [wish(2), wish(1)] }, [wish(2)]).map((w) => w.id), [2, 1]);
  // 운영자가 숨긴 내 소원은 되살아나지 않는다
  assert.deepEqual(mergeWishes({ latestId: 2, wishes: [wish(1)] }, [wish(2)]).map((w) => w.id), [1]);
  assert.equal(mergeWishes(undefined, []).length, 0);
});

test('입력을 다듬고 길이를 지킨다', () => {
  const ok = WishInput.parse({ nickname: ' 연지\n', message: 'a\u202eb', color: 1 });
  assert.equal(ok.nickname, '연지');
  assert.equal(ok.message, 'a b');
  for (const bad of [
    { nickname: '', message: 'x', color: 0 },
    { nickname: '가'.repeat(13), message: 'x', color: 0 },
    { nickname: 'a', message: '가'.repeat(101), color: 0 },
    { nickname: 'a', message: 'x', color: 4 },
    null,
  ]) assert.equal(WishInput.safeParse(bad).success, false);
});

test('막을 표현만 막는다', () => {
  for (const t of ['씨발', '시.발', 'https://spam.kr', '010-1234-5678']) assert.equal(isBlocked(t), true, t);
  for (const t of ['다시 발레 배우기', '다시발표 잘하기', '2027년 1월 1일 합격', '새해의 시발점']) assert.equal(isBlocked(t), false, t);
});

test('커밋 해시는 겹치지 않는다', () => {
  assert.equal(new Set(Array.from({ length: 5000 }, (_, i) => commitHash(i + 1))).size, 5000);
});
