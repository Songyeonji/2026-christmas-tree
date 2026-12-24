'use client';

import { useCallback, useEffect, useState } from 'react';
import { setMuted, startCarol } from '@/audio/engine';
import { useMedia } from '@/hooks/use-media';
import { useWishes } from '@/hooks/use-wishes';
import { useStore } from '@/store';
import Scene from './scene/Scene';
import { KakaoNotice } from './ui/KakaoNotice';
import { StatusBar } from './ui/StatusBar';
import { BuildLog, Terminal } from './ui/Terminal';
import { SurpriseOverlay } from './ui/SurpriseOverlay';
import { WishCard } from './ui/WishCard';
import { WishForm } from './ui/WishForm';
import { WishLog } from './ui/WishLog';
import { ZoomControls } from './ui/ZoomControls';

function supportsWebGL() {
  try {
    return document.createElement('canvas').getContext('webgl2') !== null;
  } catch {
    return false;
  }
}

/** 받는 사람 이름. 화면에 글자로만 출력한다. */
function readRecipient() {
  return new URLSearchParams(window.location.search).get('to')?.trim().slice(0, 12) || null;
}

export default function App() {
  const phase = useStore((s) => s.phase);
  const selected = useStore((s) => s.selected);
  const hovered = useStore((s) => s.hovered);
  const set = useStore((s) => s.set);
  const { wishes, loaded, failed } = useWishes();
  const wide = useMedia('(min-width: 768px)');
  const [webgl] = useState(supportsWebGL);
  const [recipient] = useState(readRecipient);
  const [formOpen, setFormOpen] = useState(false);
  const [logOpen, setLogOpen] = useState(false);

  const start = useCallback(() => {
    if (useStore.getState().phase !== 'terminal') return;
    set({ phase: webgl ? 'building' : 'lit' });
    startCarol().catch((error) => console.error('캐롤을 재생하지 못했습니다', error));
  }, [set, webgl]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter') start();
      if (e.key === 'Escape') set({ selected: null });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [set, start]);

  function toggleMute() {
    const muted = !useStore.getState().muted;
    set({ muted });
    setMuted(muted);
  }

  const lit = phase === 'lit';

  return (
    <div className="relative h-full">
      {webgl ? (
        <div className={`absolute inset-0 ${hovered ? 'cursor-pointer' : lit ? 'cursor-grab active:cursor-grabbing' : ''}`}>
          <Scene wishes={wishes} />
        </div>
      ) : (
        <p className="grid h-full place-items-center p-6 text-center text-sm text-dim">
          이 브라우저에서는 3D 트리를 그릴 수 없어요. 소원은 쓰고 볼 수 있습니다.
        </p>
      )}

      {phase === 'terminal' && (
        <>
          <Terminal onStart={start} />
          <KakaoNotice className="absolute bottom-[calc(1.5rem+env(safe-area-inset-bottom))] left-1/2 w-max -translate-x-1/2" />
        </>
      )}
      {phase === 'building' && <BuildLog count={loaded ? wishes.length : null} onSkip={() => set({ phase: 'lit' })} />}

      {lit && (
        <>
          <header className="rise pointer-events-none absolute left-4 [text-shadow:0_0_8px_#070b18,0_0_18px_#070b18] top-[max(1rem,env(safe-area-inset-top))] md:left-6 md:top-6">
            <p className="font-mono text-base font-semibold md:text-xl">
              Merry Christmas{recipient && <span className="text-gold">, {recipient}</span>}
            </p>
            <p className={`mt-1.5 text-[13px] text-dim md:text-sm ${failed ? '' : 'hint'}`}>
              {failed ? '소원을 불러오지 못했어요. 다시 시도하고 있습니다.' : '구슬을 누르면 소원이 열리고, 확대해서 볼 수도 있어요'}
            </p>
          </header>

          <div className="pointer-events-none absolute inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] flex flex-col justify-end gap-3 p-3 md:bottom-0 md:flex-row md:items-end md:justify-between md:p-6">
            {(wide || !selected) && <WishForm open={formOpen} onToggle={setFormOpen} webgl={webgl} />}
            {selected && <WishCard key={selected.id} wish={selected} onClose={() => set({ selected: null })} />}
          </div>

          <KakaoNotice className="absolute left-3 top-[5.25rem] w-max" />
          {webgl && <ZoomControls />}
          <SurpriseOverlay />
          <StatusBar count={loaded ? wishes.length : null} onLog={() => setLogOpen(true)} onMute={toggleMute} />
          {logOpen && (
            <WishLog
              onClose={() => setLogOpen(false)}
              onSelect={(wish) => {
                set({ selected: wish });
                setLogOpen(false);
              }}
            />
          )}
        </>
      )}

      {hovered && hovered.nickname !== selected?.nickname && (
        <span
          className="pointer-events-none glass fixed z-10 rounded-lg px-2.5 py-1 text-xs"
          style={{ left: Math.min(hovered.x + 14, window.innerWidth - 150), top: hovered.y + 14 }}
        >
          {hovered.nickname}
        </span>
      )}
    </div>
  );
}
