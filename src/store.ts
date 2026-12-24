import { create } from 'zustand';
import type { Surprise, SurpriseKind } from '@/lib/surprises';
import type { Wish } from '@/lib/types';

type State = {
  phase: 'terminal' | 'building' | 'lit';
  selected: Wish | null;
  /** 방금 써서 트리로 날아가는 중인 소원 */
  flying: Wish | null;
  /** 이번 방문에 쓴 소원. 폴링 결과에 들어오기 전까지 이쪽을 보여준다. */
  mine: Wish[];
  hovered: { nickname: string; x: number; y: number } | null;
  muted: boolean;
  /** 열린 선물 상자와 거기서 나온 장난. 한 번에 하나만 열린다. */
  surprise: Surprise | null;
  /** 화면 위에 덮는 눈 얼룩이나 서리 */
  impact: { id: number; kind: 'splat' | 'frost' } | null;
  /** 지금까지 찾은 장난 */
  found: SurpriseKind[];
  set: (patch: Partial<Omit<State, 'set'>>) => void;
};

export const useStore = create<State>((set) => ({
  phase: 'terminal',
  selected: null,
  flying: null,
  mine: [],
  hovered: null,
  muted: false,
  surprise: null,
  impact: null,
  found: [],
  set: (patch) => set(patch),
}));
