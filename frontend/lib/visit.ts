const KEY = 'archtech-visit';

/** Every opening of the site plays the story. Only a refresh, which is also how the language changes, continues the same visit. */
function open() {
  if (typeof window === 'undefined') return false;
  try {
    const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    if (nav?.type === 'reload') return sessionStorage.getItem(KEY) === 'seen';
    sessionStorage.removeItem(KEY);
  } catch { /* storage is off: a refresh plays the story again */ }
  return false;
}
let seen = open(), target = '/';

export const storySeen = () => seen;
export function finishStory() {
  seen = true; target = '/';
  try { sessionStorage.setItem(KEY, 'seen'); } catch { /* as above */ }
}
/** The page a direct link asked for, opened once the story is skipped or finished. */
export const afterStory = () => target;
export const holdPage = (path: string) => { target = path; };
