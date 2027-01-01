/** A browser layout may only use smooth movement when neither system nor site opts out. */
export function scrollBehaviorForPreference():ScrollBehavior{
 if(typeof window==='undefined'||typeof document==='undefined')return 'auto';
 return document.documentElement.classList.contains('reduced-motion')||window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth';
}
