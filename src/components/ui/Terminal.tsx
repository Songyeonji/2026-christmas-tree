import { useEffect, useState } from 'react';
import { useReducedMotion } from '@/hooks/use-media';

const COMMAND = 'npm run christmas';

export function Terminal({ onStart }: { onStart: () => void }) {
  const reduced = useReducedMotion();
  const [typed, setTyped] = useState(0);
  const length = reduced ? COMMAND.length : typed;
  const ready = length === COMMAND.length;

  useEffect(() => {
    const timer = setInterval(() => setTyped((n) => Math.min(n + 1, COMMAND.length)), 75);
    return () => clearInterval(timer);
  }, []);

  return (
    <button
      type="button"
      onClick={onStart}
      aria-label="트리 켜기. 캐롤이 함께 재생됩니다."
      className="absolute inset-0 grid w-full place-items-center p-5 text-left focus-visible:outline-none"
    >
      <span className="glass block w-full max-w-[34rem] rounded-2xl">
        <span className="block border-b border-white/10 px-5 py-3 font-mono text-xs text-dim">~/christmas (main)</span>
        <span className="block px-5 py-7 sm:px-7 sm:py-9">
          <span className="block font-mono text-lg font-medium sm:text-2xl">
            <span className="text-leaf">$ </span>
            {COMMAND.slice(0, length)}
            <span className="caret ml-1 inline-block h-[1.05em] w-[0.55em] translate-y-[0.18em] bg-gold" />
          </span>
          <span className={`mt-5 block text-sm text-dim transition-opacity duration-500 ${ready ? '' : 'opacity-0'}`}>
            Enter를 누르거나 화면을 누르면 캐롤과 함께 켜져요.
          </span>
        </span>
      </span>
    </button>
  );
}

export function BuildLog({ count, onSkip }: { count: number | null; onSkip: () => void }) {
  const [shown, setShown] = useState(1);
  const lines = [
    '> christmas@2026.12.25 build',
    '✓ 문자열로 나뭇가지 엮기',
    '✓ 전구 줄 감기',
    '✓ 선물 놓기',
    count === null ? '… 소원 불러오는 중' : `✓ 소원 ${count}개 달기`,
  ];

  useEffect(() => {
    const timer = setInterval(() => setShown((n) => n + 1), 620);
    return () => clearInterval(timer);
  }, []);

  return (
    <>
      <ol className="pointer-events-none absolute bottom-6 left-4 space-y-1.5 font-mono text-xs text-dim [text-shadow:0_0_8px_#070b18] md:left-6 md:text-sm">
        {lines.slice(0, shown).map((line) => <li key={line}>{line}</li>)}
      </ol>
      <button type="button" onClick={onSkip} className="glass glass-hover absolute bottom-5 right-4 min-h-11 rounded-full px-5 text-sm md:right-6">
        건너뛰기
      </button>
    </>
  );
}
