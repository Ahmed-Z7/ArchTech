import Link from 'next/link';
import Shell from '@/components/ui/Shell';
import { tr } from '@/lib/lang';
export default function NotFound() {
  return <Shell title={tr("Page not found", "الصفحة مش موجودة")}><div className="page grid min-h-[60vh] content-center"><h1 className="text-3xl">{tr("This sheet is not in the set", "اللوحة دي مش في الرسومات")}</h1><p className="mt-4 max-w-[48ch] text-muted">{tr("The page may have moved. The workspace and your projects are where you left them.", "الصفحة ممكن تكون اتنقلت. مساحة الشغل ومشاريعك زي ما سبتهم.")}</p><div className="mt-6 flex gap-3"><Link className="btn btn-main" href="/workspace">{tr("Open workspace", "افتح مساحة الشغل")}</Link><Link className="btn" href="/projects">{tr("Projects", "المشاريع")}</Link></div></div></Shell>;
}
