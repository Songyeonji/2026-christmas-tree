/**
 * 아이폰은 Web Audio를 벨소리로 취급해서, 무음 모드이거나 앱 안의 브라우저이면 막는 일이 많다.
 * 소리 없는 <audio>를 함께 재생하면 음악으로 취급되어 Web Audio도 같이 들린다.
 */
function silentWav() {
  const rate = 44100;
  const samples = rate; // 1초
  const buffer = new ArrayBuffer(44 + samples * 2);
  const view = new DataView(buffer);
  const text = (at: number, value: string) => [...value].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
  text(0, 'RIFF');
  view.setUint32(4, 36 + samples * 2, true);
  text(8, 'WAVEfmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // 모노
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  text(36, 'data');
  view.setUint32(40, samples * 2, true);
  return URL.createObjectURL(new Blob([buffer], { type: 'audio/wav' }));
}

const isIOS = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1);

let silence: HTMLAudioElement | undefined;

/** 터치 핸들러 안에서 불러야 한다. */
export function openMediaChannel() {
  const { audioSession } = navigator as Navigator & { audioSession?: { type: string } };
  if (audioSession) audioSession.type = 'playback'; // 최신 Safari
  if (!isIOS()) return;
  if (!silence) {
    silence = document.createElement('audio');
    silence.src = silentWav();
    silence.loop = true;
    silence.setAttribute('playsinline', '');
    silence.setAttribute('x-webkit-airplay', 'deny');
  }
  if (silence.paused) silence.play().catch(() => {}); // 막히면 캐롤만 시도한다
}

export function closeMediaChannel() {
  silence?.pause();
}
