import { Html } from '@react-three/drei';
import { Check, Download, RotateCcw, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import Stage3D from '@/components/Stage3D';
import ProjectPicker from '@/components/ui/ProjectPicker';
import Shell from '@/components/ui/Shell';
import { findClashes } from '@/lib/analysis';
import { getBuilding } from '@/lib/building';
import { useProjects } from '@/lib/projects';
import { useSettings } from '@/lib/settings';
import { Stage, useStage } from '@/lib/stage';
import { tr } from '@/lib/lang';

type Tab = 'notes' | 'clashes' | 'signoff';
export default function Review() {
  const p = useProjects(), b = getBuilding(p.current), [stage] = useState(() => new Stage()), { level, picked, explode } = useStage(stage, (s) => s);
  const role0 = useSettings((s) => s.role), [role, setRole] = useState<'architect' | 'civil'>(role0 === 'civil' ? 'civil' : 'architect'), [tab, setTab] = useState<Tab>('notes'), [text, setText] = useState(''), [active, setActive] = useState<string | null>(null);
  useEffect(() => { stage.home(); setActive(null); }, [stage, b.id]);
  const notes = p.notes.filter((n) => n.project === b.id), clashes = useMemo(() => findClashes(b), [b]), live = clashes.filter((c) => !p.dismissed.includes(c.id));
  const name = (i: number) => b.levels.find((l) => l.index === i)?.name ?? '';
  const go = (id: string, lv: number) => { stage.focus(b.floors.includes(lv) ? lv : null); setActive(id); };
  const pins = tab === 'clashes' ? live.map((c) => ({ id: c.id, at: c.at, level: c.level, color: 'bg-redline' })) : notes.filter((n) => n.open).map((n) => ({ id: n.id, at: n.at, level: n.level, color: n.role === 'architect' ? 'bg-trace' : 'bg-redline' }));
  const shown = pins.filter((q) => (level === null || q.level === level) && (tab !== 'clashes' || level !== null || pins.length < 24)).slice(0, 40);
  const add = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || !picked) return;
    p.addNote({ project: b.id, level: picked.level, room: picked.rooms[0] ?? null, at: picked.at, role, text: text.trim() });
    setText(''); stage.set({ picked: null });
  };
  const save = () => {
    const esc = (s: string) => `"${s.replace(/"/g, '""')}"`, lines = [[tr('Type', 'النوع'), tr('Level', 'الدور'), tr('By', 'مين'), tr('Status', 'الحالة'), tr('Text', 'النص')].join(','), ...notes.map((n) => [tr('Note', 'ملاحظة'), name(n.level), n.role === 'architect' ? tr('Architect', 'معماري') : tr('Civil engineer', 'مدني'), n.open ? tr('Open', 'مفتوحة') : tr('Resolved', 'اتحلت'), n.text].map(esc).join(',')), ...clashes.map((c) => [tr('Clash', 'تعارض'), name(c.level), tr('Automatic check', 'فحص تلقائي'), p.dismissed.includes(c.id) ? tr('Accepted', 'مقبول') : tr('Open', 'مفتوح'), `${c.title}. ${c.detail}`].map(esc).join(','))];
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + lines.join('\n')], { type: 'text/csv' })); a.download = `${b.id}-review.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  const tabs: [Tab, string][] = [['notes', tr(`Notes (${notes.filter((n) => n.open).length})`, `الملاحظات (${notes.filter((n) => n.open).length})`)], ['clashes', tr(`Clashes (${live.length})`, `التعارضات (${live.length})`)], ['signoff', tr('Sign-off', 'الاعتماد')]];
  return (
    <Shell title={tr("Review", "المراجعة")} full>
      <div className="grid min-h-0 flex-1 lg:grid-cols-[minmax(0,1fr)_440px]">
        <div className="relative h-[48dvh] min-h-[300px] border-b lg:h-auto lg:border-b-0 lg:border-e">
          <Stage3D stage={stage} building={b} label={tr(`Review model of ${b.name}`, `موديل المراجعة: ${b.name}`)} className="h-full w-full">
            {explode < 0.02 && shown.map((q) => <Html key={q.id} position={q.at} center zIndexRange={[20, 0]}><button aria-label={tr("Open this item", "افتح العنصر ده")} onClick={() => { go(q.id, q.level); document.getElementById(`i-${q.id}`)?.scrollIntoView({ block: 'nearest' }); }} className={`grid h-6 w-6 place-items-center rounded-full border-2 border-ground ${q.color} ${active === q.id ? 'scale-150' : ''} transition-transform`} /></Html>)}
          </Stage3D>
          <p className="pointer-events-none absolute inset-x-0 top-3 text-center text-sm text-muted">{level === null ? tr('Whole building', 'المبنى كله') : name(level)}{picked && tr(`, ${picked.kind.toLowerCase()} selected`, `، المختار: ${picked.kind}`)}</p>
        </div>
        <aside className="flex min-h-0 flex-col gap-4 p-4">
          <div className="flex items-end gap-3"><h1 className="sr-only">{tr("Review", "المراجعة")}</h1><ProjectPicker buildingsOnly className="flex-1" /><button className="btn" onClick={save}><Download size={16} aria-hidden />CSV</button></div>
          <div role="tablist" aria-label={tr("Review", "المراجعة")} className="grid grid-cols-3 gap-1">{tabs.map(([k, t]) => <button key={k} role="tab" aria-selected={tab === k} className={`btn px-2 ${tab === k ? 'bg-holo text-onaccent hover:!bg-holo' : ''}`} onClick={() => { setTab(k); setActive(null); }}>{t}</button>)}</div>
          <div className="min-h-0 flex-1 lg:overflow-y-auto" role="tabpanel">
            {tab === 'notes' && <>
              <form onSubmit={add} className="mb-4 grid gap-2 rounded border bg-sheet p-3">
                <div role="group" aria-label={tr("Write as", "اكتب بصفتك")} className="grid grid-cols-2 gap-1"><button type="button" className="btn btn-sm" aria-pressed={role === 'architect'} onClick={() => setRole('architect')}>{tr("As architect", "كمعماري")}</button><button type="button" className="btn btn-sm" aria-pressed={role === 'civil'} onClick={() => setRole('civil')}>{tr("As civil engineer", "كمدني")}</button></div>
                <label><span className="sr-only">{tr("Note", "الملاحظة")}</span><textarea className="field py-2" rows={2} value={text} onChange={(e) => setText(e.target.value)} placeholder={tr("What should the other side know?", "الطرف التاني لازم يعرف إيه؟")} /></label>
                <div className="flex items-center justify-between gap-3"><span className="text-sm text-muted">{picked ? tr(`Pinned to: ${picked.kind.toLowerCase()}, ${name(picked.level)}`, `متثبتة على: ${picked.kind}، ${name(picked.level)}`) : tr('Press a part of the model to pin the note to it.', 'دوس على جزء في الموديل عشان تثبّت عليه.')}</span><button className="btn btn-main btn-sm" disabled={!picked || !text.trim()}>{tr("Add note", "ضيف الملاحظة")}</button></div>
              </form>
              <ul className="grid gap-2">{notes.map((n) => (
                <li key={n.id} id={`i-${n.id}`} className={`rounded border border-s-4 p-3 ${n.role === 'architect' ? '!border-s-trace' : '!border-s-redline'} ${active === n.id ? 'bg-raise' : ''} ${n.open ? '' : 'opacity-70'}`}>
                  <button className="block w-full text-start" onClick={() => go(n.id, n.level)}><span className="flex justify-between text-sm text-muted"><span>{n.role === 'architect' ? tr('Architect', 'معماري') : tr('Civil engineer', 'مدني')}{tr(", ", "، ")}{name(n.level)}</span><span>{n.open ? tr('Open', 'مفتوحة') : tr('Resolved', 'اتحلت')}</span></span><span className="mt-1 block">{n.text}</span></button>
                  <div className="mt-2 flex gap-2"><button className="btn btn-sm" onClick={() => p.toggleNote(n.id)}>{n.open ? <Check size={15} aria-hidden /> : <RotateCcw size={15} aria-hidden />}{n.open ? tr('Resolve', 'اتحلت') : tr('Reopen', 'افتحها تاني')}</button><button className="btn btn-sm" aria-label={tr("Delete note", "امسح الملاحظة")} onClick={() => p.removeNote(n.id)}><Trash2 size={15} /></button></div>
                </li>))}
                {!notes.length && <li className="py-4 text-muted">{tr("No notes on this project yet.", "لسه مفيش ملاحظات على المشروع ده.")}</li>}</ul>
              <p className="mt-4 text-sm text-muted">{tr("Notes are saved in this browser. Use CSV to send them to someone.", "الملاحظات محفوظة في المتصفح ده. نزّل CSV لو عايز تبعتها لحد.")}</p></>}
            {tab === 'clashes' && <>
              <p className="mb-3 text-sm text-muted">{tr("Found by comparing the column grid with doors, windows and rooms.", "طلعت من مقارنة شبكة الأعمدة بالأبواب والشبابيك والأوض.")}</p>
              <ul className="grid gap-2">{clashes.map((c) => { const off = p.dismissed.includes(c.id); return (
                <li key={c.id} id={`i-${c.id}`} className={`flex items-start gap-3 rounded border p-3 ${active === c.id ? 'bg-raise' : ''} ${off ? 'opacity-60' : ''}`}><button className="flex-1 text-start" onClick={() => go(c.id, c.level)}><span className="block font-medium">{c.title}</span><span className="block text-sm text-muted">{name(c.level)}. {c.detail}</span></button><button className="btn btn-sm" onClick={() => p.dismiss(c.id)}>{off ? tr('Reopen', 'افتحه تاني') : tr('Accept', 'اقبله')}</button></li>); })}
                {!clashes.length && <li className="py-4 text-muted">{tr("No clashes in this model.", "مفيش تعارضات في الموديل ده.")}</li>}</ul></>}
            {tab === 'signoff' && <table className="data"><thead><tr><th>{tr("Level", "الدور")}</th><th>{tr("Architect", "المعماري")}</th><th>{tr("Civil engineer", "المدني")}</th></tr></thead><tbody>{[...b.levels].reverse().map((l) => { const open = live.filter((c) => c.level === l.index).length; return <tr key={l.index}><td><button className="text-start underline-offset-4 hover:underline" onClick={() => go('', l.index)}>{l.name}</button>{open > 0 && <span className="block text-sm text-redline">{tr(<>{open} open {open === 1 ? 'clash' : 'clashes'}</>, <>تعارضات مفتوحة: {open}</>)}</span>}</td>{(['architect', 'civil'] as const).map((r) => { const k = `${b.id}:${l.index}:${r}`; return <td key={r}><label className="flex min-h-[36px] items-center gap-2"><input type="checkbox" className="h-5 w-5" checked={!!p.signoff[k]} onChange={() => p.sign(k)} /><span className="text-sm">{p.signoff[k] ? tr('Signed', 'معتمد') : tr('Not yet', 'لسه')}</span></label></td>; })}</tr>; })}</tbody></table>}
          </div>
        </aside>
      </div>
    </Shell>
  );
}
