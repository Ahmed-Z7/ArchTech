import { ChevronRight } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import Plan from '@/components/Plan';
import Stage3D from '@/components/Stage3D';
import ProjectPicker from '@/components/ui/ProjectPicker';
import Shell from '@/components/ui/Shell';
import { takeoff } from '@/lib/analysis';
import { KIND_LABEL, getBuilding, hasRooms, type Kind } from '@/lib/building';
import { useProjects } from '@/lib/projects';
import { metres, num, useSettings } from '@/lib/settings';
import { Stage, useStage } from '@/lib/stage';
import { tr } from '@/lib/lang';

export default function Explorer() {
  const current = useProjects((s) => s.current), b = getBuilding(current), units = useSettings((s) => s.units), rooms = hasRooms(b);
  const [stage] = useState(() => new Stage()), { level, room, picked } = useStage(stage, (s) => s), [unit, setUnit] = useState<string | null>(null), [hot, setHot] = useState<string | null>(null);
  useEffect(() => { stage.home(); setUnit(null); }, [stage, b.id]);
  // A hand gesture can change the floor too, so drop a unit that no longer belongs to it.
  useEffect(() => { if (level === null) setUnit(null); }, [level]);
  const l = b.levels.find((q) => q.index === level) ?? null, r = l?.rooms.find((q) => q.id === room) ?? null;
  // Pressing the model walks one step down the same tree as the list.
  useEffect(() => {
    if (!picked) return;
    if (level === null) { if (b.floors.includes(picked.level)) stage.focus(picked.level); return; }
    const [x, , z] = picked.at, hit = l?.rooms.find((q) => x >= q.x && x <= q.x + q.w && z >= q.z && z <= q.z + q.d);
    if (hit) { setUnit(hit.unit); stage.focus(level, hit.id); }
  }, [picked]); // eslint-disable-line react-hooks/exhaustive-deps
  const area = (list: { w: number; d: number }[]) => tr(`${num(list.reduce((t, q) => t + q.w * q.d, 0), 1)} m²`, `${num(list.reduce((t, q) => t + q.w * q.d, 0), 1)} م²`);
  const units_ = useMemo(() => (l ? [...new Set(l.rooms.map((q) => q.unit))] : []), [l]);

  const crumb = [
    { t: b.name, go: () => { stage.home(); setUnit(null); } },
    ...(l ? [{ t: l.name, go: () => { stage.focus(l.index); setUnit(null); } }] : []),
    ...(unit ? [{ t: unit, go: () => stage.focus(level) }] : []), ...(r ? [{ t: r.name, go: () => {} }] : []),
  ];
  let list: { key: string; name: string; info: string; go: () => void; hot?: string }[] = [];
  if (!l) list = b.levels.filter((q) => b.floors.includes(q.index)).reverse().map((q) => ({ key: `${q.index}`, name: q.name, info: q.rooms.length ? tr(`${q.rooms.length} rooms, ${area(q.rooms)}`, `${q.rooms.length} أوضة، ${area(q.rooms)}`) : tr(`${b.elements.filter((e) => e.level === q.index).length} parts`, `${b.elements.filter((e) => e.level === q.index).length} جزء`), go: () => stage.focus(q.index) }));
  else if (!unit && units_.length) list = units_.map((u) => { const rs = l.rooms.filter((q) => q.unit === u); return { key: u, name: u, info: tr(`${rs.length} ${rs.length === 1 ? 'room' : 'rooms'}, ${area(rs)}`, `${rs.length === 1 ? 'مكان واحد' : `${rs.length} أوض`}، ${area(rs)}`), go: () => setUnit(u) }; });
  else if (unit) list = l.rooms.filter((q) => q.unit === unit).map((q) => ({ key: q.id, name: q.name, info: area([q]), go: () => stage.focus(l.index, q.id), hot: q.id }));
  const q = useMemo(() => takeoff(b, level === null ? {} : { level }), [b, level]);
  const about = r ? b.elements.filter((e) => e.rooms?.includes(r.id)) : [];
  const count = (k: Kind) => about.filter((e) => e.kind === k).length;
  return (
    <Shell title={tr("Explorer", "المستكشف")} full>
      <div className="grid min-h-0 flex-1 lg:grid-cols-[340px_minmax(0,1fr)_340px]">
        <aside className="flex min-h-0 flex-col gap-4 border-b p-4 lg:border-b-0 lg:border-e">
          <h1 className="text-xl">{tr("Explorer", "المستكشف")}</h1><ProjectPicker buildingsOnly />
          <nav aria-label={tr("Where you are", "إنت فين")} className="flex flex-wrap items-center gap-1 text-sm">{crumb.map((c, i) => <span key={i} className="flex items-center gap-1">{i > 0 && <ChevronRight size={14} className="text-muted rtl:-scale-x-100" aria-hidden />}<button className={`min-h-[30px] ${i === crumb.length - 1 ? 'font-semibold' : 'text-muted underline underline-offset-4 hover:text-ink'}`} onClick={c.go}>{c.t}</button></span>)}</nav>
          <ul className="min-h-0 max-h-[40dvh] flex-1 overflow-y-auto border-t lg:max-h-none">
            {list.map((x) => <li key={x.key} className="border-b"><button className={`flex min-h-[50px] w-full items-center justify-between gap-3 px-2 text-start hover:bg-raise ${room === x.key ? 'bg-raise' : ''}`} aria-pressed={room === x.key} onClick={x.go} onPointerEnter={() => setHot(x.hot ?? null)} onPointerLeave={() => setHot(null)}><span>{x.name}</span><span className="text-sm text-muted">{x.info}</span></button></li>)}
            {!list.length && <li className="py-4 text-sm text-muted">{tr("This part has no rooms inside it.", "الجزء ده مفيهوش أوض.")}</li>}
          </ul>
        </aside>
        <div className="relative h-[46dvh] min-h-[300px] lg:h-auto"><Stage3D stage={stage} building={b} hotRoom={hot} label={tr(`3D model of ${b.name}`, `موديل 3D: ${b.name}`)} className="h-full w-full" /></div>
        <aside className="min-h-0 overflow-y-auto border-t p-4 lg:border-s lg:border-t-0" aria-live="polite">
          <h2 className="text-xl">{r?.name ?? unit ?? l?.name ?? b.name}</h2>
          {r ? (
            <table className="data mt-3"><tbody>
              {[[tr('Size', 'المقاس'), `${metres(r.w, units)} × ${metres(r.d, units)}`], [tr('Floor area', 'المساحة'), area([r])], [tr('Clear height', 'الارتفاع الصافي'), metres(l!.h - 0.2, units)], [tr('Doors', 'الأبواب'), String(l!.openings.filter((o) => o.type === 'door' && o.rooms.includes(r.id)).length)], [tr('Windows', 'الشبابيك'), String(count('glass'))], [tr('Opens to', 'بيفتح على'), l!.openings.filter((o) => o.type === 'door' && o.rooms.includes(r.id)).map((o) => l!.rooms.find((z) => z.id === o.rooms.find((y) => y !== r.id))?.name ?? tr('Outside', 'بره')).join(tr(', ', '، ')) || tr('Nothing', 'مفيش')]].map(([k, v]) => <tr key={k}><td className="text-muted">{k}</td><td className="n">{v}</td></tr>)}
            </tbody></table>
          ) : (
            <table className="data mt-3"><thead><tr><th>{tr("Structure", "العنصر")}</th><th className="n">{tr("Count", "العدد")}</th><th className="n">{tr("Concrete", "الخرسانة")}</th></tr></thead><tbody>{q.rows.map((x) => <tr key={x.kind}><td>{KIND_LABEL[x.kind]}</td><td className="n">{num(x.count)}</td><td className="n">{num(x.concrete, 1)}{tr(" m³", " م³")}</td></tr>)}</tbody></table>
          )}
          {rooms && l && l.rooms.length > 0 && <Plan building={b} level={l.index} dims={false} hot={hot ?? room} onHover={setHot} onPick={(id) => { setUnit(l.rooms.find((z) => z.id === id)!.unit); stage.focus(l.index, id); }} className="mt-6 w-full" />}
        </aside>
      </div>
    </Shell>
  );
}
