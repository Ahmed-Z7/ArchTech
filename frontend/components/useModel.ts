import { useEffect, useMemo, useState } from 'react';
import { BUILDING_IDS, getBuilding, type Building } from '@/lib/building';
import { uploadData, useProjects } from '@/lib/projects';
import type { Imported } from './three/ImportedModel';
import { tr } from '@/lib/lang';

const cache = new Map<string, Imported>();
export interface ModelState { id: string; name: string; building: Building | null; model: Imported | null; loading: boolean; error: string | null }

/** The current project: a parametric building, or an uploaded file parsed on demand. */
export function useModel(id: string): ModelState {
  const upload = useProjects((s) => s.uploads.find((u) => u.id === id)), isBuilding = BUILDING_IDS.includes(id);
  const [res, setRes] = useState<{ id: string; model: Imported | null; error: string | null }>({ id: '', model: null, error: null });
  useEffect(() => {
    if (isBuilding || !upload) return;
    const hit = cache.get(id);
    if (hit) { setRes({ id, model: hit, error: null }); return; }
    let live = true;
    (async () => {
      try {
        const [data, { parseModel }] = await Promise.all([uploadData(upload), import('./three/ImportedModel')]);
        const model = await parseModel(data, upload.ext);
        cache.set(id, model);
        if (live) setRes({ id, model, error: null });
      } catch (e) { if (live) setRes({ id, model: null, error: e instanceof Error ? e.message : tr('This model did not load.', 'الموديل ما حمّلش.') }); }
    })();
    return () => { live = false; };
  }, [id, upload, isBuilding]);
  return useMemo(() => {
    if (isBuilding || !upload) { const b = getBuilding(id); return { id: b.id, name: b.name, building: b, model: null, loading: false, error: null }; }
    const mine = res.id === id;
    return { id, name: upload.name, building: null, model: mine ? res.model : null, loading: !mine, error: mine ? res.error : null };
  }, [id, isBuilding, upload, res]);
}
