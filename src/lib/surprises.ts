/** 선물 상자에 숨긴 장난. 상자 순서대로 하나씩 들어 있다. */
export const SURPRISES = {
  snowman: { seconds: 5.2, message: '눈사람이 튀어나왔어요!' },
  snowball: { seconds: 4.2, message: '눈싸움이다!' },
  ghost: { seconds: 7, message: '크리스마스의 유령이에요' },
  blizzard: { seconds: 7.5, message: '눈보라가 몰아쳐요' },
  fireworks: { seconds: 5.6, message: '문자열 불꽃놀이!' },
  party: { seconds: 9, message: '전구 파티 시작!' },
  missing: { seconds: 5.5, message: '빈 상자네요. 다른 선물도 열어 보세요.' },
} as const;

export type SurpriseKind = keyof typeof SURPRISES;
export const KINDS = Object.keys(SURPRISES) as SurpriseKind[];

export type Surprise = { id: number; kind: SurpriseKind; at: [number, number, number] };
