import * as Tone from 'tone';
import { pulse } from '@/lib/pulse';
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

/** 브라우저 정책 때문에 반드시 클릭이나 키 입력 핸들러에서 부른다. */
export async function startCarol() {
  if (bell) return;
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

  await Tone.start();
  await reverb.ready;
  Tone.getTransport().start('+0.1');

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) Tone.getTransport().pause();
    else Tone.getTransport().start();
  });
}

export function setMuted(muted: boolean) {
  Tone.getDestination().mute = muted;
}

/** 새 소원이 달릴 때 나는 종소리. */
export function playChime() {
  const now = Tone.now();
  bell?.triggerAttackRelease('G5', 0.4, now);
  bell?.triggerAttackRelease('C6', 0.9, now + 0.13);
}
