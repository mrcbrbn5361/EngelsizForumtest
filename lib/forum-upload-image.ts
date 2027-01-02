/**
 * Recognize only standalone image Markdown produced by the forum upload flow.
 * The supplied URL must exactly match this project's SDK-generated public URL
 * for the expected bucket/object shape. No arbitrary remote image requests.
 */
const uploadPrefix='/storage/v1/object/public/uploads/';
const uuid='[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}';
const objectPath=new RegExp('^'+uuid+'/'+uuid+'\\.(?:png|jpg|webp|gif)$');
/** Keep manually supplied plain descriptions literal inside editable Markdown. */
export function escapeForumUploadAlt(alt:string):string{
 return alt.replace(/[\\\[\]*_`&<>!]/g,'\\$&');
}
function unescapeForumUploadAlt(alt:string):string{
 return alt.replace(/\\([\\\[\]*_`&<>!])/g,'$1');
}
export function parseForumUploadImage(line:string,publicUrlForPath:(path:string)=>string|undefined):{src:string;alt:string}|null{
 // The alternatives consume either an escaped character or one ordinary
 // character; brackets cannot begin nested syntax. Keep the previous raw
 // fallback for existing standalone legacy uploads (e.g. trailing slash).
 const escaped=/^!\[((?:\\[^\r\n]|[^\\\[\]\r\n])+)\]\(([^()\s]+)\)$/.exec(line);
 const legacy=escaped?null:/^!\[([^\[\]\r\n]+)\]\(([^()\s]+)\)$/.exec(line);
 const match=escaped||legacy;
 if(!match||!match[1].trim())return null;
 const src=match[2],alt=escaped?unescapeForumUploadAlt(match[1]):match[1];
 try{
  const url=new URL(src);
  const localHttp=url.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(url.hostname);
  if((url.protocol!=='https:'&&!localHttp)||url.username||url.password||url.search||url.hash||!url.pathname.startsWith(uploadPrefix))return null;
  const path=url.pathname.slice(uploadPrefix.length);
  if(!objectPath.test(path)||publicUrlForPath(path)!==src)return null;
  return {src,alt};
 }catch{return null;}
}
