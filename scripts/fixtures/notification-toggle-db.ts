/** Synthetic account preferences only; no SDK, real identities or external IO. */
export const ACTOR='00000000-0000-4000-8000-000000000111',OTHER='00000000-0000-4000-8000-000000000112';
type Row=Record<string,any>;
const settings=()=>({types:{comment:true,like:true,follow:true,message:true}});
const clone=(v:any)=>JSON.parse(JSON.stringify(v));
const stable=(v:any):string=>JSON.stringify(v,(_key,value)=>value&&typeof value==='object'&&!Array.isArray(value)?Object.fromEntries(Object.keys(value).sort().map(k=>[k,value[k]])):value);
export function createNotificationFixture(){
 const state={actor:ACTOR as string|null,row:{id:ACTOR,notification_prefs:settings(),privacy_prefs:{profileVisibility:'members'}} as Row,attempts:[] as Row[],writes:[] as Row[],calls:[] as Row[],mode:'normal'};
 const reset=()=>{state.actor=ACTOR;state.row={id:ACTOR,notification_prefs:settings(),privacy_prefs:{profileVisibility:'members'}};state.attempts=[];state.writes=[];state.calls=[];state.mode='normal';};
 const db={auth:{getUser:async()=>({data:{user:state.actor?{id:state.actor}:null},error:null})},from(table:string){
  if(table!=='profiles')throw Error('Unexpected synthetic table');
  let op='read',patch:Row={},fields='',filters:Row={},nullFilter:string[]=[];
  const run=()=>{
   if(op==='read'){
    if(state.mode==='read-error')return {data:null,error:{message:'Synthetic failure'}};
    if(state.mode==='wrong-owner')return {data:{id:OTHER,notification_prefs:settings()},error:null};
    return {data:clone(state.row),error:null};
   }
   state.attempts.push({patch:clone(patch),filters:clone(filters),nullFilter:[...nullFilter]});
   if(state.mode==='race')state.row.notification_prefs.types.follow=false;
   const matches=Object.entries(filters).every(([key,value])=>key==='notification_prefs'?stable(state.row[key])===stable(JSON.parse(value)):state.row[key]===value)&&nullFilter.every(key=>state.row[key]===null);
   if(!matches)return {data:null,error:null};
   Object.assign(state.row,clone(patch));state.writes.push(clone(patch));
   const data=Object.fromEntries(fields.split(',').map(k=>[k,state.row[k]]));
   if(state.mode==='missing-unknown-receipt')return {data:{...data,notification_prefs:{types:data.notification_prefs.types}},error:null};
   if(state.mode==='wrong-receipt')return {data:{...data,notification_prefs:{types:{comment:false,like:false,follow:false,message:false}}},error:null};
   return {data:clone(data),error:null};
  };
  const q:any={select:(v:string)=>{fields=v;return q;},eq:(k:string,v:unknown)=>{filters[k]=v;return q;},is:(k:string,v:unknown)=>{if(v!==null)throw Error('Synthetic unexpected IS');nullFilter.push(k);return q;},update:(p:Row)=>{op='update';patch=p;return q;},maybeSingle:async()=>run()};return q;
 }};
 return {state,reset,db};
}
