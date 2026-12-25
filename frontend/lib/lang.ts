export type Lang = 'ar' | 'en';
const KEY = 'archtech-lang';
const read = (): Lang => { try { return localStorage.getItem(KEY) === 'en' ? 'en' : 'ar'; } catch { return 'ar'; } };

/** Fixed for the life of the page, so names built once (rooms, gestures, notes) always match the text around them. */
export const LANG: Lang = typeof window === 'undefined' ? 'ar' : read();
export const RTL = LANG === 'ar';
/** Multiply a left-to-right screen offset by this to mirror it for Arabic. */
export const DIR = RTL ? -1 : 1;
/** Both languages sit side by side in the code, so one can never be edited without seeing the other. */
export const tr = <T,>(en: T, ar: T): T => (RTL ? ar : en);
export function switchLang() {
  try { localStorage.setItem(KEY, RTL ? 'en' : 'ar'); } catch { /* storage is off: the page stays in Arabic */ }
  location.reload();
}
/** Runs before the first paint, so an English visitor never sees the page flip direction. */
export const LANG_SCRIPT = `try{if(localStorage.getItem('${KEY}')==='en'){var d=document.documentElement;d.lang='en';d.dir='ltr'}}catch(e){}`;
