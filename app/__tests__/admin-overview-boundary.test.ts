import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import AdminPage from '../admin/page';
type Role='admin'|'moderator'|'denied';
type Result={count:number|null,error:unknown};
const f=vi.hoisted(()=>({
 role:'admin' as Role,
 locale:'tr',
 rejection:'',
 countError:'',
 synchronous:'',
 calls:[] as {client:string;table:string;field:string;options:unknown;filter?:[string,unknown]}[],
}));
vi.mock('next-intl/server',()=>({getLocale:async()=>f.locale}));
vi.mock('next/link',()=>({default:({children,href}:any)=>children}));
vi.mock('@/lib/admin-access',()=>({getStaffAccess:async()=>f.role==='denied'?null:{id:'synthetic-staff',role:f.role}}));
function result(client:string,table:string,field:string,options:unknown,filter?:[string,unknown]):Promise<Result>{
 f.calls.push({client,table,field,options,filter});
 const key=client+':'+table;
 if(f.synchronous===key)throw Error('Synthetic query construction error');
 if(f.rejection===key)return Promise.reject(Error('Synthetic rejected count'));
 return Promise.resolve({count:client==='ordinary'?({profiles:11,topics:22,comments:33,categories:44} as Record<string,number>)[table]:({reports:55,profiles:66,badges:77} as Record<string,number>)[table],error:f.countError===key?{message:'Synthetic error'}:null});
}
vi.mock('@/lib/supabase/server',()=>({createClient:async()=>({from:(table:string)=>({select:(field:string,options:unknown)=>result('ordinary',table,field,options)})})}));
vi.mock('@/lib/supabase-server',()=>({supabaseServer:{from:(table:string)=>({select:(field:string,options:unknown)=>table==='badges'?result('service',table,field,options):{eq:(filter:string,value:unknown)=>result('service',table,field,options,[filter,value])}})}}));
beforeEach(()=>{f.role='admin';f.locale='tr';f.rejection='';f.countError='';f.synchronous='';f.calls=[];vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY','synthetic-configured')});
afterEach(()=>vi.unstubAllEnvs());
async function counts(){
 const result=await AdminPage();
 if(!result)return [];
 const html=renderToStaticMarkup(result);
 return [...html.matchAll(/<dd><span(?: [^>]*)?>([^<]+)<\/span>/g)].map(m=>m[1]);
}
describe('admin overview role-scoped independent counts',()=>{
 it.each(['reports','profiles','badges'])('isolates rejection of %s',async(table)=>{
  f.rejection='service:'+table;
  const expected=['11','22','33','44','55','66','77'];expected[4+['reports','profiles','badges'].indexOf(table)]='—';
  expect(await counts()).toEqual(expected);
 });
 it('isolates synchronous query construction rejection',async()=>{
  f.synchronous='service:reports';
  expect(await counts()).toEqual(['11','22','33','44','—','66','77']);
 });
 it('isolates returned error while retaining successful exact counts',async()=>{
  f.countError='service:profiles';
  expect(await counts()).toEqual(['11','22','33','44','55','—','77']);
 });
 it('preserves ordinary count failure and distinguishes it from zero',async()=>{
  f.rejection='ordinary:topics';
  expect(await counts()).toEqual(['11','—','33','44','55','66','77']);
 });
 it('moderator never requests admin-only badge or verification counts',async()=>{
  f.role='moderator';f.rejection='service:profiles';
  expect(await counts()).toEqual(['11','22','33','44','55']);
  expect(f.calls.filter(c=>c.client==='service').map(c=>c.table)).toEqual(['reports']);
 });
 it('keeps moderator valid metrics if reports fail',async()=>{
  f.role='moderator';f.rejection='service:reports';
  expect(await counts()).toEqual(['11','22','33','44','—']);
  expect(f.calls.filter(c=>c.client==='service').map(c=>c.table)).toEqual(['reports']);
 });
 it('no service configuration means no privileged reads',async()=>{
  vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY','');
  expect(await counts()).toEqual(['11','22','33','44','—','—','—']);
  expect(f.calls.filter(c=>c.client==='service')).toEqual([]);
 });
 it('denied actor triggers no read, including after previous valid actor render',async()=>{
  expect(await counts()).toHaveLength(7);f.role='denied';f.calls=[];
  expect(await AdminPage()).toBeNull();expect(f.calls).toEqual([]);
 });
 it('retains exact projection, filters, and existing independent role-scoped count logic',async()=>{
  expect(await counts()).toEqual(['11','22','33','44','55','66','77']);
  expect(f.calls.every(c=>c.field==='id'&&JSON.stringify(c.options)==='{"count":"exact","head":true}'||c.field==='id'&&JSON.stringify(c.options)==='{"head":true,"count":"exact"}')).toBe(true);
  expect(f.calls.filter(c=>c.client==='service').map(c=>[c.table,c.filter])).toEqual([['reports',['status','pending']],['profiles',['is_verified',true]],['badges',undefined]]);
 });
});
