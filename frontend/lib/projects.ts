import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { del, get, set as put } from 'idb-keyval';
import { tr } from './lang';

export type Ext = '.glb' | '.gltf' | '.obj';
export interface Upload { id: string; name: string; ext: Ext; size: number; added: number; url?: string }
export interface Note { id: string; project: string; level: number; room: string | null; at: [number, number, number]; role: 'architect' | 'civil'; text: string; open: boolean; created: number }

interface State {
  current: string; uploads: Upload[]; notes: Note[];
  progress: Record<string, number>; signoff: Record<string, boolean>; dismissed: string[];
  open: (id: string) => void; addNote: (n: Omit<Note, 'id' | 'open' | 'created'>) => void; toggleNote: (id: string) => void; removeNote: (id: string) => void;
  setProgress: (project: string, level: number, v: number) => void; sign: (key: string) => void; dismiss: (id: string) => void;
}

const SEED: Note[] = [
  { id: 'seed-1', project: 'nile-terrace', level: 1, room: tr('nile-terrace/1/Unit A/Living', 'nile-terrace/1/شقة أ/الريسبشن'), at: [-8.3, 1.4, -2.5], role: 'architect', text: tr('Can the living room window grow to 4 m? The view is on this side.', 'ينفع شباك الريسبشن يبقى 4 متر؟ المنظر الحلو من الناحية دي.'), open: true, created: 1766500000000 },
  { id: 'seed-2', project: 'nile-terrace', level: 1, room: tr('nile-terrace/1/Unit A/Hall', 'nile-terrace/1/شقة أ/الصالة'), at: [-5.6, 1.4, 0], role: 'civil', text: tr('This column has to stay on the grid. Shift the door 100 mm toward the kitchen instead.', 'العمود ده لازم يفضل على المحور. نزّح الباب 100 مم ناحية المطبخ بداله.'), open: true, created: 1766503600000 },
  { id: 'seed-3', project: 'nile-terrace', level: 2, room: tr('nile-terrace/2/Common/Stair and lift', 'nile-terrace/2/مشترك/السلم والأسانسير'), at: [0, 4.6, 1], role: 'civil', text: tr('Core wall thickness checked for level 2.', 'راجعت تخانة حيطة الخرسانة للدور التاني.'), open: false, created: 1766507200000 },
];

const REFERENCE = tr('Reference house', 'بيت بتفاصيله');
export const useProjects = create<State>()(persist((set) => ({
  current: 'nile-terrace',
  uploads: [{ id: 'reference-house', name: REFERENCE, ext: '.glb', size: 2428412, added: 0, url: '/models/house.glb' }],
  notes: SEED, signoff: {}, dismissed: [],
  progress: { 'nile-terrace:0': 100, 'nile-terrace:1': 100, 'nile-terrace:2': 70, 'nile-terrace:3': 20 },
  open: (current) => set({ current }),
  addNote: (n) => set((s) => ({ notes: [{ ...n, id: `n${Date.now().toString(36)}`, open: true, created: Date.now() }, ...s.notes] })),
  toggleNote: (id) => set((s) => ({ notes: s.notes.map((n) => (n.id === id ? { ...n, open: !n.open } : n)) })),
  removeNote: (id) => set((s) => ({ notes: s.notes.filter((n) => n.id !== id) })),
  setProgress: (p, l, v) => set((s) => ({ progress: { ...s.progress, [`${p}:${l}`]: v } })),
  sign: (k) => set((s) => ({ signoff: { ...s.signoff, [k]: !s.signoff[k] } })),
  dismiss: (id) => set((s) => ({ dismissed: s.dismissed.includes(id) ? s.dismissed.filter((d) => d !== id) : [...s.dismissed, id] })),
}), {
  name: 'archtech-projects', skipHydration: true,
  // The sample notes and the sample upload follow the page language. Everything the visitor added stays as written.
  merge: (saved, now) => {
    const s = { ...now, ...(saved as Partial<State>) };
    return { ...s, notes: s.notes.map((n) => { const seed = SEED.find((q) => q.id === n.id); return seed ? { ...seed, open: n.open } : n; }), uploads: s.uploads.map((u) => (u.id === 'reference-house' ? { ...u, name: REFERENCE } : u)) };
  },
}));

export const extOf = (name: string): Ext | null => {
  const e = name.slice(name.lastIndexOf('.')).toLowerCase();
  return e === '.glb' || e === '.gltf' || e === '.obj' ? e : null;
};
export const MAX_MB = 150;

/** Stores the file in this browser and returns its project id, or an error to show. */
export async function addUpload(file: File): Promise<{ id: string } | { error: string }> {
  const ext = extOf(file.name);
  if (!ext) return { error: tr(`${file.name} is not a .glb, .gltf or .obj file.`, `الملف ${file.name} مش ‎.glb ولا ‎.gltf ولا ‎.obj.`) };
  if (file.size > MAX_MB * 1e6) return { error: tr(`${file.name} is over ${MAX_MB} MB. Export a lighter version and try again.`, `الملف ${file.name} أكبر من ${MAX_MB} ميجا. طلّع نسخة أخف وجرّب تاني.`) };
  // Open it once before saving, so a broken file never becomes a project.
  try { await (await import('@/components/three/ImportedModel')).parseModel(await file.arrayBuffer(), ext); }
  catch (e) { return { error: e instanceof Error ? e.message : tr('This file could not be read as a 3D model.', 'الملف ده مش راضي يتفتح كموديل 3D.') }; }
  const id = `up-${Date.now().toString(36)}`;
  try { await put(id, file); } catch { return { error: tr('This browser has no room left to store the model.', 'المتصفح مفيهوش مساحة يحفظ الموديل.') }; }
  useProjects.setState((s) => ({ uploads: [...s.uploads, { id, name: file.name.replace(/\.\w+$/, ''), ext, size: file.size, added: Date.now() }], current: id }));
  return { id };
}
export async function removeUpload(id: string) {
  await del(id);
  useProjects.setState((s) => ({ uploads: s.uploads.filter((u) => u.id !== id), current: s.current === id ? 'nile-terrace' : s.current }));
}
export async function uploadData(u: Upload): Promise<ArrayBuffer> {
  if (u.url) {
    const r = await fetch(u.url);
    if (!r.ok) throw new Error(tr(`The model file did not load (${r.status}).`, `ملف الموديل ما حمّلش (${r.status}).`));
    return r.arrayBuffer();
  }
  const f = await get<File>(u.id);
  if (!f) throw new Error(tr('This model is no longer stored in the browser. Upload it again.', 'الموديل ده مبقاش محفوظ في المتصفح. ارفعه تاني.'));
  return f.arrayBuffer();
}
