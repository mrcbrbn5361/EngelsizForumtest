/**
 * Recognize only standalone image Markdown produced by the forum upload flow.
 * The supplied URL must exactly match this project's SDK-generated public URL
 * for the expected bucket/object shape. No arbitrary remote image requests.
 */
const uploadPrefix='/storage/v1/object/public/uploads/';
const uuid='[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}';
const objectPath=new RegExp('^'+uuid+'/'+uuid+'\\.(?:png|jpg|webp|gif)$');
export function parseForumUploadImage(line:string,publicUrlForPath:(path:string)=>string|undefined):{src:string;alt:string}|null{
 const match=/^!\[([^\[\]\r\n]+)\]\(([^()\s]+)\)$/.exec(line);
 if(!match||!match[1].trim())return null;
 const [,alt,src]=match;
 try{
  const url=new URL(src);
  const localHttp=url.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(url.hostname);
  if((url.protocol!=='https:'&&!localHttp)||url.username||url.password||url.search||url.hash||!url.pathname.startsWith(uploadPrefix))return null;
  const path=url.pathname.slice(uploadPrefix.length);
  if(!objectPath.test(path)||publicUrlForPath(path)!==src)return null;
  return {src,alt};
 }catch{return null;}
}
