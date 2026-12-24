import { useState } from 'react';
import { KINDS, SURPRISES } from '@/lib/surprises';
import { useStore } from '@/store';

/** 선물 상자에서 나온 장난의 안내 문구와, 화면에 덮이는 눈. */
export function SurpriseOverlay() {
  const surprise = useStore((s) => s.surprise);
  const impact = useStore((s) => s.impact);
  const found = useStore((s) => s.found);
  const set = useStore((s) => s.set);

  return (
    <>
      {impact && (
        <div
          key={impact.id}
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-20 overflow-hidden"
          onAnimationEnd={(e) => e.target === e.currentTarget.lastElementChild && set({ impact: null })}
        >
          {impact.kind === 'splat' ? <Splat /> : <div className="frost absolute inset-0" />}
        </div>
      )}
      <div aria-live="polite" className="pointer-events-none absolute inset-x-4 top-24 z-30 flex justify-center md:bottom-8 md:top-auto">
        {surprise && (
          <p key={surprise.id} className="glass rise rounded-full px-5 py-2.5 text-center text-sm">
            {SURPRISES[surprise.kind].message}
            <span className="ml-3 font-mono text-dim">{found.length}/{KINDS.length}</span>
          </p>
        )}
      </div>
    </>
  );
}

/** 화면에 부딪힌 눈. 모양은 매번 다르다. */
function Splat() {
  const [blobs] = useState(() =>
    Array.from({ length: 13 }, (_, i) => {
      const main = i < 3;
      const size = main ? 46 + Math.random() * 26 : 6 + Math.random() * 16;
      const points = Array.from({ length: 22 }, (_, k) => {
        const a = (k / 22) * Math.PI * 2;
        const r = 38 + Math.random() * 12;
        return [50 + Math.cos(a) * r, 50 + Math.sin(a) * r];
      });
      // 점 사이 중간을 지나는 곡선으로 이어 둥근 얼룩을 만든다
      const middle = (k: number) => {
        const [a, b] = [points[k % 22], points[(k + 1) % 22]];
        return `${(a[0] + b[0]) / 2} ${(a[1] + b[1]) / 2}`;
      };
      const path = `M${middle(21)}${points.map(([x, y], k) => `Q${x} ${y} ${middle(k)}`).join('')}Z`;
      const spread = main ? 26 : 48;
      return { path, size, left: 50 + (Math.random() - 0.5) * 2 * spread, top: 46 + (Math.random() - 0.5) * 2 * spread, delay: Math.random() * 0.25 };
    }),
  );

  return blobs.map((b, i) => (
    <svg
      key={i}
      viewBox="0 0 100 100"
      className="splat absolute"
      style={{ width: `${b.size}vmax`, left: `${b.left}%`, top: `${b.top}%`, marginLeft: `${-b.size / 2}vmax`, marginTop: `${-b.size / 2}vmax`, animationDelay: i === blobs.length - 1 ? '0.3s' : `${b.delay}s` }}
    >
      <defs>
        <radialGradient id={`snow-${i}`}>
          <stop offset="0.35" stopColor="#ffffff" />
          <stop offset="1" stopColor="#c9d8f2" />
        </radialGradient>
      </defs>
      <path d={b.path} fill={`url(#snow-${i})`} />
    </svg>
  ));
}
