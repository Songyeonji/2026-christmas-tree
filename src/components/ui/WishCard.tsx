import { ORNAMENTS } from '@/lib/palette';
import type { Wish } from '@/lib/types';
import { commitHash } from '@/lib/wishes';

const dateFormat = new Intl.DateTimeFormat('ko-KR', { dateStyle: 'long', timeStyle: 'short' });

export function WishCard({ wish, onClose }: { wish: Wish; onClose: () => void }) {
  return (
    <article aria-live="polite" className="glass rise pointer-events-auto w-full rounded-2xl md:ml-auto md:w-[24rem]">
      <div className="flex items-center justify-between border-b border-white/10 pl-5 font-mono text-sm">
        <span className="flex items-center gap-2 text-gold">
          <span className="size-3 rounded-full" style={{ background: (ORNAMENTS[wish.color] ?? ORNAMENTS[0]).hex }} />
          commit {commitHash(wish.id)}
        </span>
        <button type="button" onClick={onClose} aria-label="소원 닫기" className="grid size-11 place-items-center text-dim hover:text-ink">
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="1.6" /></svg>
        </button>
      </div>
      <div className="p-5">
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 font-mono text-xs text-dim">
          <dt>Author:</dt>
          <dd className="text-ink">{wish.nickname}</dd>
          <dt>Date:</dt>
          <dd>{dateFormat.format(new Date(wish.createdAt))}</dd>
        </dl>
        <p className="mt-4 text-[17px] leading-relaxed">{wish.message}</p>
      </div>
    </article>
  );
}
