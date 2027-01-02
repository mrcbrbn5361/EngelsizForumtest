export const READING_RULER_HALF_HEIGHT=24;

/** Keep the 48px reading band visible at both viewport edges. */
export function clampReadingRulerCenter(y:number,viewportHeight:number){
 const viewport=Number.isFinite(viewportHeight)?Math.max(0,viewportHeight):0;
 const half=Math.min(READING_RULER_HALF_HEIGHT,viewport/2);
 const center=Number.isFinite(y)?y:viewport/2;
 return Math.max(half,Math.min(viewport-half,center));
}

/** Focus a normal control's center or the beginning of a tall reading region. */
export function focusReadingRulerCenter(box:{top:number;height:number},viewportHeight:number){
 if(!Number.isFinite(box.top)||!Number.isFinite(box.height)||box.height<=0)return null;
 return clampReadingRulerCenter(box.top+Math.min(box.height/2,READING_RULER_HALF_HEIGHT),viewportHeight);
}
