const getPaths = new Set(['/api/discussions','/api/oauth/userinfo','/api/well-known/openid-configuration','/api/well-known/mcp.json']);

/** Restricts bearer tokens and requests to explicitly supported same-origin endpoints. */
export function getConsoleRequestPath(input:string,method:string,origin:string):string|null {
  try {
    const url=new URL(input,origin);
    if(url.origin!==new URL(origin).origin||url.username||url.password||url.hash) return null;
    if((method==='GET'&&getPaths.has(url.pathname))||(method==='POST'&&url.pathname==='/api/v1/calculate/balthazard')) return url.pathname+url.search;
    return null;
  } catch { return null; }
}
