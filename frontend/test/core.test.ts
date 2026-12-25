import { describe, expect, it } from 'vitest';
import { classify, toCommand } from '@/lib/gesture/classify';
import { POSES, blend, placeHand } from '@/lib/gesture/poses';
import { Processor, Stabilizer } from '@/lib/gesture/processor';
import { allBuildings, getBuilding } from '@/lib/building';
import { cuttingPlan, findClashes, programme, takeoff } from '@/lib/analysis';

describe('gesture classifier', () => {
  for (const [name, pose] of Object.entries(POSES)) for (const flip of [false, true])
    it(`reads ${name}${flip ? ' (other hand)' : ''}`, () => expect(classify(placeHand(pose, 0.5, 0.5, 0.17, flip))).toBe(name));
  it('is unaffected by distance from the camera', () => {
    for (const s of [0.08, 0.3]) expect(classify(placeHand(POSES.PINCH, 0.4, 0.6, s))).toBe('PINCH');
  });
  it('gives floor 1 its own command (palm plus one finger)', () => {
    expect(toCommand(['PALM', 'INDEX'])).toBe('FLOOR_1');
    expect(toCommand(['PALM', 'PALM'])).toBe('EXIT');
    expect(toCommand(['PINCH', 'PINCH'])).toBe('SPREAD');
  });
});

describe('stabiliser', () => {
  it('needs six matching frames', () => {
    const s = new Stabilizer(6);
    for (let i = 0; i < 5; i++) expect(s.push('ORBIT')).toBe('NONE');
    expect(s.push('ORBIT')).toBe('ORBIT');
  });
  it('ignores a one-frame flicker', () => {
    const s = new Stabilizer(6);
    for (let i = 0; i < 6; i++) s.push('ORBIT');
    s.push('ZOOM');
    expect(s.push('ORBIT')).toBe('ORBIT');
  });
  it('never emits an unrelated command between palm and fist', () => {
    const p = new Processor(), seen = new Set<string>();
    for (let i = 0; i < 40; i++) seen.add(p.push([{ label: 'R', landmarks: placeHand(blend(POSES.PALM, POSES.FIST, Math.min(1, Math.max(0, (i - 12) / 6))), 0.5, 0.5) }], i * 33).command);
    expect([...seen]).toEqual(['NONE', 'ORBIT', 'EXPLODE']);
  });
});

describe('building model', () => {
  it('has the same room area inside as the footprint of Nile Terrace', () => {
    const l = getBuilding('nile-terrace').levels[1];
    expect(l.rooms.reduce((t, r) => t + r.w * r.d, 0)).toBeCloseTo(22 * 12, 5);
  });
  it('keeps every door between the two rooms it names', () => {
    for (const b of allBuildings()) for (const l of b.levels) for (const o of l.openings) {
      expect(o.to).toBeGreaterThan(o.from);
      expect(l.walls.some((w) => w.axis === o.axis && w.at === o.at && w.from <= o.from && w.to >= o.to)).toBe(true);
    }
  });
  it('gives every element a unique id and a positive size', () => {
    for (const b of allBuildings()) {
      expect(new Set(b.elements.map((e) => e.id)).size).toBe(b.elements.length);
      for (const e of b.elements) for (const s of e.s) expect(s).toBeGreaterThan(0);
    }
  });
  it('measures slab concrete from its real size', () => {
    const row = takeoff(getBuilding('nile-terrace'), { level: 1 }).rows.find((r) => r.kind === 'slab')!;
    expect(row.concrete).toBeCloseTo(22.3 * 12.3 * 0.2, 5);
  });
  it('mixing bar lengths never wastes more than cutting each separately', () => {
    for (const b of allBuildings()) { const c = cuttingPlan(b); if (c) expect(c.mixed.waste).toBeLessThanOrEqual(c.separate.waste + 1e-9); }
  });
  it('finds the columns that stand in the hall doors', () => {
    const doors = findClashes(getBuilding('nile-terrace')).filter((c) => c.severity === 'high');
    expect(doors.length).toBeGreaterThan(0);
  });
  it('produces a programme', () => { for (const b of allBuildings()) expect(programme(b).days).toBeGreaterThan(5); });
});
