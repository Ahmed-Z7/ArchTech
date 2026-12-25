import { Html, Line } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import * as THREE from 'three';
import type { Building, V3 } from '@/lib/building';
import { driveStage, type HandSource } from '@/lib/gesture/drive';
import { metres, useSettings } from '@/lib/settings';
import { useStage, type Stage } from '@/lib/stage';
import { TAP_ID, tapAt } from '@/lib/tap';
import BuildingMesh, { liftGap } from './BuildingMesh';
import ImportedModel, { BANDS, type Imported } from './ImportedModel';
import { usePalette } from './palette';
import { tr } from '@/lib/lang';

export interface StageCanvasProps {
  stage: Stage; building?: Building | null; model?: Imported | null; hotRoom?: string | null;
  gestures?: boolean; source?: HandSource; label: string; children?: ReactNode; className?: string;
  /** How much of the canvas the model fills, and where its centre sits (-1 to 1). */
  fill?: number; offset?: [number, number]; wheel?: boolean; still?: boolean;
}
const reduced = () => !useSettings.getState().motion || matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Camera rig. Everything eases toward the stage goal, then the loop goes to sleep. */
function Rig({ stage, building, model, plane, lift, fill, offset }: { stage: Stage; building?: Building | null; model?: Imported | null; plane: THREE.Plane; lift: { current: number }; fill: number; offset: [number, number] }) {
  const { camera, size, invalidate, gl } = useThree();
  const now = useRef({ x: 0, y: 6, z: 0, r: 20, cut: 1, set: false });
  const [ox, oy] = offset;

  useEffect(() => { stage.wake = invalidate; invalidate(); return () => { stage.wake = () => {}; }; }, [stage, invalidate]);
  useEffect(() => { invalidate(); }, [invalidate, building, model, size, fill, ox, oy]);
  useEffect(() => {
    stage.pickAt = (x, y) => {
      const el = gl.domElement, r = el.getBoundingClientRect();
      if (x < r.left || x > r.right || y < r.top || y > r.bottom) return;
      tapAt(x, y);
    };
    return () => { stage.pickAt = () => {}; };
  }, [stage, gl]);

  useFrame((_, raw) => {
    const dt = Math.min(raw, 0.05), s = stage.get(), n = now.current, quick = reduced(), k = quick ? 1 : 1 - Math.exp(-dt * 7);
    let busy = false;
    const go = (a: number, b: number) => { if (Math.abs(b - a) < 1e-4) return b; busy = true; return a + (b - a) * k; };
    if (s.spin && !quick) { stage.goal.yaw += dt * 0.12; busy = true; }
    lift.current = go(lift.current, s.explode);

    // What to frame: the whole model, one floor or one room.
    let c: V3 = [0, 5, 0], r = 14, bottom = 0, height = 10;
    if (building) {
      const l = s.level === null ? null : building.levels.find((q) => q.index === s.level), room = s.room && l ? l.rooms.find((q) => q.id === s.room) : null;
      const up = (building.levels.length - 1) * liftGap(building) * lift.current;
      bottom = building.center[1] - building.size[1] / 2; height = building.size[1] + up;
      if (room && l) { c = [room.x + room.w / 2, l.y + 1.2, room.z + room.d / 2]; r = Math.hypot(room.w, room.d, 3) * 0.95; }
      else if (l) { c = [building.center[0], l.y + l.h / 2, building.center[2]]; r = Math.hypot(building.size[0], building.size[2], l.h) / 2; }
      else { c = [building.center[0], building.center[1] + up / 2, building.center[2]]; r = Math.hypot(building.size[0], height, building.size[2]) / 2; }
    } else if (model) {
      height = model.size[1] * (1 + ((BANDS - 1) * 0.9 * lift.current) / BANDS);
      c = [0, s.level === null ? height / 2 : ((s.level - 0.5) * model.size[1]) / BANDS, 0]; r = Math.hypot(model.size[0], height, model.size[2]) / 2;
    }
    if (!n.set) { n.x = c[0]; n.y = c[1]; n.z = c[2]; n.r = r; n.set = true; }
    n.x = go(n.x, c[0]); n.y = go(n.y, c[1]); n.z = go(n.z, c[2]); n.r = go(n.r, r); n.cut = go(n.cut, s.cut);
    const cur = stage.cur, goal = stage.goal;
    cur.yaw = go(cur.yaw, goal.yaw); cur.pitch = go(cur.pitch, goal.pitch); cur.zoom = go(cur.zoom, goal.zoom);
    plane.constant = n.cut >= 0.999 ? 1e6 : bottom + height * n.cut;

    const cam = camera as THREE.PerspectiveCamera, aspect = size.width / Math.max(1, size.height);
    const d = n.r / (Math.sin((cam.fov * Math.PI) / 360) * Math.min(1, aspect) * fill) / cur.zoom;
    cam.position.set(n.x + Math.sin(cur.yaw) * Math.cos(cur.pitch) * d, n.y + Math.sin(cur.pitch) * d, n.z + Math.cos(cur.yaw) * Math.cos(cur.pitch) * d);
    cam.lookAt(n.x, n.y, n.z);
    cam.near = Math.max(0.05, d - n.r * 6); cam.far = d + n.r * 14 + 60;
    cam.setViewOffset(size.width, size.height, (-ox * size.width) / 2, (oy * size.height) / 2, size.width, size.height);
    if (busy) invalidate();
  });
  return null;
}

function Ground({ span, y }: { span: number; y: number }) {
  const p = usePalette(), cell = span > 60 ? 5 : span > 25 ? 2 : 1, half = Math.ceil((span * 1.15) / cell) * cell;
  const geo = useMemo(() => {
    // Lines are cut into short pieces so the grid can fade out toward its edge.
    const pts: number[] = [], col: number[] = [], c = new THREE.Color(p.grid), top = p.film ? 0.5 : 0.36, piece = half / 9;
    const put = (x: number, z: number) => { pts.push(x, 0, z); col.push(c.r, c.g, c.b, top * Math.max(0, 1 - Math.hypot(x, z) / half) ** 0.8); };
    for (let v = -half; v <= half; v += cell) for (let i = -9; i < 9; i++) { put(v, i * piece); put(v, (i + 1) * piece); put(i * piece, v); put((i + 1) * piece, v); }
    return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)).setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  }, [half, cell, p]);
  return <lineSegments geometry={geo} position={[0, y, 0]} raycast={() => null}><lineBasicMaterial vertexColors transparent depthWrite={false} /></lineSegments>;
}

function Measure({ stage, scale }: { stage: Stage; scale: number }) {
  const points = useStage(stage, (s) => s.points), units = useSettings((s) => s.units), p = usePalette();
  if (!points.length) return null;
  const [a, b] = points, len = b ? Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / scale : 0;
  return (
    <group>
      {points.map((q, i) => <mesh key={i} position={q} renderOrder={9} raycast={() => null}><sphereGeometry args={[0.12, 12, 12]} /><meshBasicMaterial color={p.hot} depthTest={false} transparent /></mesh>)}
      {b && <Line points={[a, b]} color={p.hot} lineWidth={2} depthTest={false} renderOrder={9} raycast={() => null} />}
      {b && <Html position={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]} center zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}><span className="whitespace-nowrap rounded bg-trace px-2 py-0.5 text-sm font-semibold text-onaccent">{metres(len, units)}</span></Html>}
    </group>
  );
}

function Pointer({ stage, wheel }: { stage: Stage; wheel: boolean }) {
  const el = useThree((s) => s.gl.domElement);
  useEffect(() => {
    const at = new Map<number, { x: number; y: number }>();
    let gap = 0;
    const down = (e: PointerEvent) => { if (e.pointerId === TAP_ID) return; at.set(e.pointerId, { x: e.clientX, y: e.clientY }); gap = 0; stage.cancel(); };
    const move = (e: PointerEvent) => {
      const was = at.get(e.pointerId);
      if (!was) return;
      at.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (at.size === 2) {
        const [p, q] = [...at.values()], g = Math.hypot(p.x - q.x, p.y - q.y);
        if (gap) stage.zoomBy(g / gap);
        gap = g;
      } else stage.orbit(-(e.clientX - was.x) * 0.008, (e.clientY - was.y) * 0.006);
    };
    const up = (e: PointerEvent) => { at.delete(e.pointerId); gap = 0; };
    const roll = (e: WheelEvent) => { e.preventDefault(); stage.zoomBy(Math.exp(-e.deltaY * 0.0012)); };
    el.style.touchAction = wheel ? 'none' : 'pan-y';
    el.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    if (wheel) el.addEventListener('wheel', roll, { passive: false });
    return () => {
      el.removeEventListener('pointerdown', down); el.removeEventListener('wheel', roll);
      window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
    };
  }, [el, stage, wheel]);
  return null;
}

class Guard extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <NoGL /> : this.props.children; }
}
const canWebGL = () => {
  try { const g = document.createElement('canvas').getContext('webgl2'); g?.getExtension('WEBGL_lose_context')?.loseContext(); return !!g; } catch { return false; }
};
const NoGL = () => <div className="grid h-full place-items-center p-6 text-center"><p className="max-w-sm">{tr("3D could not start in this browser. Turn on hardware acceleration in the browser settings, then reload the page.", "الـ 3D مش راضي يشتغل في المتصفح ده. شغّل Hardware acceleration من إعدادات المتصفح وافتح الصفحة تاني.")}</p></div>;

export default function StageCanvas({ stage, building, model, hotRoom, gestures = true, source, label, children, className = '', fill = 0.95, offset = [0, 0], wheel = true, still = false }: StageCanvasProps) {
  const p = usePalette(), dpr = useSettings((s) => s.dpr);
  const box = useRef<HTMLDivElement>(null), lift = useRef(0);
  const plane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, -1, 0), 1e6), []);
  const [gl] = useState(canWebGL);
  const floors = (building ? building.floors : model ? [1, 2, 3, 4, 5] : []).join();
  useEffect(() => {
    if (!gestures) return;
    return driveStage(stage, { floors: floors ? floors.split(',').map(Number) : [], source, viewport: () => box.current?.getBoundingClientRect() ?? null });
  }, [stage, gestures, floors, source]);
  useEffect(() => () => stage.cancel(), [stage]);

  const onKey = (e: React.KeyboardEvent) => {
    const map: Record<string, () => void> = {
      ArrowLeft: () => stage.orbit(-0.14, 0), ArrowRight: () => stage.orbit(0.14, 0), ArrowUp: () => stage.orbit(0, 0.14), ArrowDown: () => stage.orbit(0, -0.14),
      '+': () => stage.zoomBy(1.15), '=': () => stage.zoomBy(1.15), '-': () => stage.zoomBy(1 / 1.15), Home: () => stage.home(),
    };
    if (!still && map[e.key]) { e.preventDefault(); map[e.key](); }
  };
  if (!gl) return <div className={className}><NoGL /></div>;
  const span = building ? Math.max(building.size[0], building.size[2]) : model ? Math.max(model.size[0], model.size[2]) : 24;
  const base = building ? Math.min(0, building.center[1] - building.size[1] / 2) : 0;
  return (
    <div ref={box} className={`relative ${className}`} tabIndex={still ? -1 : 0} onKeyDown={onKey} role={still ? 'img' : 'application'} aria-label={still ? label : tr(`${label}. Arrow keys turn the model, plus and minus zoom, Home resets.`, `${label}. الأسهم بتلف الموديل، وزائد وناقص للزووم، وHome بيرجّعه لأوله.`)}>
      <Guard>
        <Canvas frameloop="demand" dpr={[1, dpr]} camera={{ fov: 32 }} gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }} onCreated={({ gl: r }) => { r.localClippingEnabled = true; }} onPointerMissed={() => { if (stage.get().picked) stage.set({ picked: null }); }} style={{ position: 'absolute', inset: 0 }}>
          <hemisphereLight args={[p.film ? '#ffffff' : '#e4edff', p.film ? '#aab9dd' : '#3a5099', 2.1]} />
          <directionalLight position={[18, 30, 12]} intensity={1.7} />
          <Rig stage={stage} building={building} model={model} plane={plane} lift={lift} fill={fill} offset={offset} />
          {!still && <Pointer stage={stage} wheel={wheel} />}
          <Ground span={span} y={base - 0.02} />
          {building && <BuildingMesh key={building.id} building={building} stage={stage} plane={plane} hotRoom={hotRoom} lift={lift} />}
          {model && <ImportedModel model={model} stage={stage} plane={plane} lift={lift} />}
          <Measure stage={stage} scale={model?.scale ?? 1} />
          {children}
        </Canvas>
      </Guard>
    </div>
  );
}
