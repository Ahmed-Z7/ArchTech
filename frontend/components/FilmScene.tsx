import { ExternalLink, Play } from 'lucide-react';
import { useState } from 'react';
import { getBuilding } from '@/lib/building';
import { TOUR } from '@/lib/gesture/demo';
import { DIR, tr } from '@/lib/lang';
import HandScene from './HandScene';

const ID = 'zBGjH9bXErY';
/** Played from YouTube. Nothing is copied into this project, and nothing loads until Play is pressed. */
export default function FilmScene({ className = '' }: { className?: string }) {
  const [on, setOn] = useState(false);
  return (
    <div className={`grid gap-3 ${className}`}>
      <div className="relative aspect-video overflow-hidden rounded border bg-sheet">
        {on ? <iframe src={`https://www.youtube-nocookie.com/embed/${ID}?autoplay=1&rel=0`} title={tr('Iron Man 3 scene', 'مشهد من Iron Man 3')} allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen className="absolute inset-0 h-full w-full border-0" /> : <>
          <HandScene building={getBuilding('metropolis-tower')} script={TOUR} fill={0.94} offset={[0.36 * DIR, 0]} label={tr('An ArchTech model moved by a virtual hand', 'موديل ArchTech وإيد وهمية بتحركه')} className="!absolute inset-0" />
          <button onClick={() => setOn(true)} className="group absolute inset-0 grid content-end justify-items-start gap-2 p-5 text-start md:p-7">
            <span className="glow grid h-16 w-16 place-items-center rounded-full bg-trace text-onaccent transition-transform group-hover:scale-110"><Play size={24} fill="currentColor" aria-hidden /></span>
            <span className="wide mt-2 text-2xl font-semibold">Iron Man 3 <span className="font-normal text-muted">2013</span></span>
            <span className="hidden max-w-[32ch] text-sm sm:block md:text-base">{tr('Tony Stark rebuilds a whole scene as a hologram, then walks around inside it.', 'توني ستارك بيبني مكان كامل هولوجرام، ويتمشى جواه.')}</span>
          </button></>}
      </div>
      <a href={`https://www.youtube.com/watch?v=${ID}`} target="_blank" rel="noreferrer" className="inline-flex min-h-[36px] items-center gap-1.5 justify-self-end text-sm text-muted underline underline-offset-4 hover:text-ink">{tr('Open on YouTube', 'افتحه على YouTube')}<ExternalLink size={14} aria-hidden /></a>
    </div>
  );
}
