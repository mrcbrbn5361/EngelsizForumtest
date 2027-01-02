type GraphemeSegmenter=Pick<Intl.Segmenter,'segment'>;
const segmenter=typeof Intl.Segmenter==='function'?new Intl.Segmenter(undefined,{granularity:'grapheme'}):null;

export type ReadingFragment={emphasized:string;rest:string};

/** Visual emphasis only. Keep every original character (including whitespace)
 * and never split a user-perceived grapheme across DOM element boundaries. */
export function bionicReadingFragments(text:string,graphemes:GraphemeSegmenter|null=segmenter):ReadingFragment[]{
 return (text.match(/\s+|\S+/gu)||[]).map(token=>{
  if(/^\s/u.test(token))return {emphasized:'',rest:token};
  // An older browser may lack grapheme segmentation. The text remains
  // readable and intact rather than risking a split emoji/combining mark.
  if(!graphemes)return {emphasized:'',rest:token};
  const segments=Array.from(graphemes.segment(token));
  if(segments.length<=1)return {emphasized:'',rest:token};
  const split=segments[Math.ceil(segments.length*.4)].index;
  return {emphasized:token.slice(0,split),rest:token.slice(split)};
 });
}
