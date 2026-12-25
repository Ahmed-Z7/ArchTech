import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ENGINES } from '@/components/ui/HandControl';
import Shell from '@/components/ui/Shell';
import { useHub } from '@/lib/gesture/hub';
import { useSettings, type Settings } from '@/lib/settings';

type Check = { name: string; ok: boolean | null; text: string };
export default function SettingsPage() {
  const s = useSettings(), hubState = useHub(), [checks, setChecks] = useState<Check[]>([]), [ws, setWs] = useState('');
  useEffect(() => {
    let live = true;
    void (async () => {
      const gl = document.createElement('canvas').getContext('webgl2'), info = gl?.getExtension('WEBGL_debug_renderer_info');
      const gpu = gl ? String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)) : '';
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
      const cams = await navigator.mediaDevices?.enumerateDevices().then((d) => d.filter((x) => x.kind === 'videoinput').length).catch(() => 0);
      const model = await fetch('/mediapipe/hand_landmarker.task', { method: 'HEAD' }).then((r) => r.ok).catch(() => false), soft = /swiftshader|software|llvmpipe/i.test(gpu);
      if (!live) return;
      setChecks([
        { name: '3D graphics', ok: !!gl && !soft, text: !gl ? 'WebGL 2 is off. Turn on hardware acceleration in the browser.' : soft ? 'Running without a graphics card, so 3D will be slow. Turn on hardware acceleration.' : gpu },
        { name: 'Camera', ok: !!cams, text: cams ? `${cams} found` : 'None found. The demo hand works without one.' },
        { name: 'Secure page', ok: window.isSecureContext, text: window.isSecureContext ? 'The browser allows camera access here.' : 'Open the site on https or localhost, or the camera will stay off.' },
        { name: 'Hand model', ok: model, text: model ? 'Stored with the site, works offline.' : 'The file is missing from public/mediapipe.' },
      ]);
    })();
    return () => { live = false; };
  }, []);
  const test = () => {
    setWs('Trying');
    try {
      const sock = new WebSocket(s.wsUrl), t = setTimeout(() => { sock.close(); setWs('No answer after 2 seconds. Start backend/gesture_server.py and try again.'); }, 2000);
      sock.onopen = () => { clearTimeout(t); setWs('Connected.'); sock.close(); };
      sock.onerror = () => { clearTimeout(t); setWs('Nothing is listening there. Start backend/gesture_server.py and try again.'); };
    } catch { setWs('That address is not valid. It should start with ws:// or wss://.'); }
  };
  const group = <K extends keyof Settings>(key: K, label: string, opts: [Settings[K], string][], help?: string) => (
    <div className="grid gap-3 border-t py-5 md:grid-cols-[1fr_auto] md:items-center"><div><p className="font-medium">{label}</p>{help && <p className="max-w-[56ch] text-sm text-muted">{help}</p>}</div><div role="group" aria-label={label} className="flex flex-wrap gap-1">{opts.map(([v, t]) => <button key={t} className="btn" aria-pressed={s[key] === v} onClick={() => s.set({ [key]: v } as Partial<Settings>)}>{t}</button>)}</div></div>
  );
  return (
    <Shell title="Settings">
      <div className="page max-w-[980px]">
        <h1 className="text-3xl">Settings</h1>
        <h2 className="mt-8 pb-3 text-xl">Hand tracking</h2>
        {group('engine', 'Source', ENGINES.map((e) => [e.id, e.name] as [Settings['engine'], string]), ENGINES.find((e) => e.id === s.engine)!.note)}
        <div className="grid gap-3 border-t py-5 md:grid-cols-[1fr_auto] md:items-end"><label><span className="font-medium">Python engine address</span><input className="field mt-2" value={s.wsUrl} onChange={(e) => s.set({ wsUrl: e.target.value })} spellCheck={false} /></label><button className="btn" onClick={test}>Test connection</button><p className="min-h-6 text-sm text-muted" role="status">{ws}</p></div>
        <p className="border-t py-5 text-sm">Steadiness, sensitivity and pinch distance are in the <Link href="/gesture-lab" className="underline underline-offset-4">gesture lab</Link>, next to a live view.</p>
        <h2 className="mt-8 pb-3 text-xl">Display</h2>
        {group('theme', 'Theme', [['cyanotype', 'Blueprint (dark)'], ['film', 'Drafting film (light)']])}
        {group('units', 'Units', [['m', 'Metres'], ['ft', 'Feet and inches']])}
        {group('dpr', '3D sharpness', [[1, 'Fast'], [1.5, 'Balanced'], [2, 'Sharp']], 'Choose Fast if the model stutters.')}
        {group('motion', 'Animation', [[true, 'On'], [false, 'Off']])}
        <h2 className="mt-10 text-xl">This computer</h2>
        <table className="data mt-3"><tbody>{checks.map((c) => <tr key={c.name}><td className="w-40 font-medium">{c.name}</td><td className={c.ok ? 'text-ok' : 'text-redline'}>{c.ok ? 'Ready' : 'Needs attention'}</td><td className="break-words text-muted">{c.text}</td></tr>)}<tr><td className="font-medium">Hand control</td><td>{hubState.status === 'running' ? 'On' : 'Off'}</td><td className="text-muted">{hubState.status === 'running' ? `${hubState.fps} frames a second` : 'Start it from the top bar.'}</td></tr></tbody></table>
        <h2 id="credits" className="mt-12 scroll-mt-20 text-xl">Credits</h2>
        <ul className="mt-3 grid gap-2 text-sm">
          <li>ArchTech is a project by Malak Mohamed.</li>
          <li>The gesture ideas build on Hand Gesture AR by Mohamed Mohamed Lotfy and Mennat Allah Mohamed Lotfy.</li>
          <li><a className="underline underline-offset-4" href="https://sketchfab.com/3d-models/house-d3f85975cfad4b24bf14175f4ff3269d" target="_blank" rel="noreferrer">House</a> by <a className="underline underline-offset-4" href="https://sketchfab.com/local.yany" target="_blank" rel="noreferrer">local.yany</a> on Sketchfab, <a className="underline underline-offset-4" href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>, compressed for the web.</li>
          <li>Hand tracking by Google MediaPipe. Typeface: Archivo by Omnibus-Type.</li>
          <li>Film scenes belong to their owners and play from YouTube and TED.</li>
        </ul>
      </div>
    </Shell>
  );
}
