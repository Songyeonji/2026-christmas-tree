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

  const button = 'h-12 px-2.5 hover:bg-line/60 sm:px-4';

  return (
    <footer className="absolute inset-x-0 bottom-0 flex items-center justify-between border-t border-line bg-panel pb-[env(safe-area-inset-bottom)] text-xs sm:text-sm">
      <p className="truncate pl-4">
        <span className="text-leaf">main</span>
        {count !== null && <span className="ml-3 text-dim">소원 {count}개</span>}
      </p>
      <div className="flex shrink-0">
        <button type="button" className={button} onClick={onLog}>git log</button>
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
