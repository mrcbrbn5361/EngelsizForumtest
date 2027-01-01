/** Static literal internal navigation contract, no network or account. */
const fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
const routes=[],records=[],unresolved=[];
function walkRoutes(dir,rel=''){for(const entry of fs.readdirSync(dir,{withFileTypes:true})){if(entry.isDirectory()&&!entry.name.startsWith('_'))walkRoutes(path.join(dir,entry.name),rel+'/'+entry.name);else if(entry.isFile()&&/^(page|route)\.(tsx?|js)$/.test(entry.name))routes.push({pattern:rel||'/',type:entry.name.startsWith('page')?'page':'handler'});}}
walkRoutes('app');
function routeRegex(route){const parts=route.split('/').filter(Boolean).map(x=>x.startsWith('[')?(x.includes('...')?'.+':'[^/]+'):x.replace(/[.*+?^$(){}|\[\]\\]/g,'\\$&'));return new RegExp('^/'+parts.join('/')+'/?$');}
const matchers=routes.map(r=>[r,routeRegex(r.pattern)]);
function extract(n){if(!n)return null;if(ts.isStringLiteral(n)||ts.isNoSubstitutionTemplateLiteral(n))return n.text;if(ts.isJsxExpression(n))return extract(n.expression);return null;}
function inspect(file){const source=ts.createSourceFile(file,fs.readFileSync(file,'utf8'),ts.ScriptTarget.Latest,true,file.endsWith('.tsx')?ts.ScriptKind.TSX:ts.ScriptKind.TS);
 function add(n,node,kind){const value=extract(n);if(!value||!value.startsWith('/')||value.startsWith('//'))return;const link=new URL(value,'https://local.invalid'),pathname=decodeURIComponent(link.pathname);const route=matchers.find(([r,re])=>re.test(pathname))?.[0];const asset=fs.existsSync(path.join('public',pathname))&&fs.statSync(path.join('public',pathname)).isFile();const known=route?.type||(asset?'asset':null)||(['/_next','/robots.txt','/sitemap.xml'].includes(pathname)?'framework':null);const record={file,line:source.getLineAndCharacterOfPosition(node.getStart(source)).line+1,kind,value,pathname,matched:route?.pattern||null,type:known};records.push(record);if(!known)unresolved.push(record);}
 function visit(n){if(ts.isJsxAttribute(n)&&n.name.getText(source)==='href')add(n.initializer,n,'jsx href');if(ts.isPropertyAssignment(n)&&['href','pathname'].includes(n.name.getText(source).replace(/^['"]|['"]$/g,'')))add(n.initializer,n,'href/pathname property');if(ts.isCallExpression(n)){const expression=n.expression.getText(source);if(/(^|\.)(redirect|permanentRedirect|push|replace|prefetch)$/.test(expression)&&(!expression.endsWith('.push')||/router\./i.test(expression)))add(n.arguments[0],n,'navigation call');}ts.forEachChild(n,visit);}visit(source);}
function files(dir){for(const d of fs.readdirSync(dir,{withFileTypes:true})){if(d.name.startsWith('.')||d.name==='__tests__')continue;const f=path.join(dir,d.name);if(d.isDirectory())files(f);else if(/\.tsx?$/.test(f))inspect(f)}}
for(const d of ['app','components','hooks','lib'])files(d);
const out={routes:routes.filter(r=>r.type==='page').length,literalObservations:records.length,uniquePaths:new Set(records.map(r=>r.pathname)).size,records,unresolved};
fs.writeFileSync(process.env.AUDIT_OUTPUT||'/tmp/ef-v40-literal-link-contract.json',JSON.stringify(out,null,2));
console.log(JSON.stringify({pageTemplates:out.routes,literalObservations:records.length,uniquePaths:out.uniquePaths,unresolved}));
