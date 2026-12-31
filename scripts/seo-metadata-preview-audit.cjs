/** Verify raw SSR preview HTML metadata and crawler policy, without executing auth redirects or mutations. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const base=process.env.BASE_URL||'http://127.0.0.1:3023';
if(!/^http:\/\/(localhost|127\.0\.0\.1):/.test(base))throw Error('Local preview only');
function pages(dir,rel=''){let out=[];for(const e of fs.readdirSync(dir,{withFileTypes:true})){if(e.isDirectory()&&!e.name.startsWith('[')&&!e.name.startsWith('_'))out.push(...pages(path.join(dir,e.name),rel+'/'+e.name));else if(e.name==='page.tsx')out.push(rel||'/')}return out}
const routes=pages(path.join(process.cwd(),'app')).sort(),aliases={'/developer':'/developers','/yardim':'/help','/yardim/erisilebilirlik':'/accessibility','/hakkimizda':'/about'};
const attrs=tag=>Object.fromEntries([...tag.matchAll(/([\w:-]+)="([^"]*)"/g)].map(m=>[m[1],m[2]]));
function readMeta(html){const meta=Array.from(html.matchAll(/<meta\b[^>]*>/gi),m=>attrs(m[0]));const link=Array.from(html.matchAll(/<link\b[^>]*>/gi),m=>attrs(m[0]));return {title:html.match(/<title>([\s\S]*?)<\/title>/i)?.[1],description:meta.find(m=>m.name==='description')?.content,robots:meta.find(m=>m.name==='robots')?.content,canonical:link.find(l=>l.rel==='canonical')?.href,locale:html.match(/<html\b[^>]*lang="([^"]+)"/i)?.[1]}}
const normalize=s=>s?.replace(/\/$/,'');
(async()=>{const rows=[],issues=[];let passed=0;
for(const locale of ['tr','en'])for(const route of routes){
 try{
  const r=await fetch(base+route,{headers:{'user-agent':'Googlebot','cookie':'NEXT_LOCALE='+locale},signal:AbortSignal.timeout(45000)});const meta=readMeta(await r.text());const finalPath=new URL(r.url).pathname,expected=normalize('https://engelsizforum.com'+(aliases[route]||(route==='/auth'&&finalPath==='/login'?'/login':route)));
  const entry={locale,route,finalPath,http:r.status,meta,expected};rows.push(entry);
  assert(r.status<400,route);assert(meta.title&&meta.description,locale+' '+route+' lacks title/description');assert(meta.robots?.includes('noindex'),locale+' '+route+' preview missing noindex');assert.equal(normalize(meta.canonical),expected,locale+' '+route+' canonical');assert.equal(meta.locale,locale,locale+' '+route+' language');passed++;
 }catch(e){issues.push({locale,route,message:e.message})}
 fs.writeFileSync(process.env.AUDIT_OUTPUT||'/tmp/ef-seo-metadata.json',JSON.stringify({rows,issues},null,2));
}
 const robots=await fetch(base+'/robots.txt').then(r=>r.text());assert(/Disallow:\s*\//i.test(robots));const sitemap=await fetch(base+'/sitemap.xml').then(r=>r.text());assert(!/<loc>/i.test(sitemap));
 console.log(JSON.stringify({passed:passed+2,staticRoutes:routes.length,robots:'preview-blocked',sitemap:'empty',issues},null,2));if(issues.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});
