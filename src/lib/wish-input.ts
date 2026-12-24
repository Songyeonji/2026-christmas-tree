import { z } from 'zod';
import { LIMITS } from './types';

/** 제어 문자와 글자 방향을 뒤집는 문자를 지운다. */
const clean = (s: string) =>
  s.normalize('NFC').replace(/[\p{Cc}\p{Bidi_Control}]/gu, ' ').trim();

const text = (max: number) => z.string().max(1000).transform(clean).pipe(z.string().min(1).max(max));

export const WishInput = z.object({
  nickname: text(LIMITS.nickname),
  message: text(LIMITS.message),
  color: z.number().int().min(0).max(3),
});
