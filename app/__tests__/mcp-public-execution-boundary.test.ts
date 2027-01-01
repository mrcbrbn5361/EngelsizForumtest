import {beforeEach,describe,it,expect,vi} from 'vitest';
import {NextRequest} from 'next/server';
const mock=vi.hoisted(()=>({generate:vi.fn(),construct:vi.fn(),directory:vi.fn()}));
vi.mock('@google/genai',()=>({GoogleGenAI:class{constructor(){mock.construct();}models={generateContent:mock.generate};}}));
vi.mock('@/lib/mcpservers-scraper',()=>({getSyncedJSONData:mock.directory}));
vi.mock('@/lib/mcp-directory',()=>({INITIAL_MCP_DIRECTORY:[{name:'Synthetic directory',tools:[{name:'synthetic_catalogue_tool',description:'Synthetic catalogue entry'}]}]}));
const request=(method:string,params:unknown,id=1)=>({jsonrpc:'2.0',method,params,id});
const call=(name:string,args:Record<string,unknown>={query:'PRIVATE_INPUT_SENTINEL'})=>request('tools/call',{name,arguments:args});
const post=async(body:unknown,path='/api/mcp')=>{
 const route=path.endsWith('/messages')?await import('@/app/api/mcp/messages/route'):await import('@/app/api/mcp/route');
 return route.POST(new NextRequest('http://localhost'+path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}));
};
beforeEach(()=>{
 vi.resetAllMocks();vi.resetModules();vi.stubEnv('GEMINI_API_KEY','synthetic');vi.stubEnv('VERCEL_ENV','production');
 mock.generate.mockResolvedValue({text:'FAKE_PROVIDER_RESPONSE'});
 mock.directory.mockReturnValue([{name:'Synthetic synced',tools:[{name:'synthetic_synced_tool',description:'Synced external entry'}]}]);
});
describe('public MCP tools execution',()=>{
 it.each(['engelsizforum_live_disability_news','engelsizforum_web_search','engelsizforum_fact_checker_ai','synthetic_catalogue_tool','synthetic_synced_tool'])('refuses external/directory tool %s without provider',async(name)=>{
  const res=await post(call(name));expect(res.status).toBe(200);const payload=await res.json();expect(payload.result?.isError).toBe(true);expect(JSON.stringify(payload)).not.toContain('PRIVATE_INPUT_SENTINEL');expect(mock.construct).not.toHaveBeenCalled();expect(mock.generate).not.toHaveBeenCalled();
 });
 it('unknown tools rejected and never simulated',async()=>{const res=await post(call('nonexistent_synthetic'));const payload=await res.json();expect(payload.error?.code).toBe(-32602);expect(JSON.stringify(payload)).not.toContain('PRIVATE_INPUT_SENTINEL');expect(mock.generate).not.toHaveBeenCalled();});
 it('messages transport also fails closed',async()=>{const res=await post(call('synthetic_catalogue_tool'),'/api/mcp/messages');expect((await res.json()).result?.isError).toBe(true);expect(mock.generate).not.toHaveBeenCalled();});
 it('discovery marks unavailable external tools without losing schemas',async()=>{const res=await post(request('tools/list',{}));const tools=(await res.json()).result.tools;expect(tools.find((t:any)=>t.name==='engelsizforum_web_search').description).toContain('Unavailable');expect(tools.find((t:any)=>t.name==='synthetic_catalogue_tool').description).toContain('Catalogue only');expect(tools.some((t:any)=>t.name==='engelsizforum_balthazard_calc')).toBe(true);expect(mock.generate).not.toHaveBeenCalled();});
 it('no key never invents successful live bridge',async()=>{vi.stubEnv('GEMINI_API_KEY','');const res=await post(call('synthetic_catalogue_tool'));expect((await res.json()).result?.isError).toBe(true);expect(mock.generate).not.toHaveBeenCalled();});
});
describe('public discovery, compatibility and bounded transport',()=>{
 it('initialization remains public, truthful and no provider',async()=>{
  const res=await post(request('initialize',{}));const body=await res.json();expect(body.result.protocolVersion).toBe('2024-11-05');expect(body.result.serverInfo.description).toContain('external AI/search and directory execution unavailable');
  expect(res.headers.get('access-control-allow-origin')).toBe('*');expect(res.headers.get('cache-control')).toBe('private, no-store');expect(mock.generate).not.toHaveBeenCalled();
 });
 it('GET public status identifies unavailable tools',async()=>{
  const {GET}=await import('@/app/api/mcp/route');const res=await GET(new NextRequest('http://localhost/api/mcp'));const body=await res.json();expect(body.status).toBe('online');expect(body.tools).toContain('engelsizforum_balthazard_calc');expect(body.unavailableTools).toContain('engelsizforum_web_search');expect(body.directoryTools).toBe('catalogue-only');expect(mock.generate).not.toHaveBeenCalled();
 });
 it('local deterministic Balthazard stays available',async()=>{
  const res=await post(call('engelsizforum_balthazard_calc',{rates:[40,20]}));const body=await res.json();expect(body.result.content[0].text).toContain('%52');expect(body.result.isError).toBeUndefined();expect(mock.generate).not.toHaveBeenCalled();
 });
 it('Preview and batch external unavailable with local ping preserved',async()=>{
  vi.stubEnv('VERCEL_ENV','preview');const res=await post([call('engelsizforum_web_search'),request('ping',{},2),call('synthetic_synced_tool')]);const data=await res.json();expect(data[0].result.isError).toBe(true);expect(data[1].result).toEqual({});expect(data[2].result.isError).toBe(true);expect(mock.generate).not.toHaveBeenCalled();
 });
 it.each([[[]],[Array.from({length:21},()=>request('ping',{}))]])('rejects empty or excessive batch',async(body)=>{const res=await post(body);expect(res.status).toBe(400);expect((await res.json()).error.code).toBe(-32600);expect(mock.generate).not.toHaveBeenCalled();});
 it('oversized body refuses prior to tool execution',async()=>{const res=await post(call('engelsizforum_web_search',{query:'x'.repeat(132000)}));expect(res.status).toBe(413);expect(mock.generate).not.toHaveBeenCalled();});
 it('malformed JSON error does not echo raw parse input',async()=>{const {POST}=await import('@/app/api/mcp/route');const res=await POST(new NextRequest('http://localhost/api/mcp',{method:'POST',body:'{PRIVATE_INPUT_SENTINEL'}));expect(res.status).toBe(400);expect(await res.json()).toEqual({jsonrpc:'2.0',id:null,error:{code:-32700,message:'Parse error'}});expect(mock.generate).not.toHaveBeenCalled();});
 it('malformed item and unsupported method produce structured errors',async()=>{const res=await post([null,{jsonrpc:'1.0',method:'ping'},request('SECRET_METHOD',{},3),{jsonrpc:'2.0',method:'ping',id:{secret:'PRIVATE_INPUT_SENTINEL'}}]);const data=await res.json();expect(data[0].error.code).toBe(-32600);expect(data[1].error.code).toBe(-32600);expect(data[2].error.code).toBe(-32601);expect(data[3].error.code).toBe(-32600);expect(JSON.stringify(data)).not.toContain('PRIVATE_INPUT_SENTINEL');expect(mock.generate).not.toHaveBeenCalled();});
 it('invalid argument container fails before local execution',async()=>{const res=await post(request('tools/call',{name:'engelsizforum_balthazard_calc',arguments:[1,2]}));expect((await res.json()).error.code).toBe(-32602);expect(mock.generate).not.toHaveBeenCalled();});
});
