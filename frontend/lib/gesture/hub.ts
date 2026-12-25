import { create } from 'zustand';
import { useSettings } from '../settings';
import { TOUR, demoHands, type DemoStep } from './demo';
import { Processor } from './processor';
import { EMPTY, type EngineKind, type EngineStatus, type Frame, type RawHand } from './types';
import { tr } from '@/lib/lang';

interface HubState { status: EngineStatus; engine: EngineKind | null; note: string | null; fps: number }
export const useHub = create<HubState>(() => ({ status: 'off', engine: null, note: null, fps: 0 }));

/** Low-rate mirror of the frame for React text. The full-rate frame goes to subscribers. */
export const useCommand = create<{ command: Frame['command']; raw: Frame['raw']; hands: number }>(() => ({ command: 'NONE', raw: 'NONE', hands: 0 }));

type Listener = (f: Frame) => void;

/** The Python engine sends short codes, so the words here can follow the page language. */
const ENGINE_ERROR: Record<string, string> = {
  stopped: tr('The Python engine stopped. The reason is printed in its window.', 'محرك Python وقف. السبب مكتوب في الشاشة بتاعته.'),
  no_camera: tr('The Python engine could not open the camera. Close other programs that use it.', 'محرك Python مش عارف يفتح الكاميرا. اقفل أي برنامج تاني بيستخدمها.'),
  no_picture: tr('The camera stopped sending pictures. Check its cable.', 'الكاميرا بطلت تبعت صورة. راجع السلك بتاعها.'),
};

class GestureHub {
  frame: Frame = EMPTY;
  video: HTMLVideoElement | null = null;
  private listeners = new Set<Listener>();
  private proc = new Processor();
  private stopFn: (() => void) | null = null;
  private run = 0;
  private script: DemoStep[] = TOUR;
  private t0 = 0;
  private ticks: number[] = [];

  subscribe(fn: Listener) { this.listeners.add(fn); return () => { this.listeners.delete(fn); }; }
  /** Pages can hand the demo engine a shorter script. Null restores the full tour. */
  setScript(steps: DemoStep[] | null) { this.script = steps ?? TOUR; this.t0 = performance.now(); }

  async start(kind: EngineKind = useSettings.getState().engine) {
    this.stop();
    const run = ++this.run;
    useHub.setState({ status: 'starting', engine: kind, note: null });
    try {
      const stop = kind === 'demo' ? this.demo() : kind === 'python' ? await this.python(run) : await this.browser(run);
      if (run !== this.run) { stop(); return; }
      this.stopFn = stop;
      useHub.setState({ status: 'running' });
    } catch (e) {
      if (run !== this.run) return;
      if (kind === 'python') {
        await this.start('browser');
        if (useHub.getState().status === 'running') useHub.setState({ note: tr('The Python engine did not answer, so the browser engine took over.', 'محرك Python ما ردش، فالمتصفح كمّل مكانه.') });
        return;
      }
      useHub.setState({ status: 'error', note: explain(e) });
    }
  }
  stop() {
    this.run++;
    this.stopFn?.(); this.stopFn = null; this.video = null;
    this.proc.reset(); this.ticks = [];
    this.emit(EMPTY);
    useHub.setState({ status: 'off', engine: null, note: null, fps: 0 });
  }

  private feed(hands: RawHand[]) {
    const { frames, smoothing, pinch } = useSettings.getState();
    this.proc.tuning = { frames, smoothing, pinch };
    const t = performance.now();
    this.ticks.push(t);
    if (this.ticks.length > 30) this.ticks.shift();
    if (this.ticks.length % 15 === 0 && this.ticks.length > 1) {
      const fps = Math.round(((this.ticks.length - 1) * 1000) / Math.max(1, t - this.ticks[0]));
      if (fps !== useHub.getState().fps) useHub.setState({ fps });
    }
    this.emit(this.proc.push(hands, t));
  }
  private emit(f: Frame) {
    this.frame = f;
    const c = useCommand.getState();
    if (c.command !== f.command || c.raw !== f.raw || c.hands !== f.hands.length) useCommand.setState({ command: f.command, raw: f.raw, hands: f.hands.length });
    this.listeners.forEach((l) => l(f));
  }

  private demo() {
    this.t0 = performance.now();
    let last = 0;
    let id = 0;
    const loop = (t: number) => {
      id = requestAnimationFrame(loop);
      if (t - last < 30) return;
      last = t;
      this.feed(demoHands(this.script, Math.max(0, performance.now() - this.t0)));
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }

  private python(run: number): Promise<() => void> {
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(useSettings.getState().wsUrl);
      const timer = setTimeout(() => { ws.close(); reject(new Error('timeout')); }, 2000);
      ws.onmessage = (e) => {
        try {
          const d = JSON.parse(e.data);
          if (d.error) { useHub.setState({ note: ENGINE_ERROR[d.error] ?? ENGINE_ERROR.stopped }); return; }
          this.feed(d.hands ?? []);
        } catch { /* a cut-off message is skipped; the next one arrives in 30 ms */ }
      };
      ws.onopen = () => { clearTimeout(timer); resolve(() => { ws.onclose = null; ws.close(); }); };
      ws.onerror = () => { clearTimeout(timer); reject(new Error('refused')); };
      ws.onclose = () => { if (run === this.run && useHub.getState().status === 'running') { this.stop(); useHub.setState({ status: 'error', note: tr('The Python engine closed the connection. Start it again, then press Start.', 'محرك Python قفل الاتصال. شغّله تاني وبعدين دوس ابدأ.') }); } };
    });
  }

  private async browser(run: number): Promise<() => void> {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('insecure');
    const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: 'user' }, audio: false });
    const off = () => stream.getTracks().forEach((t) => t.stop());
    try {
      if (run !== this.run) return off;
      const video = document.createElement('video');
      video.muted = true; video.playsInline = true; video.srcObject = stream;
      await video.play();
      const { FilesetResolver, HandLandmarker } = await import('@mediapipe/tasks-vision');
      const files = await FilesetResolver.forVisionTasks('/mediapipe/wasm');
      const make = (delegate: 'GPU' | 'CPU') => HandLandmarker.createFromOptions(files, {
        baseOptions: { modelAssetPath: '/mediapipe/hand_landmarker.task', delegate }, runningMode: 'VIDEO', numHands: 2,
        minHandDetectionConfidence: 0.6, minHandPresenceConfidence: 0.6, minTrackingConfidence: 0.6,
      });
      const marker = await make('GPU').catch(() => make('CPU'));
      this.video = video;
      let id = 0, lastTime = -1;
      const loop = () => {
        id = requestAnimationFrame(loop);
        if (video.readyState < 2 || video.currentTime === lastTime) return;
        lastTime = video.currentTime;
        const r = marker.detectForVideo(video, performance.now());
        // Mirror x so that moving your right hand right moves things right.
        this.feed(r.landmarks.map((lm, i) => ({ label: r.handedness[i]?.[0]?.categoryName ?? 'Hand', landmarks: lm.map((p) => ({ x: 1 - p.x, y: p.y, z: p.z })) })));
      };
      loop();
      return () => { cancelAnimationFrame(id); off(); marker.close(); video.srcObject = null; };
    } catch (e) { off(); throw e; }
  }
}

function explain(e: unknown): string {
  const n = e instanceof Error ? e.name + e.message : '';
  if (/NotAllowed|Permission/i.test(n)) return tr('The camera is blocked for this site. Allow it from the address bar, then press Start. The demo hand works without a camera.', 'الكاميرا مقفولة على الموقع ده. اسمح بيها من شريط العنوان ودوس ابدأ. الإيد التجريبية شغالة من غير كاميرا.');
  if (/NotFound|DevicesNotFound/i.test(n)) return tr('No camera was found. Plug one in, or use the demo hand.', 'مفيش كاميرا. وصّل واحدة، أو جرّب الإيد التجريبية.');
  if (/NotReadable|TrackStart/i.test(n)) return tr('Another program is using the camera. Close it, then press Start.', 'في برنامج تاني واخد الكاميرا. اقفله ودوس ابدأ.');
  if (/insecure/.test(n)) return tr('Browsers only open the camera on https or localhost.', 'المتصفح بيفتح الكاميرا على https أو localhost بس.');
  return tr('Hand tracking could not start. Reload the page, or use the demo hand.', 'تتبع الإيد ما اشتغلش. افتح الصفحة تاني، أو جرّب الإيد التجريبية.');
}
export const hub = new GestureHub();
