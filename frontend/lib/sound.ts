import { useSettings } from './settings';

/** Every sound is synthesised here, so there are no audio files to load or license. */
export type Sound = 'tick' | 'step' | 'win' | 'miss' | 'lock' | 'build' | 'key';
let ctx: AudioContext | null = null, out: GainNode, noise: AudioBuffer;

/** Browsers only allow audio after a press, so this is called from the first one. */
export function wakeSound() {
  if (!ctx) {
    if (typeof AudioContext === 'undefined') return;
    ctx = new AudioContext(); out = ctx.createGain(); out.gain.value = 0.5; out.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') void ctx.resume();
}
function tone(f: number, at: number, len: number, vol: number, type: OscillatorType = 'sine', to = f) {
  const o = ctx!.createOscillator(), g = ctx!.createGain(), t = ctx!.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.02);
}
function air(from: number, to: number, len: number, vol: number) {
  const s = ctx!.createBufferSource(), f = ctx!.createBiquadFilter(), g = ctx!.createGain(), t = ctx!.currentTime;
  s.buffer = noise; s.loop = true; f.type = 'bandpass'; f.Q.value = 1.4; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + len * 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  s.connect(f).connect(g).connect(out); s.start(t); s.stop(t + len);
}
const PLAY: Record<Sound, (n: number) => void> = {
  tick: () => tone(1500, 0, 0.045, 0.1, 'triangle', 900),
  step: () => { air(260, 2200, 0.5, 0.22); tone(196, 0, 0.4, 0.12, 'sine', 294); },
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.075, 0.5, 0.14, 'triangle')),
  miss: () => tone(200, 0, 0.22, 0.2, 'sine', 120),
  lock: (n) => { tone(440 * 2 ** (n / 12), 0, 0.09, 0.09); tone(660 * 2 ** (n / 12), 0.06, 0.16, 0.09); },
  build: () => { air(180, 1600, 1.9, 0.12); [262, 330, 392, 523, 659].forEach((f, i) => tone(f, i * 0.34, 0.6, 0.1, 'triangle')); },
  key: () => { tone(1568, 0, 1.1, 0.11); tone(2349, 0.02, 0.8, 0.06); tone(98, 0, 0.5, 0.25, 'sine', 65); },
};
export function play(name: Sound, pitch = 0) {
  if (!useSettings.getState().sound || ctx?.state !== 'running') return;
  PLAY[name](pitch);
}
