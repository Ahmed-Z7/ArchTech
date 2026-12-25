import dynamic from 'next/dynamic';
/** Three.js is only downloaded on pages that show a model, and never on the server. */
const Stage3D = dynamic(() => import('./three/StageCanvas'), { ssr: false, loading: () => <div className="h-full w-full" /> });
export default Stage3D;
