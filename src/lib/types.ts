export type Wish = {
  id: number;
  nickname: string;
  message: string;
  color: number;
  createdAt: string; // ISO 8601
};

export type WishPayload = { latestId: number; wishes: Wish[] };

export type WishErrorCode = 'INVALID' | 'BLOCKED' | 'RATE_LIMITED' | 'SERVER';

export type WishResult = { ok: true; wish: Wish } | { ok: false; code: WishErrorCode };

export const LIMITS = { nickname: 12, message: 100 } as const;
