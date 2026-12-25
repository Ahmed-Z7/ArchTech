import '@fontsource-variable/archivo/standard.css';
import '@/styles/globals.css';
import type { AppProps } from 'next/app';
import Head from 'next/head';
import { useEffect, useState } from 'react';
import { Mark } from '@/components/Logo';
import { PointCursor } from '@/components/ui/HandControl';
import { useProjects } from '@/lib/projects';
import { useSettings } from '@/lib/settings';

export default function App({ Component, pageProps }: AppProps) {
  const [ready, setReady] = useState(false), theme = useSettings((s) => s.theme), motion = useSettings((s) => s.motion);
  useEffect(() => {
    void Promise.all([useSettings.persist.rehydrate(), useProjects.persist.rehydrate()]).then(() => setReady(true));
  }, []);
  useEffect(() => { document.documentElement.dataset.theme = theme; document.documentElement.dataset.motion = motion ? 'on' : 'off'; }, [theme, motion]);
  return (
    <>
      <Head><title>ArchTech</title><meta name="viewport" content="width=device-width, initial-scale=1" /></Head>
      {ready ? <><Component {...pageProps} /><PointCursor /></> : <div className="grid min-h-dvh place-items-center" role="status" aria-label="Loading ArchTech"><Mark size={72} animate /></div>}
    </>
  );
}
