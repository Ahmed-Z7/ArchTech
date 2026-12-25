import { Languages, Volume2, VolumeX } from 'lucide-react';
import { RTL, switchLang, tr } from '@/lib/lang';
import { useSettings } from '@/lib/settings';
import { play, wakeSound } from '@/lib/sound';

/** Language and sound, shown at the top of every page. */
export default function Prefs() {
  const sound = useSettings((s) => s.sound), set = useSettings((s) => s.set);
  return (
    <div className="flex items-center gap-2">
      <button className="btn btn-sm" onClick={switchLang} lang={RTL ? 'en' : 'ar'} aria-label={RTL ? 'Switch to English' : 'حوّل للعربي'}><Languages size={16} aria-hidden /><span>{RTL ? 'English' : 'عربي'}</span></button>
      <button className="icon-btn" style={{ minHeight: 36, width: 36 }} aria-label={sound ? tr('Turn sound off', 'اقفل الصوت') : tr('Turn sound on', 'شغّل الصوت')} onClick={() => { set({ sound: !sound }); if (!sound) { wakeSound(); play('win'); } }}>{sound ? <Volume2 size={17} aria-hidden /> : <VolumeX size={17} aria-hidden />}</button>
    </div>
  );
}
