import { Menu, Settings as Gear, X } from 'lucide-react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useEffect, useState, type ReactNode } from 'react';
import { Logo } from '../Logo';
import { HandMenu } from './HandControl';
import Prefs from './Prefs';
import { tr } from '@/lib/lang';

export const NAV = [
  { href: '/workspace', label: tr('Workspace', 'مساحة الشغل') }, { href: '/projects', label: tr('Projects', 'المشاريع') }, { href: '/explorer', label: tr('Explorer', 'المستكشف') },
  { href: '/blueprints-2d-3d', label: tr('2D and 3D', '2D و 3D') }, { href: '/collaboration', label: tr('Review', 'المراجعة') }, { href: '/analytics', label: tr('Quantities', 'الكميات') },
  { href: '/gesture-lab', label: tr('Gesture lab', 'معمل الحركات') }, { href: '/guide', label: tr('Academy', 'الأكاديمية') },
];
const MORE = [{ href: '/settings', label: tr('Settings', 'الإعدادات') }, { href: '/onboarding', label: tr('Replay the story', 'شوف القصة تاني') }, { href: '/brand', label: tr('Brand', 'الهوية') }];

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
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-[100] focus:m-2 focus:bg-trace focus:p-2 focus:text-onaccent">{tr("Skip to content", "روح للمحتوى")}</a>
      <header className="sticky top-0 z-40 flex h-14 shrink-0 items-center gap-4 border-b bg-ground px-4 md:px-5">
        <Link href="/" aria-label={tr("ArchTech home", "ArchTech، الرئيسية")} className="shrink-0"><Logo height={27} /></Link>
        <nav aria-label={tr("Main", "القايمة الرئيسية")} className="mx-auto hidden items-center lg:flex">{NAV.map((n) => link(n))}</nav>
        <div className="ms-auto flex items-center gap-2 lg:ms-0">
          <Prefs /><HandMenu />
          <Link href="/settings" className="icon-btn hidden lg:inline-flex" style={{ minHeight: 36, width: 36 }} aria-label={tr("Settings", "الإعدادات")}><Gear size={17} aria-hidden /></Link>
          <button className="icon-btn lg:hidden" style={{ minHeight: 36, width: 36 }} aria-label={open ? tr('Close menu', 'اقفل القايمة') : tr('Open menu', 'افتح القايمة')} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X size={18} /> : <Menu size={18} />}</button>
        </div>
      </header>
      {open && <nav aria-label={tr("Menu", "القايمة")} className="fixed inset-x-0 bottom-0 top-14 z-30 overflow-y-auto bg-ground px-5 py-4 lg:hidden"><div className="grid sm:grid-cols-2">{[...NAV, ...MORE].map((n) => link(n, true))}</div></nav>}
      <main id="main" className={full ? 'relative flex min-h-0 flex-1 flex-col' : ''}>{children}</main>
    </div>
  );
}
