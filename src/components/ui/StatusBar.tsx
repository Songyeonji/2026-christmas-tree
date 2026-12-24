import { useState } from 'react';
import { useStore } from '@/store';

type Props = { count: number | null; onLog: () => void; onMute: () => void };

export function StatusBar({ count, onLog, onMute }: Props) {
  const muted = useStore((s) => s.muted);
  const [copied, setCopied] = useState<'ok' | 'fail' | null>(null);

  async function share() {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopied('ok');
    } catch {
      setCopied('fail');
    }
    setTimeout(() => setCopied(null), 2000);
  }

  const button = 'glass-hover h-11 rounded-full px-3 whitespace-nowrap sm:px-4';

  return (
    <footer className="glass rise absolute inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] flex items-center justify-between rounded-full p-0.5 text-[13px] md:inset-x-auto md:bottom-auto md:right-6 md:top-6 md:text-sm">
      <p className="truncate pl-4 pr-2 font-mono md:pr-4">
        <span className="text-leaf">main</span>
        {count !== null && <span className="ml-2.5 text-dim">소원 {count}개</span>}
      </p>
      <div className="flex shrink-0">
        <button type="button" className={`${button} font-mono`} onClick={onLog}>git log</button>
        <button type="button" className={button} onClick={share}>
          <span aria-live="polite">{copied === 'ok' ? '복사했어요' : copied === 'fail' ? '복사 실패' : '링크 복사'}</span>
        </button>
        <button type="button" className={button} onClick={onMute} aria-pressed={!muted}>
          캐롤 {muted ? '꺼짐' : '켜짐'}
        </button>
      </div>
    </footer>
  );
}
