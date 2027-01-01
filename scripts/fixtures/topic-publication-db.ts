/** Synthetic test-only topic database, no SDK, external IO, or real identities. */
const id=(n:number)=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
export const ACTOR=id(71),OTHER=id(72),CATEGORY=id(73),REQUEST=id(74);
type Row=Record<string,any>;
export function createTopicFixture(mode='normal'){
 const state={mode,actor:ACTOR as string|null,topics:[] as Row[],attempts:[] as Row[],reads:[] as {table:string;filters:Record<string,unknown>}[],calls:[] as Row[],inserts:0};
 const reset=(m='normal')=>{state.mode=m;state.actor=ACTOR;state.topics=[];state.attempts=[];state.reads=[];state.calls=[];state.inserts=0;};reset(mode);
 const db={auth:{getUser:async()=>({data:{user:state.actor?{id:state.actor}:null},error:null})},from(table:string){
  let op='read',fields='',filters:Record<string,unknown>={},payload:Row={};
  const ok=(data:any)=>({data,error:null});const bad=(message='Synthetic unavailable',code='XX000')=>({data:null,error:{message,code}});
  const run=(single:boolean)=>{
   if(op==='read'){
    state.reads.push({table,filters:{...filters}});
    if(table==='profiles')return ok({id:state.actor,role:'user',account_status:'active'});
    if(table==='categories')return ok([{id:CATEGORY,parent_id:null,is_private:false,name:'Synthetic category',slug:'synthetic-category'}]);
    if(table==='topics'){
     if(state.mode==='read-error'||state.mode==='lost'&&state.inserts>0)return bad();
     const row=state.topics.find(r=>Object.entries(filters).every(([k,v])=>r[k]===v));
     if(state.mode==='wrong-read')return ok(row?{...row,author_id:OTHER}:{id:REQUEST,author_id:OTHER});
     if(state.mode==='private-foreign')return ok(null);
     return ok(row?Object.fromEntries(fields.split(',').map(k=>k.trim()).filter(k=>k in row).map(k=>[k,row[k]])):null);
    }
    throw Error('Unexpected synthetic table '+table);
   }
   if(op!=='insert'||table!=='topics')throw Error('Unexpected synthetic mutation');
   state.attempts.push({...payload});state.inserts++;
   if(state.mode==='slug-collision'&&state.inserts===1)return bad('duplicate key violates unique constraint "topics_slug_key"','23505');
   if(state.mode==='zero')return ok(null);
   if(state.topics.some(r=>r.id===payload.id))return bad('duplicate key violates unique constraint "topics_pkey"','23505');
   if(state.mode==='wrong-echo')return ok({...payload,author_id:OTHER});
   state.topics.push({...payload});
   if(state.mode==='lost'||state.mode==='recoverable-lost')return bad();
   return ok({...payload});
  };
  const q:any={select:(v:string)=>{fields=v;return q;},eq:(k:string,v:any)=>{filters[k]=v;return q;},insert:(v:Row)=>{op='insert';payload={...v};return q;},single:async()=>run(true),maybeSingle:async()=>run(true),then:(a:any,b:any)=>Promise.resolve().then(()=>run(false)).then(a,b)};
  return q;
 }};
 return {state,reset,db};
}
