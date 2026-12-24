import { useState } from 'react';

const isKakaoTalk = () => /KAKAOTALK/i.test(navigator.userAgent);

/** 카카오톡 안의 브라우저는 소리를 막기도 해서, 기본 브라우저로 나가는 길을 둔다. */
export function KakaoNotice({ className }: { className: string }) {
  const [shown, setShown] = useState(isKakaoTalk);
  if (!shown) return null;

  function openOutside() {
    window.location.href = `kakaotalk://web/openExternal?url=${encodeURIComponent(window.location.href)}`;
  }

  return (
    <div className={`glass rise z-10 flex items-center gap-1 rounded-full p-1 pl-4 text-[13px] ${className}`}>
      <span>소리가 안 나면</span>
      <button type="button" onClick={openOutside} className="ml-2 min-h-10 rounded-full bg-gold px-4 font-semibold text-night">
        브라우저로 열기
      </button>
      <button type="button" onClick={() => setShown(false)} aria-label="안내 닫기" className="grid size-10 place-items-center text-dim">
        <svg width="12" height="12" viewBox="0 0 14 14" aria-hidden="true"><path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="1.6" /></svg>
      </button>
    </div>
  );
}
