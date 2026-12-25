import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ENGINES } from '@/components/ui/HandControl';
import Shell from '@/components/ui/Shell';
import { useHub } from '@/lib/gesture/hub';
import { useSettings, type Settings } from '@/lib/settings';
import { tr } from '@/lib/lang';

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
        { name: tr('3D graphics', 'رسومات 3D'), ok: !!gl && !soft, text: !gl ? tr('WebGL 2 is off. Turn on hardware acceleration in the browser.', 'WebGL 2 مقفول. شغّل Hardware acceleration من المتصفح.') : soft ? tr('Running without a graphics card, so 3D will be slow. Turn on hardware acceleration.', 'شغال من غير كارت شاشة، فالـ 3D هيبقى بطيء. شغّل Hardware acceleration.') : gpu },
        { name: tr('Camera', 'الكاميرا'), ok: !!cams, text: cams ? tr(`${cams} found`, `لقينا ${cams}`) : tr('None found. The demo hand works without one.', 'مفيش كاميرا. الإيد التجريبية شغالة من غيرها.') },
        { name: tr('Secure page', 'صفحة آمنة'), ok: window.isSecureContext, text: window.isSecureContext ? tr('The browser allows camera access here.', 'المتصفح بيسمح بالكاميرا هنا.') : tr('Open the site on https or localhost, or the camera will stay off.', 'افتح الموقع على https أو localhost، وإلا الكاميرا هتفضل مقفولة.') },
        { name: tr('Hand model', 'موديل الإيد'), ok: model, text: model ? tr('Stored with the site, works offline.', 'موجود مع الموقع نفسه.') : tr('The file is missing from public/mediapipe.', 'الملف ناقص من public/mediapipe.') },
      ]);
    })();
    return () => { live = false; };
  }, []);
  const test = () => {
    setWs(tr('Trying', 'بيجرّب'));
    try {
      const sock = new WebSocket(s.wsUrl), t = setTimeout(() => { sock.close(); setWs(tr('No answer after 2 seconds. Start backend/gesture_server.py and try again.', 'مفيش رد بعد ثانيتين. شغّل backend/gesture_server.py وجرّب تاني.')); }, 2000);
      sock.onopen = () => { clearTimeout(t); setWs(tr('Connected.', 'متصل.')); sock.close(); };
      sock.onerror = () => { clearTimeout(t); setWs(tr('Nothing is listening there. Start backend/gesture_server.py and try again.', 'مفيش حاجة شغالة على العنوان ده. شغّل backend/gesture_server.py وجرّب تاني.')); };
    } catch { setWs(tr('That address is not valid. It should start with ws:// or wss://.', 'العنوان مش مظبوط. لازم يبدأ بـ ws:// أو wss://.')); }
  };
  const group = <K extends keyof Settings>(key: K, label: string, opts: [Settings[K], string][], help?: string) => (
    <div className="grid gap-3 border-t py-5 md:grid-cols-[1fr_auto] md:items-center"><div><p className="font-medium">{label}</p>{help && <p className="max-w-[56ch] text-sm text-muted">{help}</p>}</div><div role="group" aria-label={label} className="flex flex-wrap gap-1">{opts.map(([v, t]) => <button key={t} className="btn" aria-pressed={s[key] === v} onClick={() => s.set({ [key]: v } as Partial<Settings>)}>{t}</button>)}</div></div>
  );
  return (
    <Shell title={tr("Settings", "الإعدادات")}>
      <div className="page max-w-[980px]">
        <h1 className="text-3xl">{tr("Settings", "الإعدادات")}</h1>
        <h2 className="mt-8 pb-3 text-xl">{tr("Hand tracking", "تتبع الإيد")}</h2>
        {group('engine', tr('Source', 'المصدر'), ENGINES.map((e) => [e.id, e.name] as [Settings['engine'], string]), ENGINES.find((e) => e.id === s.engine)!.note)}
        <div className="grid gap-3 border-t py-5 md:grid-cols-[1fr_auto] md:items-end"><label><span className="font-medium">{tr("Python engine address", "عنوان محرك Python")}</span><input dir="ltr" className="field mt-2" value={s.wsUrl} onChange={(e) => s.set({ wsUrl: e.target.value })} spellCheck={false} /></label><button className="btn" onClick={test}>{tr("Test connection", "جرّب الاتصال")}</button><p className="min-h-6 text-sm text-muted" role="status">{ws}</p></div>
        <p className="border-t py-5 text-sm">{tr("Steadiness, sensitivity and pinch distance are in the ", "الثبات والحساسية ومسافة القرصة موجودين في ")}<Link href="/gesture-lab" className="underline underline-offset-4">{tr("gesture lab", "معمل الحركات")}</Link>{tr(", next to a live view.", "، جنب صورة حية.")}</p>
        <h2 className="mt-8 pb-3 text-xl">{tr("Display", "العرض")}</h2>
        {group('theme', tr('Theme', 'الشكل'), [['cyanotype', tr('Blueprint (dark)', 'بلوبرنت (غامق)')], ['film', tr('Drafting film (light)', 'ورق رسم (فاتح)')]])}
        {group('units', tr('Units', 'الوحدات'), [['m', tr('Metres', 'متر')], ['ft', tr('Feet and inches', 'قدم وبوصة')]])}
        {group('dpr', tr('3D sharpness', 'دقة الـ 3D'), [[1, tr('Fast', 'سريعة')], [1.5, tr('Balanced', 'متوازنة')], [2, tr('Sharp', 'حادة')]], tr('Choose Fast if the model stutters.', 'اختار سريعة لو الموديل بيقطّع.'))}
        {group('motion', tr('Animation', 'الأنيميشن'), [[true, tr('On', 'شغال')], [false, tr('Off', 'مقفول')]])}
        <h2 className="mt-10 text-xl">{tr("This computer", "الجهاز ده")}</h2>
        <table className="data mt-3"><tbody>{checks.map((c) => <tr key={c.name}><td className="w-40 font-medium">{c.name}</td><td className={c.ok ? 'text-ok' : 'text-redline'}>{c.ok ? tr('Ready', 'جاهز') : tr('Needs attention', 'محتاج نظرة')}</td><td className="break-words text-muted">{c.text}</td></tr>)}<tr><td className="font-medium">{tr("Hand control", "التحكم بالإيد")}</td><td>{hubState.status === 'running' ? tr('On', 'شغال') : tr('Off', 'مقفول')}</td><td className="text-muted">{hubState.status === 'running' ? tr(`${hubState.fps} frames a second`, `${hubState.fps} فريم في الثانية`) : tr('Start it from the top bar.', 'ابدأه من الشريط اللي فوق.')}</td></tr></tbody></table>
        <h2 id="credits" className="mt-12 scroll-mt-20 text-xl">{tr("Credits", "المصادر")}</h2>
        <ul className="mt-3 grid gap-2 text-sm">
          <li>{tr("ArchTech is a project by Malak Mohamed.", "ArchTech مشروع ملك محمد.")}</li>
          <li>{tr("The gesture ideas build on Hand Gesture AR by Mohamed Mohamed Lotfy and Mennat Allah Mohamed Lotfy.", "أفكار الحركات مبنية على Hand Gesture AR، عمل Mohamed Mohamed Lotfy و Mennat Allah Mohamed Lotfy.")}</li>
          <li><a className="underline underline-offset-4" href="https://sketchfab.com/3d-models/house-d3f85975cfad4b24bf14175f4ff3269d" target="_blank" rel="noreferrer">{tr("House", "موديل البيت")}</a>{tr(" by ", " من ")}<a className="underline underline-offset-4" href="https://sketchfab.com/local.yany" target="_blank" rel="noreferrer">local.yany</a>{tr(" on Sketchfab, ", " على Sketchfab، برخصة ")}<a className="underline underline-offset-4" href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>{tr(", compressed for the web.", "، واتضغط عشان الويب.")}</li>
          <li>{tr("Hand tracking by Google MediaPipe. Typeface: Archivo by Omnibus-Type.", "تتبع الإيد من Google MediaPipe. الخطوط: Alexandria للعربي و Archivo للإنجليزي والأرقام.")}</li>
          <li>{tr("The Iron Man 3 scene belongs to its owners and plays from YouTube.", "مشهد Iron Man 3 ملك أصحابه، وبيشتغل من YouTube.")}</li>
        </ul>
      </div>
    </Shell>
  );
}
