import { type FormEvent, useState, useTransition } from 'react';
import { createWish } from '@/app/actions';
import { ORNAMENTS } from '@/lib/palette';
import { LIMITS, type WishErrorCode } from '@/lib/types';
import { useStore } from '@/store';

const ERRORS: Record<WishErrorCode, string> = {
  INVALID: `닉네임은 ${LIMITS.nickname}자, 소원은 ${LIMITS.message}자까지 쓸 수 있어요.`,
  BLOCKED: '거친 표현, 링크, 전화번호는 트리에 달 수 없어요.',
  RATE_LIMITED: '방금 이 네트워크에서 소원이 달렸어요. 15초 뒤에 다시 눌러 주세요.',
  SERVER: '소원을 저장하지 못했어요. 쓴 내용은 그대로 있으니 다시 눌러 주세요.',
};

const NICKNAME_KEY = 'wish-tree:nickname';

function savedNickname() {
  try {
    return localStorage.getItem(NICKNAME_KEY)?.slice(0, LIMITS.nickname) ?? '';
  } catch {
    return '';
  }
}

type Props = { open: boolean; onToggle: (open: boolean) => void; webgl: boolean };

export function WishForm({ open, onToggle, webgl }: Props) {
  const set = useStore((s) => s.set);
  const flying = useStore((s) => s.flying);
  const [nickname, setNickname] = useState(savedNickname);
  const [message, setMessage] = useState('');
  const [color, setColor] = useState(0);
  const [error, setError] = useState<WishErrorCode | null>(null);
  const [pending, startTransition] = useTransition();
  const ready = nickname.trim() !== '' && message.trim() !== '';

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!ready || pending) return;
    setError(null);
    startTransition(async () => {
      const result = await createWish({ nickname, message, color }).catch(() => ({ ok: false, code: 'SERVER' }) as const);
      if (!result.ok) {
        setError(result.code);
        return;
      }
      try {
        localStorage.setItem(NICKNAME_KEY, nickname.trim());
      } catch {
        // 저장이 막힌 브라우저에서는 닉네임을 기억하지 않는다
      }
      const { wish } = result;
      set({
        mine: [wish, ...useStore.getState().mine],
        ...(webgl ? { flying: wish, selected: null } : { selected: wish }),
      });
      setMessage('');
      if (!window.matchMedia('(min-width: 768px)').matches) onToggle(false);
    });
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => onToggle(true)}
        disabled={flying !== null}
        className="rise pointer-events-auto min-h-12 self-center rounded-md bg-gold px-6 font-semibold text-night hover:bg-[#ffd798] disabled:opacity-60 md:self-end"
      >
        소원 적기
      </button>
    );
  }

  const field = 'w-full rounded border border-line bg-night/80 px-3 py-2 text-base text-ink placeholder:text-[#7f8ba5]';

  return (
    <form onSubmit={submit} className="rise pointer-events-auto w-full rounded-md border border-line bg-panel/95 md:w-[23rem]">
      <div className="flex items-center justify-between border-b border-line pl-4 text-sm">
        <span><span className="text-leaf">$</span> git commit</span>
        <button type="button" onClick={() => onToggle(false)} aria-label="입력창 접기" className="grid size-11 place-items-center text-dim hover:text-ink">
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M2 5l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>
        </button>
      </div>
      <div className="space-y-3 p-4">
        <label className="block">
          <span className="mb-1 block text-xs text-dim">--author 닉네임</span>
          <input className={field} value={nickname} maxLength={LIMITS.nickname} onChange={(e) => setNickname(e.target.value)} placeholder="산타의 인턴" autoComplete="nickname" />
        </label>
        <label className="block">
          <span className="mb-1 flex justify-between text-xs text-dim">
            <span>-m 소원</span>
            <span aria-hidden="true">{message.length}/{LIMITS.message}</span>
          </span>
          <textarea className={`${field} resize-none`} rows={3} value={message} maxLength={LIMITS.message} onChange={(e) => setMessage(e.target.value)} placeholder="내년엔 야근 없게 해주세요" />
        </label>
        <div className="flex items-center justify-between gap-3">
          <fieldset className="flex">
            <legend className="sr-only">구슬 색</legend>
            {ORNAMENTS.map((o, i) => (
              <label key={o.name} className="grid size-10 cursor-pointer place-items-center rounded has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-gold">
                <input type="radio" name="color" className="peer sr-only" checked={color === i} onChange={() => setColor(i)} aria-label={o.name} />
                <span className="size-5 rounded-full ring-offset-[3px] ring-offset-panel peer-checked:ring-2 peer-checked:ring-ink" style={{ background: o.hex }} />
              </label>
            ))}
          </fieldset>
          <button type="submit" disabled={!ready || pending || flying !== null} className="min-h-11 rounded bg-gold px-4 font-semibold text-night hover:bg-[#ffd798] disabled:bg-line disabled:text-dim">
            {pending ? '다는 중' : '트리에 달기'}
          </button>
        </div>
        <p role="status" className={`text-xs ${error ? 'text-berry' : 'text-dim'}`}>
          {error ? ERRORS[error] : '모두에게 공개돼요. 연락처나 실명은 적지 마세요.'}
        </p>
      </div>
    </form>
  );
}
