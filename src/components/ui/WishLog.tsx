import { useEffect, useRef } from 'react';
import useSWRInfinite from 'swr/infinite';
import { fetchJson } from '@/hooks/use-wishes';
import type { Wish } from '@/lib/types';
import { commitHash } from '@/lib/wishes';
import { useStore } from '@/store';

const PAGE = 30;
type Page = { wishes: Wish[] };

const pageKey = (index: number, previous: Page | null) => {
  if (index === 0) return '/api/wishes/log';
  const last = previous?.wishes.at(-1);
  return last && previous?.wishes.length === PAGE ? `/api/wishes/log?before=${last.id}` : null;
};

export function WishLog({ onClose, onSelect }: { onClose: () => void; onSelect: (wish: Wish) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { data, error, size, setSize, isValidating, mutate } = useSWRInfinite(pageKey, fetchJson<Page>, {
    refreshInterval: 10_000, // 열어 둔 동안에도 새 소원을 받는다. 첫 쪽만 다시 불러온다.
  });
  const mine = useStore((s) => s.mine);
  const listed = data?.flatMap((p) => p.wishes) ?? [];
  // 방금 쓴 소원은 목록에 들어오기 전에도 맨 위에 보여준다
  const latestId = listed[0]?.id ?? 0;
  const wishes = data ? [...mine.filter((w) => w.id > latestId), ...listed] : [];
  const more = data?.at(-1)?.wishes.length === PAGE;

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      onClick={(e) => e.target === dialog.current && dialog.current.close()}
      aria-labelledby="log-title"
      className="m-auto h-[min(80dvh,44rem)] w-[min(40rem,calc(100vw-1.5rem))] glass overflow-hidden rounded-2xl text-ink backdrop:bg-night/50"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between border-b border-white/10 pl-5">
          <h2 id="log-title" className="font-mono text-sm"><span className="text-leaf">$</span> git log <span className="sr-only">소원 목록</span></h2>
          <button type="button" onClick={() => dialog.current?.close()} className="min-h-11 px-4 text-sm text-dim hover:text-ink">닫기</button>
        </div>
        <ul className="flex-1 divide-y divide-white/10 overflow-y-auto">
          {wishes.map((wish) => (
            <li key={wish.id}>
              <button type="button" onClick={() => onSelect(wish)} className="block w-full glass-hover px-5 py-3.5 text-left">
                <span className="font-mono text-xs text-dim"><span className="text-gold">{commitHash(wish.id)}</span> {wish.nickname}</span>
                <span className="mt-1 block text-[15px] leading-relaxed">{wish.message}</span>
              </button>
            </li>
          ))}
          {data && wishes.length === 0 && <li className="p-6 text-sm text-dim">아직 소원이 없어요. 첫 커밋을 남겨 주세요.</li>}
          {error && (
            <li className="p-4 text-sm text-berry">
              소원을 불러오지 못했어요.
              <button type="button" onClick={() => mutate()} className="ml-3 min-h-11 underline">다시 시도</button>
            </li>
          )}
          {!data && !error && <li className="p-6 text-sm text-dim">불러오는 중</li>}
          {more && (
            <li>
              <button type="button" disabled={isValidating} onClick={() => setSize(size + 1)} className="min-h-12 w-full text-sm text-dim hover:text-ink">
                {isValidating ? '불러오는 중' : '더 보기'}
              </button>
            </li>
          )}
        </ul>
      </div>
    </dialog>
  );
}
