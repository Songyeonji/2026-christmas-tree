import { SLOTS } from './tree';
import type { Wish, WishPayload } from './types';

/** 서버 목록에 아직 반영되지 않은 내 소원을 합치고, 자리가 겹치는 오래된 소원을 뺀다. */
export function mergeWishes(data: WishPayload | undefined, mine: Wish[]): Wish[] {
  const latestId = data?.latestId ?? 0;
  const merged = [
    ...mine.filter((w) => w.id > latestId),
    ...(data?.wishes ?? []).filter((w) => w.id <= latestId),
  ];
  const maxId = merged.reduce((max, w) => Math.max(max, w.id), latestId);
  return merged.filter((w) => w.id > maxId - SLOTS);
}

/** 화면에 보여줄 커밋 해시. id마다 다르다. */
export function commitHash(id: number) {
  return (Math.imul(id, 2654435761) >>> 0).toString(16).padStart(8, '0');
}
