import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { KIND_LABEL, STRUCTURAL, roomById, type Building, type El, type V3 } from '@/lib/building';
import { useStage, type Stage } from '@/lib/stage';
import { usePalette } from './palette';

type Group = 'civil' | 'arch' | 'glass';
const groupOf = (e: El): Group => (e.kind === 'glass' ? 'glass' : STRUCTURAL.includes(e.kind) ? 'civil' : 'arch');

const FACES = [
  [[1, -1, -1], [1, 1, -1], [1, 1, 1], [1, -1, 1], [1, 0, 0]], [[-1, -1, 1], [-1, 1, 1], [-1, 1, -1], [-1, -1, -1], [-1, 0, 0]],
  [[-1, 1, -1], [-1, 1, 1], [1, 1, 1], [1, 1, -1], [0, 1, 0]], [[-1, -1, 1], [-1, -1, -1], [1, -1, -1], [1, -1, 1], [0, -1, 0]],
  [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1], [0, 0, 1]], [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1], [0, 0, -1]],
];
const EDGES = [[0, 1], [1, 3], [3, 2], [2, 0], [4, 5], [5, 7], [7, 6], [6, 4], [0, 4], [1, 5], [2, 6], [3, 7]];

/** All boxes of one level and group in a single mesh. Triangle order maps back to the element. */
function pack(els: El[]) {
  const pos: number[] = [], nor: number[] = [], idx: number[] = [], line: number[] = [];
  const v = new THREE.Vector3(), q = new THREE.Quaternion(), e3 = new THREE.Euler();
  for (const e of els) {
    q.setFromEuler(e.r ? e3.set(-e.r[0], -e.r[1], -e.r[2]) : e3.set(0, 0, 0));
    const put = (x: number, y: number, z: number, to: number[]) => {
      v.set((x * e.s[0]) / 2, (y * e.s[1]) / 2, (z * e.s[2]) / 2).applyQuaternion(q);
      to.push(v.x + e.c[0], v.y + e.c[1], v.z + e.c[2]);
    };
    for (const f of FACES) {
      const b = pos.length / 3;
      for (let i = 0; i < 4; i++) { put(f[i][0], f[i][1], f[i][2], pos); v.set(f[4][0], f[4][1], f[4][2]).applyQuaternion(q); nor.push(v.x, v.y, v.z); }
      idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    const corner = (i: number) => put(i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1, line);
    for (const [a, b] of EDGES) { corner(a); corner(b); }
  }
  const mesh = new THREE.BufferGeometry();
  mesh.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  mesh.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  mesh.setIndex(idx);
  const lines = new THREE.BufferGeometry();
  lines.setAttribute('position', new THREE.Float32BufferAttribute(line, 3));
  return { mesh, lines };
}

export const liftGap = (b: Building) => Math.max(1.4, Math.min(3.4, (b.size[1] * 1.5) / b.levels.length));

interface Props { building: Building; stage: Stage; plane: THREE.Plane; hotRoom?: string | null; lift: { current: number } }

export default function BuildingMesh({ building, stage, plane, hotRoom, lift }: Props) {
  const p = usePalette();
  const { level, room, look, layers } = useStage(stage, (s) => s);
  const refs = useRef<(THREE.Group | null)[]>([]);
  const parts = useMemo(() => building.levels.map((l) => {
    const els = building.elements.filter((e) => e.level === l.index);
    return (['civil', 'arch', 'glass'] as Group[]).map((g) => {
      const set = els.filter((e) => groupOf(e) === g);
      return set.length ? { g, els: set, ...pack(set) } : null;
    }).filter((x): x is NonNullable<typeof x> => !!x);
  }), [building]);

  const gap = liftGap(building), ghost = 0.11 * Math.min(1, Math.sqrt(500 / building.elements.length));
  useFrame(() => refs.current.forEach((g, i) => { if (g) g.position.y = i * gap * lift.current; }));

  const click = (els: El[], level: number) => (ev: ThreeEvent<MouseEvent>) => {
    if (ev.delta > 6 || ev.faceIndex == null) return;
    // Rays ignore clipping, so skip anything above the cut and let the ray go on.
    if (plane.distanceToPoint(ev.point) < 0) return;
    ev.stopPropagation();
    const e = els[Math.floor(ev.faceIndex / 2 / 6)], at: V3 = [ev.point.x, ev.point.y, ev.point.z], s = stage.get();
    if (s.measure) stage.set({ points: s.points.length >= 2 ? [at] : [...s.points, at] });
    else stage.set({ picked: { id: e.id, label: e.label, kind: KIND_LABEL[e.kind], level, size: e.s, rooms: e.rooms ?? [], at } });
  };

  const hot = roomById(building, hotRoom ?? room);
  const hotIndex = hot ? building.levels.findIndex((l) => l.index === hot.level) : -1;
  return (
    <group>
      {building.levels.map((l, i) => (
        // Above the chosen floor is hidden; below stays as a faint base.
        <group key={l.index} ref={(g) => { refs.current[i] = g; }} visible={level === null || l.index <= level}>
          {parts[i].map((x) => {
            const off = (layers === 'architect' && x.g === 'civil') || (layers === 'civil' && x.g !== 'civil');
            const live = (level === null || level === l.index) && !off, solid = look === 'solid';
            const tint = layers === 'all' ? null : x.g === 'civil' ? p.civil : p.arch;
            const color = solid ? (x.g === 'glass' ? p.glass : x.g === 'civil' ? (layers === 'civil' ? p.civil : p.concrete) : p.wall) : tint ?? (x.g === 'glass' ? p.glass : p.fill);
            const fill = !live ? (solid ? 0.05 : 0.015) : solid ? (x.g === 'glass' ? 0.32 : 1) : x.g === 'glass' ? 0.14 : x.g === 'civil' ? 0.34 : 0.2;
            const opaque = fill === 1, edge = live ? (solid ? 0.28 : x.g === 'glass' ? 0.4 : x.g === 'civil' ? 0.9 : 0.6) : 0.08;
            // Hologram: write depth first, so near lines read clearly and hidden ones stay as a trace.
            const veil = live && !solid && x.g !== 'glass';
            return (
              <group key={x.g}>
                {veil && <mesh geometry={x.mesh} renderOrder={-1} raycast={() => null}><meshBasicMaterial colorWrite={false} polygonOffset polygonOffsetFactor={1} polygonOffsetUnits={1} clippingPlanes={[plane]} /></mesh>}
                {veil && <lineSegments geometry={x.lines} renderOrder={2} raycast={() => null}><lineBasicMaterial color={tint ?? p.line} transparent opacity={ghost} depthTest={false} depthWrite={false} clippingPlanes={[plane]} /></lineSegments>}
                <mesh geometry={x.mesh} onClick={live ? click(x.els, l.index) : undefined} renderOrder={opaque ? 0 : 1}>
                  <meshLambertMaterial key={`${solid}${opaque}`} color={color} transparent={!opaque} opacity={fill} depthWrite={opaque} side={opaque ? THREE.DoubleSide : THREE.FrontSide} polygonOffset polygonOffsetFactor={1} polygonOffsetUnits={1} clippingPlanes={[plane]} />
                </mesh>
                <lineSegments geometry={x.lines} renderOrder={2} raycast={() => null}>
                  <lineBasicMaterial color={solid ? p.bg : tint ?? p.line} transparent opacity={edge} depthWrite={false} clippingPlanes={[plane]} />
                </lineSegments>
              </group>
            );
          })}
        </group>
      ))}
      {hot && <RoomGlow box={[hot.x + hot.w / 2, building.levels[hotIndex].y + building.levels[hotIndex].h / 2 - 0.1, hot.z + hot.d / 2, hot.w - 0.3, building.levels[hotIndex].h - 0.35, hot.d - 0.3]} color={p.hot} offset={hotIndex * gap} lift={lift} />}
    </group>
  );
}

function RoomGlow({ box: [x, y, z, w, h, d], color, offset, lift }: { box: number[]; color: string; offset: number; lift: { current: number } }) {
  const ref = useRef<THREE.Group>(null);
  const edges = useMemo(() => new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, d)), [w, h, d]);
  useFrame(() => { if (ref.current) ref.current.position.y = offset * lift.current; });
  return (
    <group ref={ref}>
      <group position={[x, y, z]}>
        <mesh raycast={() => null} renderOrder={3}><boxGeometry args={[w, h, d]} /><meshBasicMaterial color={color} transparent opacity={0.22} depthWrite={false} /></mesh>
        <lineSegments geometry={edges} raycast={() => null} renderOrder={4}><lineBasicMaterial color={color} transparent opacity={0.95} depthTest={false} /></lineSegments>
      </group>
    </group>
  );
}
