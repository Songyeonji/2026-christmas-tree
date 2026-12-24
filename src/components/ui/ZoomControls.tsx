import { zoomBy } from '@/components/scene/motion';

/** 휠이나 두 손가락 동작을 모르거나 쓰기 어려운 사람을 위한 버튼. */
export function ZoomControls() {
  const button = 'glass-hover grid size-11 place-items-center rounded-full';
  return (
    <div className="glass rise absolute right-3 top-1/2 flex -translate-y-1/2 flex-col rounded-full p-0.5 md:right-6">
      <button type="button" className={button} onClick={() => zoomBy(1.35)} aria-label="확대">
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
      </button>
      <button type="button" className={button} onClick={() => zoomBy(1 / 1.35)} aria-label="축소">
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
      </button>
    </div>
  );
}
