/** Defense in depth: a design preview may use the production Supabase project for reads.
 * Leave authentication sign-in/refresh/sign-out available, but block application data mutations.
 */
export function isPreviewWrite(method:string,pathname:string):boolean{
 if(['GET','HEAD','OPTIONS'].includes(method.toUpperCase()))return false;
 if(pathname.startsWith('/rest/v1/') || pathname.startsWith('/functions/v1/'))return true;
 if(pathname.startsWith('/storage/v1/')){
  // Signed read URLs do not change stored objects.
  return !pathname.startsWith('/storage/v1/object/sign/') && pathname!=='/storage/v1/object/sign';
 }
 if(pathname.startsWith('/auth/v1/')){
  return !['/auth/v1/token','/auth/v1/logout','/auth/v1/sso','/auth/v1/pkce'].includes(pathname);
 }
 return false;
}
export function previewGuardedFetch(isPreview:()=>boolean):typeof fetch {
 return (input,init)=>{
  const raw=typeof input==='string'?input:input instanceof URL?input.href:input.url;
  const method=init?.method||(typeof input==='object'&&'method' in input?input.method:'GET');
  let path='';
  try{path=new URL(raw).pathname;}catch{ /* Supabase uses absolute URLs */ }
  if(isPreview()&&isPreviewWrite(method,path)){
   return Promise.resolve(new Response(JSON.stringify({code:'preview_read_only',message:'Design preview: changes to shared data are disabled.'}),{status:403,headers:{'content-type':'application/json'}}));
  }
  return fetch(input,init);
 }
}
