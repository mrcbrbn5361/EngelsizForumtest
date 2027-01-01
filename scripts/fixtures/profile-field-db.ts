/** Synthetic profile test store. No SDK, actual account, database or network. */
export const ACTOR='00000000-0000-4000-8000-000000000091',OTHER='00000000-0000-4000-8000-000000000092';
type Row=Record<string,any>;
const profile=(id:string)=>({id,username:id===ACTOR?'synthetic_actor':'synthetic_other',full_name:'Synthetic member',bio:'Original synthetic bio',role:'user',account_status:'active',avatar_url:null,level:1,xp:0});
export function createProfileFieldFixture(){
 const state={actor:ACTOR as string|null,rows:[profile(ACTOR),profile(OTHER)] as Row[],attempts:[] as Row[],writes:[] as Row[],calls:[] as Row[],mode:'normal'};
 const reset=()=>{state.actor=ACTOR;state.rows=[profile(ACTOR),profile(OTHER)];state.attempts=[];state.writes=[];state.calls=[];state.mode='normal';};
 const db={auth:{getUser:async()=>({data:{user:state.actor?{id:state.actor}:null},error:null})},from(table:string){
  if(table!=='profiles')throw Error('Unexpected synthetic table');
  let patch:Row={},op='read',filters:Record<string,unknown>={},fields='';
  const run=()=>{
   if(op==='update'){
    state.attempts.push({patch:{...patch},filters:{...filters}});
    if(state.mode==='race')state.rows[0].bio='Newer between query and update';
    const row=state.rows.find(r=>Object.entries(filters).every(([key,value])=>r[key]===value));
    if(!row)return {data:null,error:null};
    Object.assign(row,patch);state.writes.push({id:row.id,patch:{...patch}});
    if(state.mode==='wrong-receipt')return {data:{...row,id:OTHER},error:null};
    return {data:Object.fromEntries(fields.split(',').map(k=>[k,row[k]])),error:null};
   }
   return {data:state.rows.find(r=>Object.entries(filters).every(([key,value])=>r[key]===value))??null,error:null};
  };
  const q:any={update:(p:Row)=>{op='update';patch=p;return q;},eq:(k:string,v:unknown)=>{filters[k]=v;return q;},is:(k:string,v:unknown)=>{filters[k]=v;return q;},select:(v:string)=>{fields=v;return q;},maybeSingle:async()=>run()};
  return q;
 }};
 return {state,reset,db};
}
