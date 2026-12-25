import { type Building, type Kind, type Level, STRUCTURAL } from './building';
import { tr } from '@/lib/lang';

const vol = (s: number[]) => s[0] * s[1] * s[2];
/** Typical planning ratios, kg of reinforcement per m³ of concrete. Editable on the analytics page. */
export const STEEL_RATIO: Partial<Record<Kind, number>> = {
  foundation: 80, slab: 95, column: 180, beam: 140, stair: 110, core: 120, pier: 150, deck: 160, pylon: 190,
};
const CONCRETE: Kind[] = ['foundation', 'slab', 'column', 'beam', 'stair', 'core', 'pier', 'deck', 'pylon'];

export interface Takeoff {
  rows: { kind: Kind; count: number; concrete: number; steel: number; formwork: number }[];
  concrete: number; steel: number; formwork: number; masonry: number; glazing: number; floorArea: number; elements: number;
}

export function takeoff(b: Building, opts: { ratio?: Partial<Record<Kind, number>>; level?: number } = {}): Takeoff {
  const ratio = { ...STEEL_RATIO, ...opts.ratio };
  const els = b.elements.filter((e) => opts.level === undefined || e.level === opts.level);
  const rows = CONCRETE.map((kind) => {
    const set = els.filter((e) => e.kind === kind);
    const concrete = set.reduce((t, e) => t + vol(e.s), 0);
    const formwork = set.reduce((t, e) => {
      const [x, y, z] = e.s;
      if (kind === 'slab' || kind === 'deck') return t + x * z + 2 * (x + z) * y;
      if (kind === 'beam') return t + 2 * Math.max(x, z) * y + x * z;
      if (kind === 'core') return t + 2 * Math.max(x, z) * y;
      return t + 2 * (x + z) * y;
    }, 0);
    return { kind, count: set.length, concrete, steel: (concrete * (ratio[kind] ?? 0)) / 1000, formwork };
  }).filter((r) => r.count);
  const area = (k: Kind) => els.filter((e) => e.kind === k).reduce((t, e) => t + Math.max(e.s[0], e.s[2]) * e.s[1], 0);
  const sum = (k: 'concrete' | 'steel' | 'formwork') => rows.reduce((t, r) => t + r[k], 0);
  return {
    rows, concrete: sum('concrete'), steel: sum('steel'), formwork: sum('formwork'), masonry: area('wall'), glazing: area('glass'),
    floorArea: b.levels.filter((l) => opts.level === undefined || l.index === opts.level).flatMap((l) => l.rooms).reduce((t, r) => t + r.w * r.d, 0),
    elements: els.length,
  };
}

/** Bars needed for columns and beams, cut from 12 m stock two ways. */
export function cuttingPlan(b: Building, stock = 12) {
  const cuts: number[] = [];
  for (const e of b.elements) {
    if (e.kind === 'column') for (let i = 0; i < 8; i++) cuts.push(e.s[1] + 0.8);
    if (e.kind === 'beam') for (let i = 0; i < 6; i++) cuts.push(Math.min(stock, Math.max(e.s[0], e.s[2]) + 0.9));
  }
  if (!cuts.length) return null;
  const need = cuts.reduce((a, c) => a + c, 0);
  const groups = new Map<string, number>();
  cuts.forEach((c) => groups.set(c.toFixed(2), (groups.get(c.toFixed(2)) ?? 0) + 1));
  let separate = 0;
  groups.forEach((count, len) => { separate += Math.ceil(count / Math.max(1, Math.floor(stock / +len))); });
  // First-fit decreasing, grouped by remaining length so large towers stay fast.
  const open = new Map<number, number>();
  let mixed = 0;
  for (const c of [...cuts].sort((p, q) => q - p)) {
    const mm = Math.round(c * 1000);
    let best = -1;
    for (const left of open.keys()) if (left >= mm && (best < 0 || left < best)) best = left;
    if (best < 0) { mixed++; best = stock * 1000; } else { const k = open.get(best)! - 1; if (k) open.set(best, k); else open.delete(best); }
    const rest = best - mm;
    if (rest > 0) open.set(rest, (open.get(rest) ?? 0) + 1);
  }
  const waste = (bars: number) => (bars * stock - need) / (bars * stock);
  return { cuts: cuts.length, lengths: groups.size, separate: { bars: separate, waste: waste(separate) }, mixed: { bars: mixed, waste: waste(mixed) }, saved: separate - mixed };
}

export interface Clash { id: string; level: number; severity: 'high' | 'medium'; title: string; detail: string; at: [number, number, number]; rooms: string[] }

export function findClashes(b: Building): Clash[] {
  const out: Clash[] = [];
  for (const l of b.levels) {
    const nameOf = (id: string) => l.rooms.find((r) => r.id === id)?.name ?? tr('outside', 'بره');
    for (const c of l.columns) {
      const h = c.s / 2;
      for (const o of l.openings) {
        const along = o.axis === 'x' ? c.x : c.z, across = o.axis === 'x' ? c.z : c.x;
        const over = Math.min(along + h, o.to) - Math.max(along - h, o.from);
        if (Math.abs(across - o.at) > h || over <= 0.02) continue;
        // A column passing in front of a wide window is normal; one that takes a quarter of it is not.
        if (o.type === 'window' && over < (o.to - o.from) * 0.25) continue;
        const where = o.type === 'door' ? tr(`the ${nameOf(o.rooms[0])} to ${o.rooms[1] ? nameOf(o.rooms[1]) : 'outside'} door`, `الباب بين ${nameOf(o.rooms[0])} و${o.rooms[1] ? nameOf(o.rooms[1]) : 'بره'}`) : tr(`the ${nameOf(o.rooms[0])} window`, `شباك ${nameOf(o.rooms[0])}`);
        out.push({
          id: `${b.id}-L${l.index}-${o.type}-${c.x}-${c.z}`, level: l.index, severity: o.type === 'door' ? 'high' : 'medium',
          title: tr(`Column cuts into ${where}`, `عمود داخل في ${where}`), detail: tr(`${Math.round(over * 1000)} mm of the ${Math.round((o.to - o.from) * 1000)} mm opening is taken by a ${c.s * 1000} mm column.`, `الفتحة ${Math.round((o.to - o.from) * 1000)} مم، والعمود واخد منها ${Math.round(over * 1000)} مم. مقاس العمود ${c.s * 1000} مم.`),
          at: [c.x, l.y + 1.1, c.z], rooms: o.rooms,
        });
      }
      for (const r of l.rooms) {
        const gap = Math.min(c.x - r.x, r.x + r.w - c.x, c.z - r.z, r.z + r.d - c.z);
        if (gap > 0.6) out.push({
          id: `${b.id}-L${l.index}-free-${c.x}-${c.z}`, level: l.index, severity: 'medium', title: tr(`Free-standing column in ${r.name}`, `عمود واقف في نص ${r.name}`),
          detail: tr(`It stands ${gap.toFixed(1)} m from the nearest wall. Move the wall or the grid line.`, `بعيد ${gap.toFixed(1)} م عن أقرب حيطة. حرّك الحيطة أو المحور.`), at: [c.x, l.y + 1.1, c.z], rooms: [r.id],
        });
      }
    }
  }
  return out;
}

export interface Activity { level: number; name: string; start: number; days: number }
/** Straight-line programme from quantities and typical gang outputs. */
export function programme(b: Building): { activities: Activity[]; days: number } {
  const activities: Activity[] = [];
  let t = 0;
  for (const l of b.levels) {
    const q = takeoff(b, { level: l.index });
    const frame = Math.max(2, Math.ceil(q.formwork / 90 + q.concrete / 60));
    activities.push({ level: l.index, name: tr('Structure', 'الخرسانة'), start: t, days: frame });
    if (q.masonry > 5) activities.push({ level: l.index, name: tr('Walls and glazing', 'الحوائط والإزاز'), start: t + frame + 7, days: Math.max(2, Math.ceil(q.masonry / 45)) });
    t += frame;
  }
  return { activities, days: Math.max(...activities.map((a) => a.start + a.days)) };
}

/** What a reader has to keep in their head to rebuild this model from paper. */
export function drawingLoad(b: Building) {
  const f = b.levels.filter((l) => l.rooms.length);
  const dims = (l: Level) => l.walls.length + l.openings.length * 2 + l.columns.length * 2;
  return { sheets: f.length * 2 + 6, dimensions: f.reduce((t, l) => t + dims(l), 0), symbols: f.reduce((t, l) => t + l.openings.length + l.columns.length, 0) };
}
export const isStructural = (k: Kind) => STRUCTURAL.includes(k);
