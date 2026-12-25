import { LOGO_W, MARK, WORD } from './logoPaths';

export function Mark({ size = 32, className = '', animate = false }: { size?: number; className?: string; animate?: boolean }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={className} aria-hidden="true">
      <path d={MARK.left} fill="currentColor" className={animate ? 'rise' : ''} />
      <path d={MARK.right} fill="currentColor" className={animate ? 'rise' : ''} style={{ animationDelay: '.12s' }} />
      <path d={MARK.key} fill="rgb(var(--trace))" className={animate ? 'rise' : ''} style={{ animationDelay: '.45s' }} />
    </svg>
  );
}
export function Logo({ height = 30, className = '' }: { height?: number; className?: string }) {
  return (
    <svg viewBox={`0 0 ${LOGO_W} 64`} height={height} className={className} role="img" aria-label="ArchTech">
      <path d={MARK.left} fill="currentColor" /><path d={MARK.right} fill="currentColor" />
      <path d={MARK.key} fill="rgb(var(--trace))" /><path d={WORD} fill="currentColor" />
    </svg>
  );
}
