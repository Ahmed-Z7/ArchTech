import { Upload } from 'lucide-react';
import { useState } from 'react';
import { MAX_MB, addUpload } from '@/lib/projects';

export default function Dropzone({ onDone, slim = false }: { onDone?: (id: string) => void; slim?: boolean }) {
  const [over, setOver] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const take = async (f?: File) => {
    if (!f) return;
    setBusy(true); setError('');
    const r = await addUpload(f);
    setBusy(false);
    if ('error' in r) setError(r.error); else onDone?.(r.id);
  };
  return (
    <div>
      <label className={`relative flex cursor-pointer items-center justify-center gap-3 rounded border border-dashed text-sm transition-colors focus-within:outline focus-within:outline-2 focus-within:outline-trace ${slim ? 'min-h-[42px] px-3' : 'min-h-[120px] flex-col p-5 text-center'} ${over ? 'border-trace bg-raise' : 'hover:bg-raise'}`}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); void take(e.dataTransfer.files[0]); }}>
        <Upload size={slim ? 16 : 22} aria-hidden />
        <span>{busy ? 'Checking the model' : slim ? 'Upload a model' : 'Drop a 3D model here, or press to choose one'}</span>
        {!slim && <span className="text-muted">.glb, .gltf or .obj, up to {MAX_MB} MB. It stays in this browser.</span>}
        <input type="file" accept=".glb,.gltf,.obj" className="sr-only" onChange={(e) => { void take(e.target.files?.[0]); e.target.value = ''; }} />
      </label>
      {error && <p role="alert" className="mt-2 text-sm text-redline">{error}</p>}
    </div>
  );
}
