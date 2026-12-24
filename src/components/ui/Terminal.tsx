import { useEffect, useState } from 'react';
import { useReducedMotion } from '@/hooks/use-media';

const COMMAND = 'npm run christmas';

export function Terminal({ onStart }: { onStart: () => void }) {
  const reduced = useReducedMotion();
  const [typed, setTyped] = useState(0);
  const length = reduced ? COMMAND.length : typed;

  useEffect(() => {
    const timer = setInterval(() => setTyped((n) => Math.min(n + 1, COMMAND.length)), 75);
    return () => clearInterval(timer);
  }, []);

  return (
    <button
      type="button"
      onClick={onStart}
      aria-label="트리 켜기. 캐롤이 함께 재생됩니다."
      className="absolute inset-0 grid w-full place-items-center bg-night/70 p-6 text-left"
    >
      <span className="block">
        <span className="block text-xl font-medium sm:text-3xl">
          <span className="text-leaf">$ </span>
          {COMMAND.slice(0, length)}
          <span className="caret ml-1 inline-block h-[1.05em] w-[0.55em] translate-y-[0.18em] bg-gold" />
        </span>
        <span className={`mt-5 block text-sm text-dim transition-opacity duration-500 ${length === COMMAND.length ? '' : 'opacity-0'}`}>
          Enter를 누르거나 화면을 눌러 주세요. 캐롤이 나와요.
        </span>
      </span>
    </button>
  );
}

export function BuildLog({ count, onSkip }: { count: number | null; onSkip: () => void }) {
  const [shown, setShown] = useState(1);
  const lines = [
    '> christmas@2026.12.25 build',
    '✓ 글자로 나뭇가지 엮기',
    '✓ 전구 줄 감기',
    '✓ 눈구름 부르기',
    count === null ? '… 소원 불러오는 중' : `✓ 소원 ${count}개 달기`,
  ];

  useEffect(() => {
    const timer = setInterval(() => setShown((n) => n + 1), 620);
    return () => clearInterval(timer);
  }, []);

  return (
    <>
      <ol className="pointer-events-none absolute bottom-8 left-4 space-y-1 text-xs text-dim md:left-6 md:text-sm">
        {lines.slice(0, shown).map((line) => <li key={line}>{line}</li>)}
      </ol>
      <button type="button" onClick={onSkip} className="absolute bottom-5 right-3 min-h-11 px-3 text-sm text-dim hover:text-ink md:right-5">
        건너뛰기
      </button>
    </>
  );
}
