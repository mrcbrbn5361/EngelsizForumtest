/** Synthetic test-only database. No SDK, credentials, external I/O or actual user records. */
const id=(n:number)=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
export const SYN_ACTOR=id(1),SYN_TARGET=id(2),SYN_OTHER=id(3),SYN_EXISTING=id(4),SYN_MISSING=id(9);
type Row=Record<string,any>;
const profile=(id:string,username:string)=>({id,username,full_name:username,avatar_url:null,last_seen_at:null,account_status:'active'});
export function createSyntheticDirectDb(initial='normal'){
 const state={
  mode:initial,startCalls:0,actor:SYN_ACTOR as string|null,profiles:[profile(SYN_ACTOR,'synthetic_actor'),profile(SYN_TARGET,'synthetic_target'),profile(SYN_OTHER,'synthetic_other')] as Row[],
  conversations:[] as Row[],members:[] as Row[],writes:[] as {table:string;op:string;rows:Row[]}[],queries:[] as {table:string;fields:string;filters:unknown[]}[],
 };
 function reset(mode='normal'){
  state.mode=mode;state.startCalls=0;state.actor=SYN_ACTOR;state.profiles=[profile(SYN_ACTOR,'synthetic_actor'),profile(SYN_TARGET,'synthetic_target'),profile(SYN_OTHER,'synthetic_other')];state.conversations=[];state.members=[];state.writes=[];state.queries=[];
  if(mode==='legacy-null')state.profiles[1].account_status=null;
  if(mode==='inactive')state.profiles[1].account_status='suspended';
  if(mode==='unknown-status')delete state.profiles[1].account_status;
  if(mode==='uuid-fallback')state.profiles[2].username=SYN_MISSING;
  if(['existing','group','missing-conversation','wrong-common','wrong-pair','pair-error','partial-pair'].includes(mode)){
   if(mode!=='missing-conversation')state.conversations=[{id:SYN_EXISTING}];
   state.members=[{conversation_id:SYN_EXISTING,user_id:SYN_ACTOR},{conversation_id:SYN_EXISTING,user_id:SYN_TARGET}];
   if(mode==='group')state.members.push({conversation_id:SYN_EXISTING,user_id:SYN_OTHER});
  }
 }
 reset(initial);
 const db={from(table:string){
  let op='read',fields='',payload:Row[]=[],filters:Array<{kind:string;key:string;value:any}>=[],exact=false;
  const match=(r:Row)=>filters.every(f=>f.kind==='in'?f.value.includes(r[f.key]):r[f.key]===f.value);
  const project=(row:Row)=>fields?Object.fromEntries(fields.split(',').map(k=>k.trim()).filter(k=>Object.prototype.hasOwnProperty.call(row,k)).map(k=>[k,row[k]])):row;
  const ok=(data:any,count?:number)=>({data,error:null,count:exact?count:null});
  const bad=(data:any=null)=>({data,error:{code:'SYNTHETIC_ERROR',message:'Synthetic failure'},count:null});
  const run=(single:boolean)=>{
   state.queries.push({table,fields,filters});
   if(op==='read'){
    let rows:Row[]=[];
    if(table==='profiles'){
     rows=state.profiles.filter(match);
     if(state.mode==='wrong-target'&&filters.some(f=>f.key==='id'&&f.value===SYN_TARGET))rows=[state.profiles[2]];
     if(state.mode==='target-error')return bad(single?rows[0]||null:rows);
    }else if(table==='conversations')rows=state.conversations.filter(match);
    else if(table==='conversation_members'){
     rows=state.members.filter(match);
     const own=filters.some(f=>f.key==='user_id'&&f.value===SYN_ACTOR)&&!filters.some(f=>f.key==='conversation_id');
     const common=filters.some(f=>f.key==='user_id'&&f.value===SYN_TARGET)&&filters.some(f=>f.kind==='in');
     const pair=filters.some(f=>f.key==='conversation_id'&&f.kind==='eq')&&!filters.some(f=>f.key==='user_id');
     if(own&&state.mode==='own-error')return bad([]);
     if(own&&state.mode==='incomplete-own')return {data:[],error:null,count:1};
     if(own&&state.mode==='wrong-own')rows=[{conversation_id:SYN_EXISTING,user_id:SYN_OTHER}];
     if(common&&state.mode==='wrong-common')rows=[{conversation_id:SYN_EXISTING,user_id:SYN_OTHER}];
     if(pair&&state.mode==='pair-error')return bad(rows);
     if(pair&&['partial-pair','final-pair-missing'].includes(state.mode))rows=rows.filter(r=>r.user_id!==SYN_TARGET);
     if(pair&&state.mode==='wrong-pair')rows=rows.map(r=>r.user_id===SYN_TARGET?{...r,user_id:SYN_OTHER}:r);
    }else if(table==='messages'||table==='voice_messages')rows=[];
    else throw Error('unexpected synthetic table: '+table);
    const data=rows.map(project);return single?data.length>1?bad():ok(data[0]??null,data.length):ok(data,data.length);
   }
   if(op==='delete'){state.writes.push({table,op,rows:[]});return ok(null);}
   state.writes.push({table,op,rows:payload.map(r=>({...r}))});
   if(table==='conversations'){
    if(state.mode==='zero-conversation')return single?ok(null):ok([]);
    state.conversations.push(...payload);
    if(state.mode==='wrong-conversation-receipt')return single?ok({id:SYN_OTHER}):ok([{id:SYN_OTHER}]);
   }else if(table==='conversation_members'){
    if(state.mode==='zero-members')return single?ok(null):ok([]);
    state.members.push(...payload);
    if(state.mode==='wrong-member-receipt')return single?ok({conversation_id:SYN_MISSING,user_id:SYN_OTHER}):ok([{conversation_id:SYN_MISSING,user_id:SYN_OTHER}]);
    if(state.mode==='member-insert-error')return bad();
   }else throw Error('unexpected synthetic write: '+table);
   return fields?(single?ok(project(payload[0])):ok(payload.map(project),payload.length)):ok(null);
  };
  const q:any={
   select:(v:string,options?:{count?:string})=>{fields=v;exact=options?.count==='exact';return q;},
   eq:(key:string,value:any)=>{filters.push({kind:'eq',key,value});return q;},
   in:(key:string,value:any[])=>{filters.push({kind:'in',key,value});return q;},
   order:()=>q,limit:()=>q,
   insert:(row:Row|Row[])=>{op='insert';payload=Array.isArray(row)?row:[row];return q;},
   delete:()=>{op='delete';return q;},
   maybeSingle:async()=>run(true),then:(okFn:any,badFn:any)=>Promise.resolve().then(()=>run(false)).then(okFn,badFn),
  };return q;
 }};
 return {state,reset,db};
}
