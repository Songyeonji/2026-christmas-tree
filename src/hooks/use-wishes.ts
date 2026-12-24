import { useMemo } from 'react';
import useSWR from 'swr';
import type { WishPayload } from '@/lib/types';
import { mergeWishes } from '@/lib/wishes';
import { useStore } from '@/store';

export async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} ${res.status}`);
  return res.json();
}

export function useWishes() {
  const mine = useStore((s) => s.mine);
  const { data, error } = useSWR('/api/wishes', fetchJson<WishPayload>, { refreshInterval: 10_000 });
  const wishes = useMemo(() => mergeWishes(data, mine), [data, mine]);
  return { wishes, loaded: data !== undefined, failed: error !== undefined && data === undefined };
}
