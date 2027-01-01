/** Synthetic reply test adapter. No actual auth, provider, database or external I/O. */
const id=(n:number)=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
export const ACTOR=id(81),OTHER=id(82),CATEGORY=id(83),TOPIC=id(84),REQUEST=id(85),PARENT=id(86);
type Row=Record<string,any>;
const author=(user:string)=>({id:user,username:user===ACTOR?'synthetic_actor':'synthetic_other',avatar_url:null,role:'user',level:1,xp:0,full_name:null});
export function createReplyFixture(mode='normal'){
 const state={mode,actor:ACTOR as string|null,comments:[] as Row[],attempts:[] as Row[],reads:[] as {table:string;filters:Record<string,unknown>}[],calls:[] as Row[],effects:[] as Row[],inserts:0};
 const reset=(m='normal')=>{state.mode=m;state.actor=ACTOR;state.comments=[];state.attempts=[];state.reads=[];state.calls=[];state.effects=[];state.inserts=0;};reset(mode);
 const db={auth:{getUser:async()=>({data:{user:state.actor?{id:state.actor}:null},error:null})},from(table:string){
  let op='read',fields='',filters:Record<string,unknown>={},payload:Row={};
  const ok=(data:any)=>({data,error:null});const bad=(message='Synthetic unavailable',code='XX000')=>({data:null,error:{message,code}});
  const run=(single:boolean)=>{
   if(op==='read'){
    state.reads.push({table,filters:{...filters}});
    if(table==='profiles')return ok({id:state.actor,role:'user',account_status:'active'});
    if(table==='topics')return ok({id:TOPIC,category_id:CATEGORY,community_id:null,is_locked:false});
    if(table==='categories')return ok([{id:CATEGORY,parent_id:null,is_private:false}]);
    if(table==='comments'){
     if(fields==='id,topic_id,visibility')return ok({id:PARENT,topic_id:TOPIC,visibility:null});
     if(state.mode==='read-error'||state.mode==='lost'&&state.inserts>0)return bad();
     const row=state.comments.find(r=>Object.entries(filters).every(([k,v])=>r[k]===v));
     if(state.mode==='wrong-read')return ok(row?{...row,author_id:OTHER}:{id:REQUEST,author_id:OTHER});
     if(state.mode==='private-foreign')return ok(null);
     return ok(row??null);
    }
    throw Error('Unexpected synthetic table '+table);
   }
   if(op!=='insert'||table!=='comments')throw Error('Unexpected synthetic mutation');
   state.attempts.push({...payload});state.inserts++;
   if(state.mode==='zero')return ok(null);
   if(state.comments.some(r=>r.id===payload.id))return bad('duplicate key violates unique constraint "comments_pkey"','23505');
   if(state.mode==='wrong-echo')return ok({...payload,visibility:null,author:author(OTHER),author_id:OTHER});
   const row={...payload,visibility:null,author:author(payload.author_id)};state.comments.push(row);
   if(state.mode==='lost'||state.mode==='recoverable-lost')return bad();
   return ok(row);
  };
  const q:any={select:(v:string)=>{fields=v;return q;},eq:(k:string,v:any)=>{filters[k]=v;return q;},insert:(v:Row)=>{op='insert';payload={...v};return q;},maybeSingle:async()=>run(true),then:(a:any,b:any)=>Promise.resolve().then(()=>run(false)).then(a,b)};
  return q;
 }};
 return {state,reset,db};
}
