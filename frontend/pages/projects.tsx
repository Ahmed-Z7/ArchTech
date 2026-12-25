import { Trash2 } from 'lucide-react';
import { useRouter } from 'next/router';
import { useMemo, useState } from 'react';
import Shell from '@/components/ui/Shell';
import Dropzone from '@/components/ui/Dropzone';
import Stage3D from '@/components/Stage3D';
import { useModel } from '@/components/useModel';
import { allBuildings, hasRooms } from '@/lib/building';
import { removeUpload, useProjects } from '@/lib/projects';
import { metres, num, useSettings } from '@/lib/settings';
import { Stage } from '@/lib/stage';
import { tr } from '@/lib/lang';

type Row = { id: string; name: string; type: string; summary: string; upload: boolean };
export default function Projects() {
  const router = useRouter(), { uploads, current, open } = useProjects(), units = useSettings((s) => s.units);
  const [filter, setFilter] = useState(tr('All', 'الكل')), [find, setFind] = useState(''), [stage] = useState(() => new Stage({ spin: true })), m = useModel(current);
  const rows: Row[] = useMemo(() => [
    ...allBuildings().map((b) => ({ id: b.id, name: b.name, type: b.type, summary: b.summary, upload: false })),
    ...uploads.map((u) => ({ id: u.id, name: u.name, type: tr('Uploaded model', 'موديل مرفوع'), summary: u.url ? tr('A detailed house, included as an example of an uploaded file.', 'بيت كامل بتفاصيله، موجود كمثال للملفات اللي بتترفع.') : tr(`${u.ext.slice(1).toUpperCase()}, ${num(u.size / 1e6, 1)} MB`, `${u.ext.slice(1).toUpperCase()}, ${num(u.size / 1e6, 1)} ميجا`), upload: !u.url })),
  ], [uploads]);
  const types = [tr('All', 'الكل'), ...new Set(rows.map((r) => r.type))], shown = rows.filter((r) => (filter === tr('All', 'الكل') || r.type === filter) && r.name.toLowerCase().includes(find.trim().toLowerCase()));
  const sel = rows.find((r) => r.id === current) ?? rows[0];
  return (
    <Shell title={tr("Projects", "المشاريع")}>
      <div className="page">
        <h1 className="text-3xl">{tr("Projects", "المشاريع")}</h1>
        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
          <div className="grid min-w-0 gap-4">
            <div className="grid grid-cols-2 gap-3">
              <label><span className="sr-only">{tr("Search projects", "دوّر في المشاريع")}</span><input className="field" type="search" placeholder={tr("Search by name", "دوّر بالاسم")} value={find} onChange={(e) => setFind(e.target.value)} /></label>
              <label><span className="sr-only">{tr("Type", "النوع")}</span><select className="field" value={filter} onChange={(e) => setFilter(e.target.value)}>{types.map((t) => <option key={t}>{t}</option>)}</select></label>
            </div>
            <ul className="border-t">
              {shown.map((r) => (
                <li key={r.id} className={`flex items-center border-b ${sel.id === r.id ? 'bg-raise' : ''}`}>
                  <button className="min-w-0 flex-1 px-3 py-3 text-start hover:bg-raise" aria-pressed={sel.id === r.id} onClick={() => { open(r.id); stage.home(); stage.set({ spin: true }); }}>
                    <span className="flex flex-wrap items-baseline justify-between gap-x-3"><span className="wide text-lg font-semibold">{r.name}</span><span className="text-sm text-muted">{r.type}</span></span><span className="mt-0.5 block text-sm text-muted">{r.summary}</span></button>
                  {r.upload && <button className="icon-btn me-2" aria-label={tr(`Delete ${r.name}`, `امسح ${r.name}`)} onClick={() => { if (window.confirm(tr(`Delete ${r.name} from this browser?`, `تمسح ${r.name} من المتصفح ده؟`))) void removeUpload(r.id); }}><Trash2 size={16} /></button>}
                </li>
              ))}
              {!shown.length && <li className="py-6 text-muted">{tr("No project matches. Clear the search, or upload a model below.", "مفيش مشروع بالاسم ده. امسح البحث، أو ارفع موديل من تحت.")}</li>}
            </ul>
            <Dropzone />
          </div>
          <div className="rounded border bg-sheet lg:sticky lg:top-20">
            <div className="relative h-[46vh] min-h-[320px]">
              <Stage3D stage={stage} building={m.building} model={m.model} wheel={false} label={tr(`Preview of ${m.name}`, `معاينة ${m.name}`)} className="h-full w-full" />
              {(m.loading || m.error) && <p className="absolute inset-0 grid place-items-center p-6 text-center" role="status">{m.error ?? tr('Loading the model', 'الموديل بيحمّل')}</p>}
            </div>
            <div className="border-t p-4">
              <h2 className="text-xl">{sel.name}</h2>
              <dl className="mt-3 flex flex-wrap gap-x-8 gap-y-2 text-sm">
                {(m.building ? [[tr('Height', 'الارتفاع'), metres(m.building.size[1], units, 1)], [tr('Levels', 'الأدوار'), String(m.building.floors.length)], [tr('Rooms', 'الأوض'), num(m.building.levels.reduce((t, l) => t + l.rooms.length, 0))], [tr('Elements', 'العناصر'), num(m.building.elements.length)]] : m.model ? [[tr('Triangles', 'المثلثات'), num(m.model.triangles)]] : []).map(([k, v]) => <div key={k}><dt className="text-muted">{k}</dt><dd className="text-lg">{v}</dd></div>)}
              </dl>
              <div className="mt-4 flex flex-wrap gap-2">
                <button className="btn btn-main" onClick={() => void router.push('/workspace')}>{tr("Open in workspace", "افتحه في مساحة الشغل")}</button>
                {m.building && hasRooms(m.building) && <button className="btn" onClick={() => void router.push('/explorer')}>{tr("Explore rooms", "لف في الأوض")}</button>}
                {m.building && <button className="btn" onClick={() => void router.push('/analytics')}>{tr("Quantities", "الكميات")}</button>}
              </div>
            </div>
          </div>
        </div>
      </div>
    </Shell>
  );
}
