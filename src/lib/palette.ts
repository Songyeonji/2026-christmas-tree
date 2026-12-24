export const BACKGROUND = '#070B18';
/** 밤하늘: 위, 가운데, 지평선 */
export const SKY = { top: '#050917', middle: '#14234A', horizon: '#33476F' } as const;
export const GOLD = '#FFC978';

/** 소원 구슬 색. 순서가 DB의 color 값이므로 바꾸지 않는다. */
export const ORNAMENTS = [
  { name: '빨강', hex: '#E5484D' },
  { name: '금색', hex: '#FFC978' },
  { name: '하늘', hex: '#8AB4F8' },
  { name: '흰색', hex: '#F2F2EE' },
] as const;
