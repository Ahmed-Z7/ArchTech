import Link from 'next/link';
import Shell from '@/components/ui/Shell';
export default function NotFound() {
  return <Shell title="Page not found"><div className="page grid min-h-[60vh] content-center"><h1 className="text-3xl">This sheet is not in the set</h1><p className="mt-4 max-w-[48ch] text-muted">The page may have moved. The workspace and your projects are where you left them.</p><div className="mt-6 flex gap-3"><Link className="btn btn-main" href="/workspace">Open workspace</Link><Link className="btn" href="/projects">Projects</Link></div></div></Shell>;
}
