import * as Tone from 'tone';
import { pulse } from '@/lib/pulse';
import { closeMediaChannel, openMediaChannel } from './ios-media-channel';
import { CHORDS, PLAYLIST } from './scores';

type Event = { time: number; note: string; dur: number; voice: 'bell' | 'pad' | 'sleigh' };

/** 재생 목록을 초 단위 이벤트로 펼친다. */
export function compile(playlist = PLAYLIST) {
  const events: Event[] = [];
  let start = 0;
  for (const score of playlist) {
    const beat = 60 / score.bpm;
    let t = 0;
    for (const [note, beats] of score.melody) {
      if (note) events.push({ time: start + t * beat, note, dur: beats * beat, voice: 'bell' });
      t += beats;
    }
    score.chords.forEach((name, bar) => {
      const chord = CHORDS[name];
      for (let b = 0; b < score.beatsPerBar; b++) {
        const time = start + (bar * score.beatsPerBar + b) * beat;
        events.push({ time, note: chord[b === 0 ? 0 : 1 + ((b - 1) % 2)], dur: beat, voice: 'pad' });
        if (score.sleigh) events.push({ time, note: '', dur: 0.05, voice: 'sleigh' });
      }
    });
    start += t * beat + 1.5; // 곡 사이 여백
  }
  return { events, length: start };
}

let bell: Tone.PolySynth<Tone.FMSynth> | null = null;

/** 전화나 화면 잠금 뒤에 멈춘 오디오를 다시 켠다. 휴대폰에서는 터치 안에서 불러야 한다. */
function wake() {
  if (!bell || document.hidden || Tone.getDestination().mute) return;
  openMediaChannel();
  if (Tone.getContext().state !== 'running') void Tone.start();
}

/** 브라우저 정책 때문에 반드시 클릭이나 키 입력 핸들러에서 부른다. */
export async function startCarol() {
  if (bell) return;
  openMediaChannel();
  const unlocked = Tone.start(); // 터치가 유효한 동안 가장 먼저 부른다
  Tone.getDestination().volume.value = 7; // 휴대폰 스피커에서도 들리는 크기
  const reverb = new Tone.Reverb({ decay: 4, wet: 0.35 }).toDestination();
  bell = new Tone.PolySynth(Tone.FMSynth, {
    harmonicity: 3,
    modulationIndex: 7,
    envelope: { attack: 0.002, decay: 0.9, sustain: 0, release: 1.2 },
    modulationEnvelope: { attack: 0.002, decay: 0.25, sustain: 0, release: 0.4 },
  }).connect(reverb);
  bell.volume.value = -13;
  const pad = new Tone.PolySynth(Tone.Synth, {
    oscillator: { type: 'triangle' },
    envelope: { attack: 0.01, decay: 0.5, sustain: 0.1, release: 0.8 },
  }).connect(reverb);
  pad.volume.value = -22;
  const highpass = new Tone.Filter(7000, 'highpass').connect(reverb);
  const sleigh = new Tone.NoiseSynth({ envelope: { attack: 0.002, decay: 0.07, sustain: 0 } }).connect(highpass);
  sleigh.volume.value = -34;

  const melody = bell;
  const { events, length } = compile();
  const part = new Tone.Part<Event>((time, e) => {
    if (e.voice === 'sleigh') sleigh.triggerAttackRelease(e.dur, time);
    else if (e.voice === 'pad') pad.triggerAttackRelease(e.note, e.dur, time);
    else {
      melody.triggerAttackRelease(e.note, e.dur, time);
      // 콜백은 실제 소리보다 먼저 불리므로 화면 갱신은 따로 예약한다
      Tone.getDraw().schedule(() => { pulse.value = 1; }, time);
    }
  }, events);
  part.loop = true;
  part.loopEnd = length;
  part.start(0);

  await unlocked;
  await reverb.ready;
  Tone.getTransport().start('+0.1');

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      Tone.getTransport().pause();
      closeMediaChannel();
    } else {
      wake();
      Tone.getTransport().start();
    }
  });
  window.addEventListener('pointerup', wake);
  window.addEventListener('touchend', wake);
}

export function setMuted(muted: boolean) {
  Tone.getDestination().mute = muted;
  if (muted) closeMediaChannel();
  else wake();
}

/** 새 소원이 달릴 때 나는 종소리. */
export function playChime() {
  const now = Tone.now();
  bell?.triggerAttackRelease('G5', 0.4, now);
  bell?.triggerAttackRelease('C6', 0.9, now + 0.13);
}

export type Sfx = 'pop' | 'whoosh' | 'splat' | 'ghost' | 'boo' | 'wind' | 'party' | 'burst' | 'boing';

/** 선물 상자의 효과음. 캐롤과 함께 음소거된다. */
export function playSfx(kind: Sfx) {
  if (!bell) return; // 아직 소리를 켜지 않았다
  const now = Tone.now();
  const out = new Tone.Volume(-14).toDestination();
  const parts: { dispose: () => void }[] = [out];
  const keep = <T extends { dispose: () => void }>(node: T) => {
    parts.push(node);
    return node;
  };

  const noise = (from: number, to: number, seconds: number, type: BiquadFilterType, q = 1) => {
    const filter = keep(new Tone.Filter({ frequency: from, type, Q: q })).connect(out);
    const synth = keep(new Tone.NoiseSynth({ envelope: { attack: seconds * 0.3, decay: seconds * 0.7, sustain: 0 } })).connect(filter);
    filter.frequency.exponentialRampTo(to, seconds, now);
    synth.triggerAttackRelease(seconds, now);
  };
  const slide = (from: number, to: number, seconds: number, type: 'sine' | 'triangle' | 'sawtooth') => {
    const synth = keep(new Tone.Synth({ oscillator: { type }, envelope: { attack: 0.03, decay: 0.1, sustain: 0.7, release: 0.3 } })).connect(out);
    synth.triggerAttackRelease(from, seconds, now);
    synth.frequency.exponentialRampTo(to, seconds, now);
  };
  const notes = (list: string[], step: number) => list.forEach((n, i) => bell?.triggerAttackRelease(n, 0.4, now + i * step));

  if (kind === 'pop') slide(220, 720, 0.09, 'triangle');
  if (kind === 'whoosh') noise(400, 2600, 0.5, 'bandpass', 2);
  if (kind === 'splat') noise(1400, 180, 0.28, 'lowpass');
  if (kind === 'ghost') slide(330, 620, 1.6, 'sine');
  if (kind === 'boo') slide(420, 120, 0.8, 'sawtooth');
  if (kind === 'wind') noise(300, 1100, 5, 'bandpass', 3);
  if (kind === 'party') notes(['C5', 'E5', 'G5', 'C6', 'G5', 'C6', 'E6'], 0.11);
  if (kind === 'burst') { noise(3200, 300, 0.7, 'lowpass'); notes(['G5', 'B5', 'D6'], 0.06); }
  if (kind === 'boing') slide(140, 460, 0.32, 'triangle');

  setTimeout(() => parts.forEach((p) => p.dispose()), 7000);
}
