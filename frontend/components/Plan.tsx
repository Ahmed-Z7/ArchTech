import { useMemo } from 'react';
import type { Building, Opening, Wall } from '@/lib/building';
import { metres, useSettings } from '@/lib/settings';
import type { Layers } from '@/lib/stage';
import { tr } from '@/lib/lang';

interface Props {
  building: Building; level: number; layers?: Layers; hot?: string | null; onHover?: (id: string | null) => void; onPick?: (id: string) => void;
  dims?: boolean; names?: boolean; className?: string; draw?: boolean; children?: React.ReactNode;
}
const LETTERS = 'ABCDEFGHJK';

/** A floor plan drawn from the model, with the usual conventions: cut walls, door swings, grid bubbles, dimension strings. */
export default function Plan({ building, level, layers = 'all', hot, onHover, onPick, dims = true, names = true, className = '', draw = false, children }: Props) {
  const units = useSettings((s) => s.units), l = building.levels.find((q) => q.index === level) ?? building.levels[1];
  const { x0, x1, z0, z1 } = useMemo(() => ({
    x0: Math.min(...l.rooms.map((r) => r.x)), x1: Math.max(...l.rooms.map((r) => r.x + r.w)), z0: Math.min(...l.rooms.map((r) => r.z)), z1: Math.max(...l.rooms.map((r) => r.z + r.d)),
  }), [l]);
  const u = Math.max(x1 - x0, (z1 - z0) * 1.4) / 100, pad = dims ? 13 * u : 1.2; // u: one hundredth of the sheet
  const treads = useMemo(() => building.elements.filter((e) => e.level === l.index && e.kind === 'stair'), [building, l]);
  const arch = layers !== 'civil', civil = layers !== 'architect';
  const gx = [...new Set(l.columns.map((c) => c.x))].sort((a, b) => a - b), gz = [...new Set(l.columns.map((c) => c.z))].sort((a, b) => a - b);
  const line = draw ? { pathLength: 1, className: 'draw' } : {};
  const opening = (w: Wall): Opening | undefined => l.openings.find((o) => o.axis === w.axis && o.at === w.at && o.from >= w.from - 0.01 && o.to <= w.to + 0.01);
  const rect = (axis: 'x' | 'z', at: number, a: number, b: number, t: number) => (axis === 'x' ? { x: a, y: at - t / 2, width: b - a, height: t } : { x: at - t / 2, y: a, width: t, height: b - a });
  const string = (list: number[], axis: 'x' | 'z') => list.slice(1).map((b, i) => {
    const a = list[i], m = (a + b) / 2, at = (axis === 'x' ? z0 : x0) - 5.4 * u, tick = 0.9 * u;
    const P = (v: number, o: number) => (axis === 'x' ? `${v} ${at + o}` : `${at + o} ${v}`);
    return (
      <g key={`${axis}${i}`}>
        <path d={`M${P(a, 0)}L${P(b, 0)}`} strokeWidth={0.16 * u} {...line} />
        {[a, b].map((v) => <path key={v} d={axis === 'x' ? `M${v - tick / 2} ${at + tick / 2}L${v + tick / 2} ${at - tick / 2}` : `M${at - tick / 2} ${v + tick / 2}L${at + tick / 2} ${v - tick / 2}`} strokeWidth={0.28 * u} />)}
        {b - a > 1.2 && <text stroke="none" fill="currentColor" fontSize={1.75 * u} textAnchor="middle" transform={axis === 'x' ? `translate(${m} ${at - 0.8 * u})` : `translate(${at - 0.8 * u} ${m}) rotate(-90)`}>{metres(b - a, units, 1).replace(tr(' m', ' م'), '')}</text>}
      </g>
    );
  });
  return (
    <svg viewBox={`${x0 - pad} ${z0 - pad} ${x1 - x0 + pad + (dims ? 3 * u : 1.2)} ${z1 - z0 + pad + (dims ? 3 * u : 1.2)}`} className={className} role="img" aria-label={tr(`Floor plan, ${building.name}, ${l.name}`, `مسقط أفقي، ${building.name}، ${l.name}`)}>
      {l.rooms.map((r) => (
        <rect key={r.id} x={r.x} y={r.z} width={r.w} height={r.d} fill={hot === r.id ? 'rgb(var(--trace))' : 'rgb(var(--holo))'} fillOpacity={hot === r.id ? 0.34 : 0.04} className={onPick ? 'cursor-pointer transition-[fill-opacity]' : ''}
          onPointerEnter={() => onHover?.(r.id)} onPointerLeave={() => onHover?.(null)} onClick={() => onPick?.(r.id)} />
      ))}
      {civil && <g stroke="rgb(var(--redline))" strokeWidth={0.22 * u} strokeDasharray={`${1.2 * u} ${0.7 * u}`} fill="none" pointerEvents="none">
        {l.beams.map((b, i) => <rect key={i} {...rect(b.axis, b.at, b.from, b.to, 0.3)} strokeWidth={0.14 * u} />)}</g>}
      <g pointerEvents="none" fill="currentColor" stroke="none" opacity={arch ? 1 : 0.22}>
        {l.walls.map((w, i) => {
          const o = opening(w);
          if (!o) return <rect key={i} {...rect(w.axis, w.at, w.from - w.t / 2, w.to + w.t / 2, w.t)} />;
          const len = o.to - o.from;
          return (
            <g key={i}>
              <rect {...rect(w.axis, w.at, w.from - w.t / 2, o.from, w.t)} /><rect {...rect(w.axis, w.at, o.to, w.to + w.t / 2, w.t)} />
              {o.type === 'window'
                ? <g fill="none" stroke="currentColor" strokeWidth={0.13 * u}><rect {...rect(w.axis, w.at, o.from, o.to, w.t)} /><path d={w.axis === 'x' ? `M${o.from} ${w.at}H${o.to}` : `M${w.at} ${o.from}V${o.to}`} /></g>
                : <path fill="none" stroke={arch && layers === 'architect' ? 'rgb(var(--trace))' : 'currentColor'} strokeWidth={0.16 * u} d={w.axis === 'x' ? `M${o.from} ${w.at}v${len}A${len} ${len} 0 0 0 ${o.to} ${w.at}` : `M${w.at} ${o.from}h${len}A${len} ${len} 0 0 1 ${w.at} ${o.to}`} />}
            </g>
          );
        })}
      </g>
      <g pointerEvents="none" fill="none" stroke="currentColor" strokeWidth={0.1 * u} opacity={0.6}>{treads.map((e) => <rect key={e.id} x={e.c[0] - e.s[0] / 2} y={e.c[2] - e.s[2] / 2} width={e.s[0]} height={e.s[2]} />)}</g>
      {civil && l.columns.map((c) => <rect key={`${c.x},${c.z}`} x={c.x - c.s / 2} y={c.z - c.s / 2} width={c.s} height={c.s} fill="rgb(var(--redline))" pointerEvents="none" />)}
      {names && l.rooms.map((r) => {
        // Narrow rooms get a vertical name, as a draughtsman would do it.
        const turn = r.w < 2.6 && r.d > r.w, run = turn ? r.d : r.w, deep = turn ? r.w : r.d, small = run < 2.9 || deep < 2.2;
        const fs = Math.min(1.75 * u, run / (r.name.length * 0.66), deep / 2.6);
        return <g key={r.id} pointerEvents="none" fill="currentColor" textAnchor="middle" stroke="rgb(var(--sheet))" strokeWidth={fs * 0.35} strokeLinejoin="round" style={{ paintOrder: 'stroke' }} transform={`translate(${r.x + r.w / 2} ${r.z + r.d / 2})${turn ? ' rotate(-90)' : ''}`}><text y={small ? fs * 0.35 : 0} fontSize={fs} fontWeight={560}>{r.name}</text>{!small && <text y={fs * 1.3} fontSize={fs * 0.85} fillOpacity={0.8}>{(r.w * r.d).toFixed(1)}{tr(" m²", " م²")}</text>}</g>;
      })}
      {dims && <g stroke="currentColor" fill="none" opacity={0.85} pointerEvents="none">
        {string(gx, 'x')}{string(gz, 'z')}
        {gx.map((x, i) => <g key={`x${x}`}><path d={`M${x} ${z0 - 7.6 * u}V${z1}`} strokeWidth={0.08 * u} strokeDasharray={`${1.6 * u} ${0.5 * u} ${0.3 * u} ${0.5 * u}`} opacity={0.6} /><circle cx={x} cy={z0 - 9.6 * u} r={1.9 * u} strokeWidth={0.16 * u} /><text x={x} y={z0 - 8.95 * u} fontSize={1.9 * u} textAnchor="middle" stroke="none" fill="currentColor">{i + 1}</text></g>)}
        {gz.map((z, i) => <g key={`z${z}`}><path d={`M${x0 - 7.6 * u} ${z}H${x1}`} strokeWidth={0.08 * u} strokeDasharray={`${1.6 * u} ${0.5 * u} ${0.3 * u} ${0.5 * u}`} opacity={0.6} /><circle cx={x0 - 9.6 * u} cy={z} r={1.9 * u} strokeWidth={0.16 * u} /><text x={x0 - 9.6 * u} y={z + 0.65 * u} fontSize={1.9 * u} textAnchor="middle" stroke="none" fill="currentColor">{LETTERS[i]}</text></g>)}
      </g>}
      {children}
    </svg>
  );
}
