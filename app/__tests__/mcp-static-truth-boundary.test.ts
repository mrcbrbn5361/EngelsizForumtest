import {describe,it,expect,vi} from 'vitest';
import {NextRequest} from 'next/server';
vi.mock('@/lib/mcpservers-scraper',()=>({getSyncedJSONData:()=>[]}));
vi.mock('@/lib/mcp-directory',()=>({INITIAL_MCP_DIRECTORY:[]}));
const call=async(name:string,args:Record<string,unknown>={},path='/api/mcp')=>{
 const route=path.endsWith('/messages')?await import('@/app/api/mcp/messages/route'):await import('@/app/api/mcp/route');
 const res=await route.POST(new NextRequest('http://localhost'+path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{name,arguments:args}})}));
 expect(res.status).toBe(200);return res.json();
};
describe('actual remote MCP does not fake forum records or preferences',()=>{
 it('search indicates no records, safe browser navigation suggestion',async()=>{
  const body=await call('engelsizforum_search',{query:'Synthetic private search'});
  expect(body.result.isError).toBe(true);expect(body.result.content[0].text).toContain('No forum records were retrieved');expect(body.result.content[0].text).toContain('/search');expect(body.result.content[0].text).not.toContain('2.873.972');
 });
 it('category route says no categories were retrieved',async()=>{
  const body=await call('engelsizforum_get_categories');expect(body.result.isError).toBe(true);expect(body.result.content[0].text).toContain('No category records were retrieved');expect(body.result.content[0].text).toContain('/communities');expect(body.result.content[0].text).not.toContain('5 Ana Kategori');
 });
 it('remote accessibility preference cannot report change',async()=>{
  const body=await call('engelsizforum_accessibility_toggle',{feature:'highContrast',enabled:true},'/api/mcp/messages');
  expect(body.result.isError).toBe(true);expect(body.result.content[0].text).toContain('No preference was changed');expect(body.result.content[0].text).toContain('/accessibility-settings');
 });
 it('map places not live synchronized',async()=>{const body=await call('engelsiz_harita_location_finder',{city:'Synthetic city'});expect(body.result.content[0].text).toContain('No locations were verified');expect(body.result.content[0].text).not.toContain('canlı senkronize edilmiştir');});
 it('job search does not present active listings',async()=>{const body=await call('engelsiz_kariyer_job_search',{category:'Synthetic job'});expect(body.result.content[0].text).toContain('No job listings were retrieved');expect(body.result.content[0].text).not.toContain('Aktif İlanlar');});
 it('events are not actual calendar',async()=>{const body=await call('engelsiz_sanat_etkinlik_rehberi',{eventCategory:'Synthetic event'});expect(body.result.content[0].text).toContain('No event records were retrieved');expect(body.result.content[0].text).not.toContain('Etkinlik Takvimi');});
 it('accessibility checklist not actual scan',async()=>{const body=await call('engelsizforum_accessibility_checker',{urlOrContent:'https://synthetic.example.invalid'});expect(body.result.content[0].text).toContain('No URL was fetched or audited');expect(body.result.content[0].text).not.toContain('synthetic.example.invalid');});
 it('code checklist not actual scan',async()=>{const body=await call('engelsizforum_code_accessibility_inspector',{codeSnippet:'PRIVATE_CODE_SENTINEL'});expect(body.result.content[0].text).toContain('No code was analyzed or executed');expect(body.result.content[0].text).not.toContain('PRIVATE_CODE_SENTINEL');});
 it('text summary is honest deterministic extraction',async()=>{const body=await call('engelsizforum_text_summarizer_ai',{text:'First sentence. Second sentence. Third sentence. Fourth omitted.'});expect(body.result.content[0].text).toContain('Local text excerpt');expect(body.result.content[0].text).toContain('First sentence. Second sentence. Third sentence.');expect(body.result.content[0].text).not.toContain('Fourth omitted.');expect(body.result.content[0].text).not.toContain('analiz edildi');});
});
describe('honest discovery and preserved deterministic/local behavior',()=>{
 it('all three denied remote operations do not echo private user input',async()=>{
  const body=await call('engelsizforum_search',{query:'PRIVATE_QUERY_SENTINEL'});expect(JSON.stringify(body)).not.toContain('PRIVATE_QUERY_SENTINEL');
  const toggle=await call('engelsizforum_accessibility_toggle',{feature:'PRIVATE_PREFERENCE_SENTINEL',enabled:true});expect(JSON.stringify(toggle)).not.toContain('PRIVATE_PREFERENCE_SENTINEL');
 });
 it('Balthazard retains actual calculation but legal claims explicitly unverified',async()=>{
  const body=await call('engelsizforum_balthazard_calc',{rates:[40,20]});expect(body.result.isError).toBeUndefined();expect(body.result.content[0].text).toContain('%52');expect(body.result.content[0].text).toContain('Legal and eligibility notes are not verified as current');
 });
 it('existing legal guide values are not represented as verified current law',async()=>{const body=await call('engelsizforum_legislation_lookup',{category:'otv_2026'});expect(body.result.content[0].text).toContain('No live records or current official sources were consulted');});
 it('education and technology examples not purported current records',async()=>{
  expect((await call('engelsiz_egitim_burs_rehberi')).result.content[0].text).toContain('No scholarship or application records were retrieved');
  expect((await call('engelsiz_teknoloji_hardware_finder')).result.content[0].text).toContain('No live product, availability or reimbursement records were retrieved');
 });
 it('rejects missing, malformed and oversized summary rather than fake report',async()=>{
  for(const args of [{},{text:{a:'b'}},{text:'x'.repeat(20001)}])expect((await call('engelsizforum_text_summarizer_ai',args)).error.code).toBe(-32602);
 });
 it('discovery advertises actual remote/browser scopes',async()=>{
  const {POST}=await import('@/app/api/mcp/route');const res=await POST(new NextRequest('http://localhost/api/mcp',{method:'POST',body:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/list'})}));
  const tools=(await res.json()).result.tools;expect(tools.find((t:any)=>t.name==='engelsizforum_search').description).toContain('remote MCP retrieves no records');
  expect(tools.find((t:any)=>t.name==='engelsizforum_accessibility_toggle').description).toContain('remote MCP cannot change preferences');
  expect(tools.find((t:any)=>t.name==='engelsizforum_legislation_lookup').description).toContain('Static guide only');
  expect(tools.find((t:any)=>t.name==='engelsizforum_text_summarizer_ai').description).toContain('Local text excerpt');
 });
 it('browser WebMCP original real local navigation and preference request retain behavior',async()=>{
  vi.resetModules();const win={dispatchEvent:vi.fn()};vi.stubGlobal('window',win);vi.stubGlobal('document',{documentElement:{dataset:{}}});vi.stubGlobal('navigator',{});vi.stubGlobal('CustomEvent',class{});const fetchMock=vi.fn();vi.stubGlobal('fetch',fetchMock);
  try{
   const {registerEngelsizForumWebMCPTools,executeRegisteredWebMCPTool}=await import('@/lib/webmcp');
   const search=vi.fn(),categories=vi.fn(),toggle=vi.fn().mockResolvedValue(true);
   expect(registerEngelsizForumWebMCPTools({onSearch:search,onCategories:categories,onToggleAccessibility:toggle})).toBe(true);
   expect(await executeRegisteredWebMCPTool('engelsizforum_search',{query:'synthetic'})).toMatchObject({status:'navigation_requested',path:'/search?q=synthetic'});expect(search).toHaveBeenCalledWith('synthetic');
   expect(await executeRegisteredWebMCPTool('engelsizforum_get_categories',{})).toMatchObject({status:'navigation_requested',path:'/communities'});expect(categories).toHaveBeenCalledOnce();
   expect(await executeRegisteredWebMCPTool('engelsizforum_accessibility_toggle',{feature:'highContrast',enabled:true})).toMatchObject({status:'preference_requested',scope:'user_confirmed'});expect(toggle).toHaveBeenCalledWith('highContrast',true,undefined);expect(fetchMock).not.toHaveBeenCalled();
  }finally{vi.unstubAllGlobals();}
 });
});
