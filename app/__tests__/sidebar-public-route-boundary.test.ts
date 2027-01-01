import {afterEach,beforeEach,describe,expect,test,vi} from 'vitest';
import {NextRequest} from 'next/server';
import {GET} from '../api/forum-home/route';
const db=vi.hoisted(()=>({createClient:vi.fn(),from:vi.fn(),select:vi.fn(),or:vi.fn(),in:vi.fn(),not:vi.fn(),order:vi.fn(),limit:vi.fn()}));
vi.mock('@supabase/supabase-js',()=>({createClient:db.createClient}));
const uuid=(n:number)=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const latest={id:uuid(1),username:'latest-public',privacy_prefs:{profileVisibility:'everyone',private:'PRIVATE_PREF'},is_discoverable:true,account_status:'active',created_at:'2027-01-01T00:00:00Z',secret:'PRIVATE_COLUMN'};
const admin={...latest,id:uuid(2),username:'admin-public',role:'admin',avatar_url:'https://example.invalid/avatar.png'};
const moderator={...latest,id:uuid(3),username:'moderator-public',role:'moderator',avatar_url:null};
type Result={data:any,error:any};
const result=(data:any)=>({data,error:null});
let rows:Record<string,Result>;
const request=()=>new NextRequest('https://example.invalid/api/forum-home?mode=sidebar-directory');
beforeEach(()=>{
 vi.resetAllMocks();vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL','https://synthetic.invalid');vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY','fixture-anon-only');
 rows={latest:result([{...latest}]),team:result([{...admin},{...moderator}]),final:result([{...latest},{...admin},{...moderator}])};
 db.from.mockImplementation((table:string)=>{
  let mode='latest';
  const q:any={select:(fields:string)=>{db.select(table,fields);return q},in:(key:string,values:any)=>{db.in(table,key,values);mode=key==='role'?'team':'final';return q},
   or:(...args:any[])=>{db.or(table,...args);return q},not:(...args:any[])=>{db.not(table,...args);return q},order:(...args:any[])=>{db.order(table,...args);return q},limit:(...args:any[])=>{db.limit(table,...args);return q},
   then:(next:any)=>Promise.resolve(rows[mode]).then(next)};
  return q;
 });db.createClient.mockReturnValue({from:db.from});
});
afterEach(()=>vi.unstubAllEnvs());
describe('public sidebar directory endpoint',()=>{
 test('exact public latest and staff minimal projection with no raw private fields',async()=>{
  const response=await GET(request());expect(response.status).toBe(200);expect(response.headers.get('cache-control')).toBe('private, no-store');
  const body=await response.json();expect(body).toEqual({latest:{id:latest.id,username:latest.username},team:[{id:admin.id,username:admin.username,role:'admin',avatar_url:admin.avatar_url},{id:moderator.id,username:moderator.username,role:'moderator',avatar_url:null}],latestFailed:false,teamFailed:false});
  expect(JSON.stringify(body)).not.toMatch(/PRIVATE_|privacy_prefs|account_status|is_discoverable|created_at/);
  expect(db.createClient).toHaveBeenCalledWith('https://synthetic.invalid','fixture-anon-only',{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
  expect(db.in).toHaveBeenCalledWith('profiles','role',['admin','moderator']);
  expect(db.in).toHaveBeenCalledWith('profiles','id',[latest.id,admin.id,moderator.id]);
  expect(db.limit).toHaveBeenCalledWith('profiles',20);expect(db.limit).toHaveBeenCalledWith('profiles',8);
  expect(db.or.mock.calls.every(([,scope])=>scope.includes('privacy_prefs->>profileVisibility.eq.everyone')&&scope.includes('is_discoverable.eq.true')&&scope.includes('account_status.eq.active'))).toBe(true);
  expect(db.select.mock.calls.every(([,fields])=>!fields.includes('*')&&!fields.includes('notification_prefs')&&!fields.includes('bio'))).toBe(true);
 });
 test('members-only, undiscoverable, inactive, malformed privacy and ordinary account are omitted',async()=>{
  const hidden=[
   {...latest,id:uuid(11),username:'MEMBERS_ONLY',privacy_prefs:{profileVisibility:'members'}},
   {...latest,id:uuid(12),username:'UNDISCOVERABLE',is_discoverable:false},
   {...latest,id:uuid(13),username:'INACTIVE',account_status:'suspended'},
   {...latest,id:uuid(14),username:'UNKNOWN_VISIBILITY',privacy_prefs:{profileVisibility:'unknown'}},
   {...latest,id:uuid(15),username:'BAD_PRIVACY',privacy_prefs:'everyone'},
   {...latest,id:uuid(16),username:'MISSING_PRIVACY',privacy_prefs:undefined},
   {...latest,id:uuid(17),username:'UNKNOWN_DISCOVERY',is_discoverable:undefined},
   {...latest,id:uuid(18),username:'UNKNOWN_ACCOUNT',account_status:undefined}
  ];
  rows.latest=result([...hidden,latest]);
  rows.team=result([...hidden.map(x=>({...x,role:'admin'})),{...latest,id:uuid(19),username:'ORDINARY',role:'user'},admin,moderator]);
  rows.final=result([...rows.latest.data,...rows.team.data.filter((x:any)=>x.id===admin.id||x.id===moderator.id)]);
  const body=await (await GET(request())).json();
  expect(body.latest.id).toBe(latest.id);expect(body.team.map((x:any)=>x.id)).toEqual([admin.id,moderator.id]);
  expect(JSON.stringify(body)).not.toMatch(/MEMBERS_ONLY|UNDISCOVERABLE|INACTIVE|UNKNOWN_|BAD_PRIVACY|MISSING_PRIVACY|ORDINARY/);
 });
 test('documented legacy missing preference key/null account flags retain public staff/member entry',async()=>{
  rows.latest=result([{...latest,privacy_prefs:{},is_discoverable:null,account_status:null}]);
  rows.team=result([{...admin,privacy_prefs:null,is_discoverable:null,account_status:null}]);
  rows.final=result([...rows.latest.data,...rows.team.data]);
  const body=await (await GET(request())).json();expect(body.latest.id).toBe(latest.id);expect(body.team[0].id).toBe(admin.id);
 });
 test('latest opt-out and staff role/status change during recheck never serialize now-private identities',async()=>{
  rows.final=result([{...latest,privacy_prefs:{profileVisibility:'members'}},{...admin,role:'user'},{...moderator,account_status:'suspended'}]);
  expect(await (await GET(request())).json()).toEqual({latest:null,team:[],latestFailed:true,teamFailed:false});
 });
 test('duplicate identities at either lookup and unexpected final row never serialize',async()=>{
  rows.team=result([admin,admin,moderator]);
  rows.final=result([{...latest},{...latest},{...admin},moderator,{...moderator,id:uuid(99),username:'UNEXPECTED'}]);
  const body=await (await GET(request())).json();
  expect(body).toEqual({latest:null,team:[{id:moderator.id,username:moderator.username,role:'moderator',avatar_url:null}],latestFailed:true,teamFailed:false});
 });
 test.each(['latest','team','final'])('%s query failure preserves other verified partial state',async(kind)=>{
  rows[kind]={data:null,error:{message:'synthetic error'}};
  const body=await (await GET(request())).json();
  if(kind==='latest'){expect(body.latest).toBeNull();expect(body.latestFailed).toBe(true);expect(body.team).toHaveLength(2);expect(body.teamFailed).toBe(false);}
  if(kind==='team'){expect(body.team).toEqual([]);expect(body.teamFailed).toBe(true);expect(body.latest.id).toBe(latest.id);expect(body.latestFailed).toBe(false);}
  if(kind==='final'){expect(body).toEqual({latest:null,team:[],latestFailed:true,teamFailed:true});}
 });
 test('genuinely empty public directory known empty without further lookup',async()=>{
  rows.latest=result([]);rows.team=result([]);
  expect(await (await GET(request())).json()).toEqual({latest:null,team:[],latestFailed:false,teamFailed:false});
  expect(db.in.mock.calls.some(c=>c[1]==='id')).toBe(false);
 });
 test('unknown creation date not invented newest, changed creation timestamp fails recheck',async()=>{
  rows.latest=result([{...latest,id:uuid(99),created_at:null},latest]);
  rows.final=result([{...latest,created_at:'2026-01-01T00:00:00Z'},admin,moderator]);
  const body=await (await GET(request())).json();
  expect(body.latest).toBeNull();expect(body.latestFailed).toBe(true);expect(body.team).toHaveLength(2);
 });
});
