import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import type { V3 } from '@/lib/building';
import type { Ext } from '@/lib/projects';
import { useStage, type Stage } from '@/lib/stage';
import { usePalette } from './palette';
import { tr } from '@/lib/lang';

export const BANDS = 5;
export interface Imported { bands: THREE.Mesh[][]; size: V3; triangles: number; scale: number }

export async function parseModel(data: ArrayBuffer, ext: Ext): Promise<Imported> {
  let root: THREE.Object3D;
  if (ext === '.obj') root = new OBJLoader().parse(new TextDecoder().decode(data));
  else {
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    root = (await loader.parseAsync(data, '').catch((e: Error) => {
      if (/draco/i.test(e.message)) throw new Error(tr('This file uses Draco compression. Export it without Draco and upload it again.', 'الملف مضغوط بـ Draco. طلّعه من غير Draco وارفعه تاني.'));
      if (/fetch|load|buffer/i.test(e.message)) throw new Error(tr('This .gltf points to other files. Export it as a single .glb and upload that.', 'ملف الـ ‎.gltf ده معتمد على ملفات تانية. طلّعه ‎.glb واحد وارفعه.'));
      throw new Error(tr('This file could not be read as a 3D model.', 'الملف ده مش راضي يتفتح كموديل 3D.'));
    })).scene;
  }
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  if (box.isEmpty()) throw new Error(tr('This file has no 3D surfaces in it.', 'الملف ده مفيهوش أي أسطح 3D.'));
  const size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3());
  // Bring any unit system to a comfortable size, stand it on the ground, centre it.
  const scale = 22 / Math.max(size.x, size.y, size.z), H = size.y * scale;
  const m = new THREE.Matrix4().makeScale(scale, scale, scale).multiply(new THREE.Matrix4().makeTranslation(-mid.x, -box.min.y, -mid.z));
  const bands: THREE.Mesh[][] = Array.from({ length: BANDS }, () => []);
  let triangles = 0;
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const g = mesh.geometry.clone(), src = g.attributes.position;
    // Compressed files keep positions as integers. The transform below needs floats.
    const pos = new THREE.BufferAttribute(new Float32Array(src.count * 3), 3);
    for (let i = 0; i < src.count; i++) pos.setXYZ(i, src.getX(i), src.getY(i), src.getZ(i));
    g.setAttribute('position', pos);
    if (g.attributes.normal) {
      const s = g.attributes.normal, nor = new THREE.BufferAttribute(new Float32Array(s.count * 3), 3);
      for (let i = 0; i < s.count; i++) nor.setXYZ(i, s.getX(i), s.getY(i), s.getZ(i));
      g.setAttribute('normal', nor);
    }
    g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(m, mesh.matrixWorld));
    if (!g.attributes.normal) g.computeVertexNormals();
    const index = g.index, n = index ? index.count : pos.count, at = (i: number) => (index ? index.getX(i) : i);
    const lists: number[][] = Array.from({ length: BANDS }, () => []);
    for (let i = 0; i + 2 < n; i += 3) {
      const a = at(i), b = at(i + 1), c = at(i + 2), y = (pos.getY(a) + pos.getY(b) + pos.getY(c)) / 3;
      lists[Math.min(BANDS - 1, Math.max(0, Math.floor((y / Math.max(H, 1e-6)) * BANDS)))].push(a, b, c);
      triangles++;
    }
    lists.forEach((list, k) => {
      if (!list.length) return;
      const part = new THREE.BufferGeometry();
      for (const [name, attr] of Object.entries(g.attributes)) part.setAttribute(name, attr as THREE.BufferAttribute);
      part.setIndex(list);
      bands[k].push(new THREE.Mesh(part, mesh.material));
    });
  });
  if (!triangles) throw new Error(tr('This file has no 3D surfaces in it.', 'الملف ده مفيهوش أي أسطح 3D.'));
  return { bands, size: [size.x * scale, H, size.z * scale], triangles, scale };
}

const hologram = (color: string, plane: THREE.Plane, k: number) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, clipping: true, clippingPlanes: [plane],
  uniforms: { c: { value: new THREE.Color(color) }, k: { value: k } },
  vertexShader: `#include <clipping_planes_pars_vertex>
varying vec3 vN; varying vec3 vV; varying float vY;
void main() {
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  vN = normalize(normalMatrix * normal); vV = normalize(-mvPosition.xyz); vY = (modelMatrix * vec4(position, 1.0)).y;
  #include <clipping_planes_vertex>
  gl_Position = projectionMatrix * mvPosition;
}`,
  fragmentShader: `#include <clipping_planes_pars_fragment>
uniform vec3 c; uniform float k; varying vec3 vN; varying vec3 vV; varying float vY;
void main() {
  #include <clipping_planes_fragment>
  float rim = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 1.6);
  float scan = smoothstep(0.42, 0.5, abs(fract(vY * 4.0) - 0.5));
  gl_FragColor = vec4(c, (0.05 + rim * 0.5 + scan * 0.1) * k);
  #include <colorspace_fragment>
}`,
});

export default function ImportedModel({ model, stage, plane, lift }: { model: Imported; stage: Stage; plane: THREE.Plane; lift: { current: number } }) {
  const p = usePalette(), { look, level } = useStage(stage, (s) => s);
  const refs = useRef<(THREE.Group | null)[]>([]);
  const holo = useMemo(() => hologram(p.line, plane, 1), [p, plane]), faint = useMemo(() => hologram(p.line, plane, 0.15), [p, plane]);
  const own = useMemo(() => {
    const seen = new Map<THREE.Material, THREE.Material>();
    const fix = (m: THREE.Material) => {
      if (!seen.has(m)) { const c = m.clone(); c.clippingPlanes = [plane]; c.side = THREE.DoubleSide; seen.set(m, c); }
      return seen.get(m)!;
    };
    return model.bands.map((b) => b.map((m) => fix(Array.isArray(m.material) ? m.material[0] : m.material)));
  }, [model, plane]);
  const gap = (model.size[1] / BANDS) * 0.9;
  useFrame(() => refs.current.forEach((g, i) => { if (g) g.position.y = i * gap * lift.current; }));
  useEffect(() => { stage.wake(); }, [stage, model, look, level, p]);
  const click = (k: number) => (ev: ThreeEvent<MouseEvent>) => {
    if (ev.delta > 6 || plane.distanceToPoint(ev.point) < 0) return;
    ev.stopPropagation();
    const at: V3 = [ev.point.x, ev.point.y, ev.point.z], s = stage.get();
    if (s.measure) stage.set({ points: s.points.length >= 2 ? [at] : [...s.points, at] });
    else stage.set({ picked: { id: `band-${k}`, label: tr(`Section ${k + 1} of ${BANDS}`, `شريحة ${k + 1} من ${BANDS}`), kind: tr('Uploaded model', 'موديل مرفوع'), level: k + 1, size: null, rooms: [], at } });
  };
  return (
    <group>
      {model.bands.map((band, k) => (
        <group key={k} ref={(g) => { refs.current[k] = g; }} visible={level === null || k + 1 <= level} onClick={click(k)}>
          {band.map((m, i) => <mesh key={i} geometry={m.geometry} material={level !== null && level !== k + 1 ? faint : look === 'solid' ? own[k][i] : holo} />)}
        </group>
      ))}
    </group>
  );
}
