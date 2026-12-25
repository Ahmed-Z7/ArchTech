// One parametric model drives every page: the 3D stage, the 2D plans, the
// explorer, the quantity take-off and the clash checks all read from here.
// Units are metres. Y is up. Plans use X (right) and Z (down the sheet).

import { tr } from '@/lib/lang';

export type Kind =
  | 'foundation' | 'slab' | 'column' | 'beam' | 'wall' | 'glass' | 'stair' | 'core'
  | 'pier' | 'deck' | 'pylon' | 'cable' | 'rail';
export type Discipline = 'architect' | 'civil';
export type V3 = [number, number, number];

export interface El {
  id: string; kind: Kind; level: number; c: V3; s: V3;
  r?: V3; rooms?: string[]; label: string;
}
export interface Room { id: string; name: string; unit: string; level: number; x: number; z: number; w: number; d: number }
export interface Opening { type: 'door' | 'window'; axis: 'x' | 'z'; at: number; from: number; to: number; rooms: string[] }
export interface Wall { axis: 'x' | 'z'; at: number; from: number; to: number; ext: boolean; rooms: string[]; t: number }
export interface Level {
  index: number; name: string; y: number; h: number; rooms: Room[]; walls: Wall[]; openings: Opening[];
  columns: { x: number; z: number; s: number }[]; beams: { axis: 'x' | 'z'; at: number; from: number; to: number }[];
}
export interface Building {
  id: string; name: string; type: string; summary: string; levels: Level[]; elements: El[];
  floors: number[]; size: V3; center: V3; grid: { x: number[]; z: number[] };
}

export const STRUCTURAL: Kind[] = ['foundation', 'slab', 'column', 'beam', 'stair', 'core', 'pier', 'deck', 'pylon', 'cable'];
export const disciplineOf = (k: Kind): Discipline => (STRUCTURAL.includes(k) ? 'civil' : 'architect');
export const KIND_LABEL: Record<Kind, string> = {
  foundation: tr('Pad footing', 'قاعدة'), slab: tr('Floor slab', 'بلاطة'), column: tr('Column', 'عمود'), beam: tr('Beam', 'كمرة'), wall: tr('Wall', 'حيطة'), glass: tr('Glazing', 'إزاز'),
  stair: tr('Stair', 'السلم'), core: tr('Core wall', 'حيطة خرسانة'), pier: tr('Pier', 'ركيزة'), deck: tr('Deck', 'سطح الكوبري'), pylon: tr('Pylon', 'برج كوبري'), cable: tr('Stay cable', 'كابل'), rail: tr('Parapet', 'دروة'),
};

const SLAB = 0.2, BEAM_D = 0.5, BEAM_W = 0.3, DOOR_W = 0.9, DOOR_H = 2.1, EXT_T = 0.25, INT_T = 0.12;
const EPS = 1e-6;
const r3 = (n: number) => Math.round(n * 1000) / 1000;

type RoomSpec = [name: string, unit: string, x: number, z: number, w: number, d: number];
interface FloorSpec {
  name: string; h: number; rooms: RoomSpec[]; doors: [string, string][];
  gx: number[]; gz: number[]; col: number; omit?: [number, number][]; stair?: string; core?: string; slab?: [number, number, number, number];
}

function wallsFor(rooms: Room[]): Wall[] {
  type Edge = { axis: 'x' | 'z'; at: number; from: number; to: number; room: string };
  const edges: Edge[] = [];
  for (const r of rooms) {
    edges.push({ axis: 'x', at: r3(r.z), from: r.x, to: r.x + r.w, room: r.id });
    edges.push({ axis: 'x', at: r3(r.z + r.d), from: r.x, to: r.x + r.w, room: r.id });
    edges.push({ axis: 'z', at: r3(r.x), from: r.z, to: r.z + r.d, room: r.id });
    edges.push({ axis: 'z', at: r3(r.x + r.w), from: r.z, to: r.z + r.d, room: r.id });
  }
  const lines = new Map<string, Edge[]>();
  for (const e of edges) {
    const k = `${e.axis}|${e.at}`;
    lines.set(k, [...(lines.get(k) ?? []), e]);
  }
  const out: Wall[] = [];
  for (const list of lines.values()) {
    const cuts = [...new Set(list.flatMap((e) => [r3(e.from), r3(e.to)]))].sort((a, b) => a - b);
    let prev: Wall | null = null;
    for (let i = 0; i < cuts.length - 1; i++) {
      const a = cuts[i], b = cuts[i + 1], m = (a + b) / 2;
      const on = [...new Set(list.filter((e) => e.from < m && e.to > m).map((e) => e.room))].sort();
      if (!on.length) { prev = null; continue; }
      const ext = on.length === 1;
      if (prev && prev.to === a && prev.rooms.join() === on.join()) { prev.to = b; continue; }
      prev = { axis: list[0].axis, at: list[0].at, from: a, to: b, ext, rooms: on, t: ext ? EXT_T : INT_T };
      out.push(prev);
    }
  }
  return out;
}

/** Splits a wall around one opening and returns the solid boxes plus glazing. */
function wallBoxes(w: Wall, o: Opening | undefined, y: number, h: number) {
  const solid: { from: number; to: number; y0: number; y1: number }[] = [];
  const glass: { from: number; to: number; y0: number; y1: number }[] = [];
  if (!o) solid.push({ from: w.from, to: w.to, y0: y, y1: y + h });
  else {
    const sill = o.type === 'door' ? 0 : 0.9;
    const head = o.type === 'door' ? DOOR_H : Math.min(2.4, h - 0.3);
    if (o.from - w.from > EPS) solid.push({ from: w.from, to: o.from, y0: y, y1: y + h });
    if (w.to - o.to > EPS) solid.push({ from: o.to, to: w.to, y0: y, y1: y + h });
    solid.push({ from: o.from, to: o.to, y0: y + head, y1: y + h });
    if (sill) {
      solid.push({ from: o.from, to: o.to, y0: y, y1: y + sill });
      glass.push({ from: o.from, to: o.to, y0: y + sill, y1: y + head });
    }
  }
  return { solid, glass };
}

function assemble(id: string, name: string, type: string, summary: string, floors: FloorSpec[]): Building {
  const levels: Level[] = [];
  const els: El[] = [];
  let n = 0;
  const add = (kind: Kind, level: number, c: V3, s: V3, label: string, rooms?: string[], r?: V3) =>
    els.push({ id: `${id}-${kind[0]}${++n}`, kind, level, c, s, label, rooms, r });

  // Foundations sit under every ground-floor column.
  const f0 = floors[0];
  levels.push({ index: 0, name: tr('Foundations', 'الأساسات'), y: -1, h: 0.8, rooms: [], walls: [], openings: [], columns: [], beams: [] });
  const omitted = (f: FloorSpec, x: number, z: number) => f.omit?.some(([ox, oz]) => ox === x && oz === z);
  for (const x of f0.gx) for (const z of f0.gz) {
    if (omitted(f0, x, z)) continue;
    const p = Math.max(1.4, f0.col * 3.6);
    add('foundation', 0, [x, -0.7, z], [p, 0.6, p], tr(`Pad footing ${r3(p)} m`, `قاعدة ${r3(p)} م`));
  }

  let y = 0;
  floors.forEach((f, i) => {
    const L = i + 1;
    const rooms: Room[] = f.rooms.map(([nm, unit, x, z, w, d]) => ({ id: `${id}/${L}/${unit}/${nm}`, name: nm, unit, level: L, x, z, w, d }));
    const walls = wallsFor(rooms);
    const byKey = new Map(rooms.map((r) => [`${r.unit}:${r.name}`, r.id]));
    const openings: Opening[] = [];
    const wallOpening = new Map<Wall, Opening>();
    for (const [a, b] of f.doors) {
      const ia = byKey.get(a), ib = b === 'out' ? null : byKey.get(b);
      const cand = walls
        .filter((w) => (ib ? w.rooms.includes(ia!) && w.rooms.includes(ib) : w.ext && w.rooms[0] === ia))
        .sort((p, q) => q.to - q.from - (p.to - p.from))[0];
      if (!cand || cand.to - cand.from < DOOR_W + 0.1) continue;
      const m = (cand.from + cand.to) / 2;
      const o: Opening = { type: 'door', axis: cand.axis, at: cand.at, from: m - DOOR_W / 2, to: m + DOOR_W / 2, rooms: cand.rooms };
      openings.push(o); wallOpening.set(cand, o);
    }
    for (const w of walls) {
      const len = w.to - w.from;
      if (!w.ext || wallOpening.has(w) || len < 1.6) continue;
      const span = Math.min(len * 0.62, len - 0.8), m = (w.from + w.to) / 2;
      const o: Opening = { type: 'window', axis: w.axis, at: w.at, from: m - span / 2, to: m + span / 2, rooms: w.rooms };
      openings.push(o); wallOpening.set(w, o);
    }

    const x0 = Math.min(...rooms.map((r) => r.x)), x1 = Math.max(...rooms.map((r) => r.x + r.w));
    const z0 = Math.min(...rooms.map((r) => r.z)), z1 = Math.max(...rooms.map((r) => r.z + r.d));
    const [sx0, sz0, sx1, sz1] = f.slab ?? [x0, z0, x1, z1];
    add('slab', L, [(sx0 + sx1) / 2, y - SLAB / 2, (sz0 + sz1) / 2], [sx1 - sx0 + 0.3, SLAB, sz1 - sz0 + 0.3], tr(`Slab ${SLAB * 1000} mm`, `بلاطة ${SLAB * 1000} مم`));

    const clear = f.h - SLAB;
    for (const w of walls) {
      const isCore = f.core && w.rooms.some((r) => r === byKey.get(f.core!));
      const { solid, glass } = wallBoxes(w, wallOpening.get(w), y, clear);
      const put = (kind: Kind, b: { from: number; to: number; y0: number; y1: number }, t: number, label: string) => {
        const m = (b.from + b.to) / 2, len = b.to - b.from, cy = (b.y0 + b.y1) / 2, hh = b.y1 - b.y0;
        add(kind, L, w.axis === 'x' ? [m, cy, w.at] : [w.at, cy, m], w.axis === 'x' ? [len, hh, t] : [t, hh, len], label, w.rooms);
      };
      solid.forEach((b) => put(isCore ? 'core' : 'wall', b, w.t, isCore ? tr('Concrete core wall', 'حيطة خرسانة في قلب المبنى') : w.ext ? tr('External wall 250 mm', 'حيطة خارجية 250 مم') : tr('Partition 120 mm', 'قاطوع 120 مم')));
      glass.forEach((b) => put('glass', b, 0.05, tr('Window glazing', 'إزاز شباك')));
    }

    const columns: Level['columns'] = [];
    for (const x of f.gx) for (const z of f.gz) {
      if (omitted(f, x, z)) continue;
      columns.push({ x, z, s: f.col });
      add('column', L, [x, y + clear / 2, z], [f.col, clear, f.col], tr(`Column ${f.col * 1000} × ${f.col * 1000}`, `عمود ${f.col * 1000} × ${f.col * 1000} مم`));
    }
    const beams: Level['beams'] = [];
    const by = y + clear - (BEAM_D - SLAB) / 2;
    const has = (x: number, z: number) => columns.some((c) => c.x === x && c.z === z);
    const span = (list: number[], ok: (v: number) => boolean, fn: (a: number, b: number) => void) => {
      const on = list.filter(ok);
      for (let k = 0; k < on.length - 1; k++) fn(on[k], on[k + 1]);
    };
    for (const z of f.gz) span(f.gx, (x) => has(x, z), (a, b) => {
      beams.push({ axis: 'x', at: z, from: a, to: b });
      add('beam', L, [(a + b) / 2, by, z], [b - a - f.col, BEAM_D - SLAB, BEAM_W], tr(`Beam 300 × 500, ${r3(b - a)} m span`, `كمرة 300 × 500 مم، بحر ${r3(b - a)} م`));
    });
    for (const x of f.gx) span(f.gz, (z) => has(x, z), (a, b) => {
      beams.push({ axis: 'z', at: x, from: a, to: b });
      add('beam', L, [x, by, (a + b) / 2], [BEAM_W, BEAM_D - SLAB, b - a - f.col], tr(`Beam 300 × 500, ${r3(b - a)} m span`, `كمرة 300 × 500 مم، بحر ${r3(b - a)} م`));
    });

    const st = f.stair && rooms.find((r) => `${r.unit}:${r.name}` === f.stair);
    if (st) {
      const steps = Math.round(f.h / 0.17), half = Math.ceil(steps / 2), sw = Math.min(1.2, st.w / 2 - 0.25), run = Math.min(0.28, (st.d - 1.6) / half);
      for (let k = 0; k < steps; k++) {
        const up = k < half, j = up ? k : steps - 1 - k;
        const sx = st.x + st.w / 2 + (up ? -1 : 1) * (sw / 2 + 0.08);
        add('stair', L, [sx, y + ((k + 0.5) * f.h) / steps, st.z + 0.8 + j * run], [sw, f.h / steps, run], tr('Stair tread', 'درجة سلم'), [st.id]);
      }
    }
    levels.push({ index: L, name: f.name, y, h: f.h, rooms, walls, openings, columns, beams });
    y += f.h;
  });

  // Roof: slab and parapet, kept as its own level so it lifts off first.
  const top = floors[floors.length - 1], R = floors.length + 1;
  const rr = top.rooms, x0 = Math.min(...rr.map((r) => r[2])), x1 = Math.max(...rr.map((r) => r[2] + r[4]));
  const z0 = Math.min(...rr.map((r) => r[3])), z1 = Math.max(...rr.map((r) => r[3] + r[5]));
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0 + 0.3, d = z1 - z0 + 0.3;
  add('slab', R, [cx, y - SLAB / 2, cz], [w, SLAB, d], tr('Roof slab 200 mm', 'بلاطة السطح 200 مم'));
  add('rail', R, [cx, y + 0.45, z0 - 0.05], [w, 0.9, 0.15], tr('Parapet', 'دروة'));
  add('rail', R, [cx, y + 0.45, z1 + 0.05], [w, 0.9, 0.15], tr('Parapet', 'دروة'));
  add('rail', R, [x0 - 0.05, y + 0.45, cz], [0.15, 0.9, d], tr('Parapet', 'دروة'));
  add('rail', R, [x1 + 0.05, y + 0.45, cz], [0.15, 0.9, d], tr('Parapet', 'دروة'));
  levels.push({ index: R, name: tr('Roof', 'السطح'), y, h: 1, rooms: [], walls: [], openings: [], columns: [], beams: [] });

  return finish({ id, name, type, summary, levels, elements: els, floors: floors.map((_, i) => i + 1), grid: { x: f0.gx, z: f0.gz } });
}

function finish(b: Omit<Building, 'size' | 'center'>): Building {
  const lo: V3 = [1e9, 1e9, 1e9], hi: V3 = [-1e9, -1e9, -1e9];
  for (const e of b.elements) for (let a = 0; a < 3; a++) {
    const half = e.r ? Math.max(...e.s) / 2.8 : e.s[a] / 2;
    lo[a] = Math.min(lo[a], e.c[a] - half); hi[a] = Math.max(hi[a], e.c[a] + half);
  }
  return { ...b, size: [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]], center: [(hi[0] + lo[0]) / 2, (hi[1] + lo[1]) / 2, (hi[2] + lo[2]) / 2] };
}

// ── Sample projects ─────────────────────────────────────────────────────────

const mirror = (r: RoomSpec): RoomSpec => [r[0], tr('Unit B', 'شقة ب'), r3(-r[2] - r[4]), r[3], r[4], r[5]];

function terrace(): Building {
  const A: RoomSpec[] = [
    [tr('Living', 'الريسبشن'), tr('Unit A', 'شقة أ'), -11, -6, 5.4, 7], [tr('Kitchen', 'المطبخ'), tr('Unit A', 'شقة أ'), -5.6, -6, 3.6, 4.5], [tr('Hall', 'الصالة'), tr('Unit A', 'شقة أ'), -5.6, -1.5, 3.6, 1.8],
    [tr('Passage', 'الطرقة'), tr('Unit A', 'شقة أ'), -5.6, 0.3, 1.7, 2.7], [tr('Bathroom', 'الحمام'), tr('Unit A', 'شقة أ'), -3.9, 0.3, 1.9, 2.7],
    [tr('Main bedroom', 'الأوضة الرئيسية'), tr('Unit A', 'شقة أ'), -11, 1, 5.4, 5], [tr('Second bedroom', 'الأوضة التانية'), tr('Unit A', 'شقة أ'), -5.6, 3, 3.6, 3],
  ];
  const rooms: RoomSpec[] = [...A, ...A.map(mirror), [tr('Stair and lift', 'السلم والأسانسير'), tr('Common', 'مشترك'), -2, -6, 4, 12]];
  const pairs = [[tr('Hall', 'الصالة'), tr('Living', 'الريسبشن')], [tr('Hall', 'الصالة'), tr('Kitchen', 'المطبخ')], [tr('Hall', 'الصالة'), tr('Passage', 'الطرقة')], [tr('Passage', 'الطرقة'), tr('Bathroom', 'الحمام')], [tr('Passage', 'الطرقة'), tr('Main bedroom', 'الأوضة الرئيسية')], [tr('Passage', 'الطرقة'), tr('Second bedroom', 'الأوضة التانية')]];
  const doors: [string, string][] = [tr('Unit A', 'شقة أ'), tr('Unit B', 'شقة ب')].flatMap((u) => [
    ...pairs.map(([a, b]) => [`${u}:${a}`, `${u}:${b}`] as [string, string]), [tr(`${u}:Hall`, `${u}:الصالة`), tr('Common:Stair and lift', 'مشترك:السلم والأسانسير')] as [string, string],
  ]);
  const floor = (name: string, ground: boolean): FloorSpec => ({
    name, h: 3.2, rooms, doors: ground ? [...doors, [tr('Common:Stair and lift', 'مشترك:السلم والأسانسير'), 'out']] : doors,
    gx: [-11, -5.6, -2, 2, 5.6, 11], gz: [-6, 0, 6], col: 0.4, stair: tr('Common:Stair and lift', 'مشترك:السلم والأسانسير'), core: tr('Common:Stair and lift', 'مشترك:السلم والأسانسير'),
  });
  return assemble('nile-terrace', tr('Nile Terrace', 'عمارة النيل'), tr('Residential block', 'عمارة سكنية'), tr('Four floors, two apartments on each, one shared stair.', 'أربع أدوار، في كل دور شقتين، وسلم واحد للكل.'),
    [tr('Ground floor', 'الدور الأرضي'), tr('First floor', 'الدور الأول'), tr('Second floor', 'الدور التاني'), tr('Third floor', 'الدور التالت')].map((n, i) => floor(n, i === 0)));
}

function villa(): Building {
  return assemble('sahel-villa', tr('Sahel Villa', 'فيلا الساحل'), tr('Private house', 'بيت خاص'), tr('Two floors. The upper floor slides 3 m past the one below.', 'دورين، واللي فوق خارج 3 متر عن اللي تحته.'), [
    {
      name: tr('Ground floor', 'الدور الأرضي'), h: 3.6, gx: [-8, -2, 3, 8], gz: [-5, 0, 5], col: 0.35, stair: tr('House:Stair', 'البيت:السلم'),
      slab: [-8, -5, 11, 5],
      rooms: [[tr('Living', 'الريسبشن'), tr('House', 'البيت'), -8, -5, 8, 6], [tr('Dining', 'السفرة'), tr('House', 'البيت'), -8, 1, 5, 4], [tr('Kitchen', 'المطبخ'), tr('House', 'البيت'), -3, 1, 6, 4], [tr('Stair', 'السلم'), tr('House', 'البيت'), 0, -5, 3, 6], [tr('Guest suite', 'جناح الضيوف'), tr('House', 'البيت'), 3, -5, 5, 6], [tr('Guest bath', 'حمام الضيوف'), tr('House', 'البيت'), 3, 1, 5, 4]],
      doors: [[tr('House:Living', 'البيت:الريسبشن'), tr('House:Dining', 'البيت:السفرة')], [tr('House:Dining', 'البيت:السفرة'), tr('House:Kitchen', 'البيت:المطبخ')], [tr('House:Living', 'البيت:الريسبشن'), tr('House:Stair', 'البيت:السلم')], [tr('House:Stair', 'البيت:السلم'), tr('House:Guest suite', 'البيت:جناح الضيوف')], [tr('House:Guest suite', 'البيت:جناح الضيوف'), tr('House:Guest bath', 'البيت:حمام الضيوف')], [tr('House:Living', 'البيت:الريسبشن'), 'out']],
    },
    {
      name: tr('First floor', 'الدور الأول'), h: 3.4, gx: [-2, 3, 8], gz: [-5, 0, 5], col: 0.35, stair: tr('House:Stair', 'البيت:السلم'),
      rooms: [[tr('Family room', 'أوضة المعيشة'), tr('House', 'البيت'), -5, -5, 5, 10], [tr('Stair', 'السلم'), tr('House', 'البيت'), 0, -5, 3, 6], [tr('Bathroom', 'الحمام'), tr('House', 'البيت'), 0, 1, 3, 4], [tr('Main bedroom', 'الأوضة الرئيسية'), tr('House', 'البيت'), 3, -5, 8, 5.5], [tr('Second bedroom', 'الأوضة التانية'), tr('House', 'البيت'), 3, 0.5, 8, 4.5]],
      doors: [[tr('House:Family room', 'البيت:أوضة المعيشة'), tr('House:Stair', 'البيت:السلم')], [tr('House:Stair', 'البيت:السلم'), tr('House:Main bedroom', 'البيت:الأوضة الرئيسية')], [tr('House:Stair', 'البيت:السلم'), tr('House:Bathroom', 'البيت:الحمام')], [tr('House:Bathroom', 'البيت:الحمام'), tr('House:Second bedroom', 'البيت:الأوضة التانية')]],
    },
  ]);
}

function tower(): Building {
  const plate = (half: number, i: number): FloorSpec => {
    const c = 4, g = half;
    return {
      name: i === 0 ? tr('Lobby', 'المدخل') : tr(`Level ${i}`, `الدور ${i}`), h: i === 0 ? 5 : 3.8, col: i < 6 ? 0.8 : i < 12 ? 0.65 : 0.5,
      gx: [-g, -c, c, g], gz: [-g, -c, c, g], stair: tr('Core:Lift core', 'القلب:قلب الأسانسيرات'), core: tr('Core:Lift core', 'القلب:قلب الأسانسيرات'),
      rooms: [
        [tr('North wing', 'الجناح الشمالي'), tr('Office', 'المكاتب'), -g, -g, g + c, g - c], [tr('East wing', 'الجناح الشرقي'), tr('Office', 'المكاتب'), c, -g, g - c, g + c],
        [tr('South wing', 'الجناح الجنوبي'), tr('Office', 'المكاتب'), -c, c, g + c, g - c], [tr('West wing', 'الجناح الغربي'), tr('Office', 'المكاتب'), -g, -c, g - c, g + c], [tr('Lift core', 'قلب الأسانسيرات'), tr('Core', 'القلب'), -c, -c, 2 * c, 2 * c],
      ],
      doors: [[tr('Office:North wing', 'المكاتب:الجناح الشمالي'), tr('Core:Lift core', 'القلب:قلب الأسانسيرات')], [tr('Office:South wing', 'المكاتب:الجناح الجنوبي'), tr('Core:Lift core', 'القلب:قلب الأسانسيرات')], [tr('Office:North wing', 'المكاتب:الجناح الشمالي'), tr('Office:East wing', 'المكاتب:الجناح الشرقي')], [tr('Office:South wing', 'المكاتب:الجناح الجنوبي'), tr('Office:West wing', 'المكاتب:الجناح الغربي')], ...(i === 0 ? [[tr('Office:South wing', 'المكاتب:الجناح الجنوبي'), 'out'] as [string, string]] : [])],
    };
  };
  return assemble('metropolis-tower', tr('Metropolis Tower', 'برج متروبوليس'), tr('Office tower', 'برج إداري'), tr('Eighteen floors that step in twice around a concrete core.', '18 دور حوالين قلب خرسانة، والبرج بيضيق مرتين وهو طالع.'),
    Array.from({ length: 18 }, (_, i) => plate(i < 6 ? 12 : i < 12 ? 10.5 : 9, i)));
}

function school(): Building {
  const mk = (name: string, ground: boolean): FloorSpec => ({
    name, h: 3.8, gx: [-18, -12, -6, 0, 6, 12, 18], gz: [-7.5, -1.5, 1.5, 7.5], col: 0.45, stair: tr('Common:Stair', 'مشترك:السلم'),
    rooms: [
      [tr('Studio 1', 'استوديو 1'), tr('Teaching', 'التعليم'), -18, -7.5, 12, 6], [tr('Studio 2', 'استوديو 2'), tr('Teaching', 'التعليم'), -6, -7.5, 12, 6], [tr('Lab', 'المعمل'), tr('Teaching', 'التعليم'), 6, -7.5, 12, 6],
      [tr('Corridor', 'الممر'), tr('Common', 'مشترك'), -18, -1.5, 36, 3], [tr('Lecture room', 'المدرج'), tr('Teaching', 'التعليم'), -18, 1.5, 15, 6], [tr('Stair', 'السلم'), tr('Common', 'مشترك'), -3, 1.5, 4, 6], [tr('Staff room', 'أوضة الدكاترة'), tr('Staff', 'الإدارة'), 1, 1.5, 8, 6], [tr('Model workshop', 'ورشة الماكيتات'), tr('Teaching', 'التعليم'), 9, 1.5, 9, 6],
    ],
    doors: [
      [tr('Common:Corridor', 'مشترك:الممر'), tr('Teaching:Studio 1', 'التعليم:استوديو 1')], [tr('Common:Corridor', 'مشترك:الممر'), tr('Teaching:Studio 2', 'التعليم:استوديو 2')], [tr('Common:Corridor', 'مشترك:الممر'), tr('Teaching:Lab', 'التعليم:المعمل')], [tr('Common:Corridor', 'مشترك:الممر'), tr('Teaching:Lecture room', 'التعليم:المدرج')],
      [tr('Common:Corridor', 'مشترك:الممر'), tr('Common:Stair', 'مشترك:السلم')], [tr('Common:Corridor', 'مشترك:الممر'), tr('Staff:Staff room', 'الإدارة:أوضة الدكاترة')], [tr('Common:Corridor', 'مشترك:الممر'), tr('Teaching:Model workshop', 'التعليم:ورشة الماكيتات')], ...(ground ? [[tr('Common:Corridor', 'مشترك:الممر'), 'out'] as [string, string]] : []),
    ],
  });
  return assemble('engineering-faculty', tr('Engineering Faculty', 'كلية الهندسة'), tr('Teaching block', 'مبنى تعليمي'), tr('Three floors of studios and labs along one corridor.', 'تلات أدوار استوديوهات ومعامل على ممر واحد.'),
    [mk(tr('Ground floor', 'الدور الأرضي'), true), mk(tr('First floor', 'الدور الأول'), false), mk(tr('Second floor', 'الدور التاني'), false)]);
}

function bridge(): Building {
  const id = 'canal-crossing', els: El[] = [];
  let n = 0;
  const add = (kind: Kind, level: number, c: V3, s: V3, label: string, r?: V3) => els.push({ id: `${id}-${kind[0]}${++n}`, kind, level, c, s, label, r });
  for (const x of [-20, 20]) {
    add('foundation', 0, [x, -1, 0], [7, 2, 11], tr('Pile cap', 'هامة خوازيق'));
    for (const z of [-3.5, 3.5]) {
      add('pier', 1, [x, 4, z], [2.2, 8, 1.8], tr('Pier leg', 'رجل ركيزة'));
      add('pylon', 3, [x, 19, z], [1.6, 20.8, 1.3], tr('Pylon leg', 'رجل برج'));
    }
    add('pylon', 3, [x, 25, 0], [1.4, 1.2, 5.7], tr('Pylon cross-beam', 'كمرة ربط بين رجلين البرج'));
  }
  for (let i = 0; i < 20; i++) {
    const x = -38 + i * 4;
    add('deck', 2, [x, 8.3, 0], [3.94, 0.6, 10], tr('Deck segment 4 m', 'قطعة من السطح، 4 م'));
    for (const z of [-4.8, 4.8]) add('rail', 2, [x, 9.1, z], [3.94, 1, 0.12], tr('Edge barrier', 'سور جانبي'));
  }
  for (const px of [-20, 20]) for (const side of [-1, 1]) for (let k = 1; k <= 4; k++) for (const z of [-3.5, 3.5]) {
    const dx = side * (k * 4.4), y0 = 8.6, y1 = 14 + k * 3.6, len = Math.hypot(dx, y1 - y0);
    add('cable', 4, [px + dx / 2, (y0 + y1) / 2, z], [0.14, len, 0.14], tr(`Stay cable, ${len.toFixed(1)} m`, `كابل ${len.toFixed(1)} م`), [0, 0, Math.atan2(dx, y1 - y0)]);
  }
  const lv = (index: number, name: string, y: number, h: number): Level => ({ index, name, y, h, rooms: [], walls: [], openings: [], columns: [], beams: [] });
  return finish({
    id, name: tr('Canal Crossing', 'كوبري القناة'), type: tr('Cable-stayed bridge', 'كوبري معلق بكابلات'), summary: tr('An 80 m crossing on two pylons, split into its load path.', 'كوبري 80 متر على برجين، ومتقسم حسب مشوار الحمل.'),
    levels: [lv(0, tr('Pile caps', 'هامات الخوازيق'), -2, 2), lv(1, tr('Piers', 'الركايز'), 0, 8), lv(2, tr('Deck', 'سطح الكوبري'), 8, 1.6), lv(3, tr('Pylons', 'الأبراج'), 8.6, 21), lv(4, tr('Stay cables', 'الكابلات'), 8.6, 20)],
    elements: els, floors: [0, 1, 2, 3, 4], grid: { x: [-20, 20], z: [-3.5, 3.5] },
  });
}

const makers: Record<string, () => Building> = {
  'nile-terrace': terrace, 'sahel-villa': villa, 'metropolis-tower': tower, 'engineering-faculty': school, 'canal-crossing': bridge,
};
const cache = new Map<string, Building>();
export const BUILDING_IDS = Object.keys(makers);
export function getBuilding(id: string): Building {
  const key = makers[id] ? id : 'nile-terrace';
  if (!cache.has(key)) cache.set(key, makers[key]());
  return cache.get(key)!;
}
export const allBuildings = () => BUILDING_IDS.map(getBuilding);
export const hasRooms = (b: Building) => b.levels.some((l) => l.rooms.length > 0);
export const roomById = (b: Building, id: string | null) => (id ? b.levels.flatMap((l) => l.rooms).find((r) => r.id === id) ?? null : null);
