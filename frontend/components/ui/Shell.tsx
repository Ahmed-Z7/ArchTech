import { Menu, Settings as Gear, X } from 'lucide-react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useEffect, useState, type ReactNode } from 'react';
import { Logo } from '../Logo';
import { HandMenu } from './HandControl';

export const NAV = [
  { href: '/workspace', label: 'Workspace' }, { href: '/projects', label: 'Projects' }, { href: '/explorer', label: 'Explorer' },
  { href: '/blueprints-2d-3d', label: '2D and 3D' }, { href: '/collaboration', label: 'Review' }, { href: '/analytics', label: 'Quantities' },
  { href: '/gesture-lab', label: 'Gesture lab' }, { href: '/guide', label: 'Academy' },
];
const MORE = [{ href: '/settings', label: 'Settings' }, { href: '/onboarding', label: 'Replay the story' }, { href: '/brand', label: 'Brand' }];

export default function Shell({ title, children, full = false }: { title: string; children: ReactNode; full?: boolean }) {
  const { pathname } = useRouter(), [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);
  const link = (n: { href: string; label: string }, big = false) => {
    const on = pathname === n.href;
    return <Link key={n.href} href={n.href} aria-current={on ? 'page' : undefined} className={`relative whitespace-nowrap ${big ? 'flex min-h-[46px] items-center text-lg' : 'px-2.5 py-2 text-sm'} ${on ? 'text-ink' : 'text-muted hover:text-ink'}`}>
      {n.label}{on && !big && <span className="absolute inset-x-2.5 -bottom-[9px] h-[3px] bg-trace" />}
    </Link>;
  };
  return (
    <div className={full ? 'flex min-h-dvh flex-col lg:h-dvh lg:overflow-hidden' : 'min-h-dvh'}>
      <Head><title>{`${title} · ArchTech`}</title></Head>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-[100] focus:m-2 focus:bg-trace focus:p-2 focus:text-onaccent">Skip to content</a>
      <header className="sticky top-0 z-40 flex h-14 shrink-0 items-center gap-4 border-b bg-ground px-4 md:px-5">
        <Link href="/" aria-label="ArchTech home" className="shrink-0"><Logo height={27} /></Link>
        <nav aria-label="Main" className="mx-auto hidden items-center lg:flex">{NAV.map((n) => link(n))}</nav>
        <div className="ml-auto flex items-center gap-2 lg:ml-0">
          <HandMenu />
          <Link href="/settings" className="icon-btn hidden lg:inline-flex" style={{ minHeight: 36, width: 36 }} aria-label="Settings"><Gear size={17} aria-hidden /></Link>
          <button className="icon-btn lg:hidden" style={{ minHeight: 36, width: 36 }} aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X size={18} /> : <Menu size={18} />}</button>
        </div>
      </header>
      {open && <nav aria-label="Menu" className="fixed inset-x-0 bottom-0 top-14 z-30 overflow-y-auto bg-ground px-5 py-4 lg:hidden"><div className="grid sm:grid-cols-2">{[...NAV, ...MORE].map((n) => link(n, true))}</div></nav>}
      <main id="main" className={full ? 'relative flex min-h-0 flex-1 flex-col' : ''}>{children}</main>
    </div>
  );
}
