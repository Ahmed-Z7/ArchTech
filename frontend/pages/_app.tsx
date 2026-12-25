import '@fontsource-variable/archivo/standard.css';
import '@fontsource-variable/alexandria';
import '@/styles/globals.css';
import type { AppProps } from 'next/app';
import Head from 'next/head';
import { useEffect, useState } from 'react';
import { Mark } from '@/components/Logo';
import { PointCursor } from '@/components/ui/HandControl';
import { hub } from '@/lib/gesture/hub';
import { tr } from '@/lib/lang';
import { useProjects } from '@/lib/projects';
import { useSettings } from '@/lib/settings';
import { play, wakeSound } from '@/lib/sound';
import { holdPage, storySeen } from '@/lib/visit';

const OPEN = ['/onboarding', '/404', '/_error'];

export default function App({ Component, pageProps, router }: AppProps) {
  const [ready, setReady] = useState(false), theme = useSettings((s) => s.theme), motion = useSettings((s) => s.motion);
  useEffect(() => {
    void Promise.all([useSettings.persist.rehydrate(), useProjects.persist.rehydrate()]).then(() => setReady(true));
  }, []);
  // The story comes before the site, whichever page was opened.
  const story = ready && !storySeen() && !OPEN.includes(router.pathname);
  useEffect(() => { if (story) { holdPage(router.asPath); void router.replace('/onboarding'); } }, [story, router]);
  useEffect(() => { document.documentElement.dataset.theme = theme; document.documentElement.dataset.motion = motion ? 'on' : 'off'; }, [theme, motion]);
  useEffect(() => {
    const wake = () => wakeSound(), tick = (e: MouseEvent) => { if ((e.target as HTMLElement).closest?.('button, a, select, summary, input[type=checkbox]')) play('tick'); };
    let last = 'NONE';
    const off = hub.subscribe((f) => { if (f.command !== last) { last = f.command; if (last !== 'NONE') play('lock', [...last].reduce((t, c) => t + c.charCodeAt(0), 0) % 8); } });
    window.addEventListener('pointerdown', wake); window.addEventListener('keydown', wake); document.addEventListener('click', tick);
    return () => { off(); window.removeEventListener('pointerdown', wake); window.removeEventListener('keydown', wake); document.removeEventListener('click', tick); };
  }, []);
  return (
    <>
      <Head><title>ArchTech</title><meta name="viewport" content="width=device-width, initial-scale=1" /></Head>
      {ready && !story ? <><Component {...pageProps} /><PointCursor /></> : <div className="grid min-h-dvh place-items-center" role="status" aria-label={tr('Loading ArchTech', 'ArchTech بيحمّل')}><Mark size={72} animate /></div>}
    </>
  );
}
