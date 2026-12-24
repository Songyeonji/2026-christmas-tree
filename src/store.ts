import { create } from 'zustand';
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
  set: (patch: Partial<Omit<State, 'set'>>) => void;
};

export const useStore = create<State>((set) => ({
  phase: 'terminal',
  selected: null,
  flying: null,
  mine: [],
  hovered: null,
  muted: false,
  set: (patch) => set(patch),
}));
