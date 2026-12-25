import { allBuildings } from '@/lib/building';
import { useProjects } from '@/lib/projects';
import { tr } from '@/lib/lang';

export default function ProjectPicker({ buildingsOnly = false, needRooms = false, className = '' }: { buildingsOnly?: boolean; needRooms?: boolean; className?: string }) {
  const { current, open, uploads } = useProjects();
  const list = allBuildings().filter((b) => !needRooms || b.levels.some((l) => l.rooms.length));
  const value = (buildingsOnly || needRooms) && !list.some((b) => b.id === current) ? list[0].id : current;
  return (
    <label className={`block ${className}`}>
      <span className="mb-1 block text-sm text-muted">{tr("Project", "المشروع")}</span>
      <select className="field" value={value} onChange={(e) => open(e.target.value)}>
        <optgroup label={tr("Sample projects", "مشاريع جاهزة")}>{list.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</optgroup>
        {!buildingsOnly && !needRooms && uploads.length > 0 && <optgroup label={tr("Uploaded models", "موديلات مرفوعة")}>{uploads.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</optgroup>}
      </select>
    </label>
  );
}
