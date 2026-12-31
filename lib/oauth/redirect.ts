export const OOB_REDIRECT_URI = 'urn:ietf:wg:oauth:2.0:oob';
/** Exact registration match, and only supported safe URI schemes. */
export function isAllowedOAuthRedirect(registered: readonly string[], candidate: string): boolean {
 if (!registered.includes(candidate)) return false;
 if (candidate === OOB_REDIRECT_URI) return true;
 try {
  const uri=new URL(candidate);
  if (uri.username || uri.password || uri.hash) return false;
  return uri.protocol==='https:' ||
   (uri.protocol==='http:' && ['localhost','127.0.0.1','[::1]'].includes(uri.hostname));
 } catch { return false; }
}
export function oauthCallbackUri(uri:string, values:Record<string,string>):string{
 const url=new URL(uri);
 for(const [key,value] of Object.entries(values)){if(value)url.searchParams.set(key,value);}
 return url.toString();
}
