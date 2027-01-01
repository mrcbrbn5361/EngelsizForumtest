/** Synthetic test-only database. No SDK, credentials, external I/O or actual user records. */
const id=(n:number)=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
export const SYN_ACTOR=id(1),SYN_TARGET=id(2),SYN_OTHER=id(3),SYN_EXISTING=id(4),SYN_MISSING=id(9);
type Row=Record<string,any>;
const profile=(id:string,username:string)=>({id,username,full_name:username,avatar_url:null,last_seen_at:null,account_status:'active',notification_prefs:null});
export function createSyntheticDirectDb(initial='normal'){
 const state={
  mode:initial,startCalls:0,sendCalls:0,actor:SYN_ACTOR as string|null,profiles:[profile(SYN_ACTOR,'synthetic_actor'),profile(SYN_TARGET,'synthetic_target'),profile(SYN_OTHER,'synthetic_other')] as Row[],
  conversations:[] as Row[],members:[] as Row[],messages:[] as Row[],notifications:[] as Row[],writes:[] as {table:string;op:string;rows:Row[]}[],queries:[] as {table:string;fields:string;filters:unknown[]}[],
 };
 function reset(mode='normal'){
  state.mode=mode;state.startCalls=0;state.sendCalls=0;state.actor=SYN_ACTOR;state.profiles=[profile(SYN_ACTOR,'synthetic_actor'),profile(SYN_TARGET,'synthetic_target'),profile(SYN_OTHER,'synthetic_other')];state.conversations=[];state.members=[];state.messages=[];state.notifications=[];state.writes=[];state.queries=[];
  if(mode.startsWith('send-')){
   state.conversations=[{id:SYN_EXISTING,created_at:'2027-01-01T00:00:00Z',updated_at:'2027-01-01T00:00:00Z'}];
   state.members=[{conversation_id:SYN_EXISTING,user_id:SYN_ACTOR},{conversation_id:SYN_EXISTING,user_id:SYN_TARGET}];
  }
  if(mode.startsWith('history-')){
   state.conversations=[{id:SYN_EXISTING,created_at:'2027-01-01T00:00:00Z',updated_at:'2027-01-01T00:00:00Z'}];
   state.members=[{conversation_id:SYN_EXISTING,user_id:SYN_ACTOR},{conversation_id:SYN_EXISTING,user_id:SYN_TARGET}];
   if(mode==='history-group')state.members.push({conversation_id:SYN_EXISTING,user_id:SYN_OTHER});
   if(mode!=='history-empty')state.messages=[{id:id(21),conversation_id:SYN_EXISTING,sender_id:mode==='history-group'?SYN_OTHER:SYN_TARGET,content:'Synthetic history message',created_at:'2027-01-01T00:00:00Z',read_at:null}];
  }
  if(mode.startsWith('list-')){
   state.conversations=[{id:SYN_EXISTING,created_at:'2027-01-01T00:00:00Z',updated_at:'2027-01-01T00:00:00Z'}];
   state.members=[{conversation_id:SYN_EXISTING,user_id:SYN_ACTOR},{conversation_id:SYN_EXISTING,user_id:SYN_TARGET}];
   if(['list-group','list-incomplete-nested','list-members-count-capped'].includes(mode))state.members.push({conversation_id:SYN_EXISTING,user_id:SYN_OTHER});
   if(mode!=='list-empty-message')state.messages=[{id:id(20),conversation_id:SYN_EXISTING,sender_id:SYN_TARGET,content:'Synthetic verified message',created_at:'2027-01-01T00:00:00Z',read_at:null}];
  }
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
  const match=(r:Row)=>filters.every(f=>f.kind==='in'?f.value.includes(r[f.key]):f.kind==='neq'?r[f.key]!==f.value:r[f.key]===f.value);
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
    }else if(table==='conversations'){
     rows=state.conversations.filter(match);
     if(!fields.includes('members:conversation_members')){
      if(state.mode==='history-missing-conversation')rows=[];
      if(state.mode==='history-wrong-conversation')rows=[{id:SYN_MISSING}];
     }
     if(fields.includes('members:conversation_members')){
      if(state.mode==='list-missing-conversation')rows=[];
      if(state.mode==='list-foreign-conversation')rows=[{...rows[0],id:SYN_MISSING}];
      if(state.mode==='list-duplicate-conversation')rows=[...rows,...rows];
      const data=rows.map(r=>{
       let members:{user_id:string;user:Row|Row[]|null|undefined}[]=state.members.filter(m=>m.conversation_id===r.id||state.mode==='list-foreign-conversation').map(m=>({user_id:m.user_id,user:state.profiles.find(p=>p.id===m.user_id)}));
       if(state.mode==='list-incomplete-nested')members=members.filter(m=>m.user_id!==SYN_OTHER);
       if(state.mode==='list-no-actor')members=members.filter(m=>m.user_id!==SYN_ACTOR);
       if(state.mode==='list-duplicate-member')members=[...members,...members];
       if(state.mode==='list-deleted-profile')members=members.map(m=>m.user_id===SYN_TARGET?{...m,user:null}:m);
       if(state.mode==='list-wrong-profile')members=members.map(m=>m.user_id===SYN_TARGET?{...m,user:state.profiles[2]}:m);
       if(state.mode==='list-array-profile'||state.mode==='list-ambiguous-profile')members=members.map(m=>({...m,user:state.mode==='list-array-profile'?[m.user]:[m.user,state.profiles[2]]}) as any);
       let messages=state.messages.filter(m=>m.conversation_id===r.id||state.mode==='list-foreign-conversation').slice(-1);
       if(state.mode==='list-wrong-message-conv')messages=messages.map(m=>({...m,conversation_id:SYN_MISSING}));
       if(state.mode==='list-wrong-message-sender')messages=messages.map(m=>({...m,sender_id:SYN_OTHER}));
       if(state.mode==='list-duplicate-message')messages=[...messages,...messages];
       return {...r,members,messages:state.mode==='list-null-messages'?null:messages.map(m=>fields.includes('messages(id,conversation_id')?m:Object.fromEntries(Object.entries(m).filter(([k])=>k!=='conversation_id')))};
      });
      return ok(data,state.mode==='list-capped-conversations'?data.length+1:data.length);
     }
    }
    else if(table==='conversation_members'){
     rows=state.members.filter(match);
     const own=filters.some(f=>f.key==='user_id'&&f.value===SYN_ACTOR)&&!filters.some(f=>f.key==='conversation_id');
     const common=filters.some(f=>f.key==='user_id'&&f.value===SYN_TARGET)&&filters.some(f=>f.kind==='in');
     const pair=filters.some(f=>f.key==='conversation_id'&&f.kind==='eq')&&!filters.some(f=>f.key==='user_id');
     if(filters.some(f=>f.key==='conversation_id'&&f.kind==='in')&&!filters.some(f=>f.key==='user_id')&&state.mode==='list-members-count-capped')return ok(rows.slice(0,2),rows.length);
     const member=filters.some(f=>f.key==='conversation_id'&&f.kind==='eq')&&filters.some(f=>f.key==='user_id'&&f.kind==='eq');
     const sendRead=state.queries.some(q=>q.table==='messages'&&(q.filters as any[]).some(f=>f.key==='id'&&f.kind==='eq'));
     const sendWrote=state.writes.some(w=>w.table==='messages');
     if(member&&state.sendCalls>0){
      if(state.mode==='send-revoked-during-effects'&&state.writes.some(w=>w.table==='conversations'&&w.op==='update'))rows=[];

      if(sendRead&&['send-revoked-before','send-existing-revoked'].includes(state.mode)||sendWrote&&['send-revoked-after','send-lost-revoked'].includes(state.mode))rows=[];
      if(sendRead&&state.mode==='send-member-error-before'||sendWrote&&state.mode==='send-member-error-after')return bad({conversation_id:SYN_EXISTING,user_id:SYN_ACTOR});
      if(sendRead&&state.mode==='send-wrong-member-before'||sendWrote&&state.mode==='send-wrong-member-after')rows=[{conversation_id:SYN_EXISTING,user_id:SYN_OTHER}];
     }
     if(member&&state.mode==='history-owner-error')return bad({conversation_id:SYN_EXISTING,user_id:SYN_ACTOR});
     if(member&&state.mode==='history-wrong-owner')rows=[{conversation_id:SYN_EXISTING,user_id:SYN_OTHER}];
     if(member&&state.mode==='history-wrong-owner-conv')rows=[{conversation_id:SYN_MISSING,user_id:SYN_ACTOR}];
     if(pair&&state.mode==='history-missing-member')rows=rows.filter(r=>r.user_id!==SYN_ACTOR);
     if(pair&&state.mode==='history-member-capped')return ok(rows.slice(0,1),rows.length);
     if(pair&&state.mode==='history-duplicate-member')rows=[...rows,...rows];
     if(pair&&state.mode==='history-wrong-member-conv')rows=rows.map(r=>({...r,conversation_id:SYN_MISSING}));
     if(pair&&state.mode==='history-revoked'&&state.queries.some(q=>q.table==='messages'))rows=rows.filter(r=>r.user_id!==SYN_ACTOR);
     if(own&&state.mode==='list-own-error-data')return bad(rows);
     if(own&&state.mode==='list-own-null')return ok(null,0);
     if(own&&state.mode==='list-own-capped')return ok([],1);
     if(own&&state.mode==='list-wrong-owner')rows=rows.map(r=>({...r,user_id:SYN_OTHER}));
     if(own&&state.mode==='list-duplicate-owner')rows=[...rows,...rows];
     if(own&&state.mode==='own-error')return bad([]);
     if(own&&state.mode==='incomplete-own')return {data:[],error:null,count:1};
     if(own&&state.mode==='wrong-own')rows=[{conversation_id:SYN_EXISTING,user_id:SYN_OTHER}];
     if(common&&state.mode==='wrong-common')rows=[{conversation_id:SYN_EXISTING,user_id:SYN_OTHER}];
     if(pair&&state.mode==='pair-error')return bad(rows);
     if(pair&&['partial-pair','final-pair-missing'].includes(state.mode))rows=rows.filter(r=>r.user_id!==SYN_TARGET);
     if(pair&&state.mode==='wrong-pair')rows=rows.map(r=>r.user_id===SYN_TARGET?{...r,user_id:SYN_OTHER}:r);
    }else if(table==='messages'){
     rows=state.messages.filter(match);
     if(state.mode==='history-message-null')return ok(null,0);
     if(state.mode==='history-message-capped')return ok(rows,rows.length+1);
     if(state.mode==='history-message-wrong-conv')rows=rows.map(r=>({...r,conversation_id:SYN_MISSING}));
     if(state.mode==='history-message-wrong-sender')rows=rows.map(r=>({...r,sender_id:SYN_OTHER}));
     if(state.mode==='history-message-duplicate')rows=[...rows,...rows];
     if(state.mode==='history-message-invalid-id')rows=rows.map(r=>({...r,id:'invalid'}));
     if(state.mode==='history-message-invalid-content')rows=rows.map(r=>({...r,content:null}));
    }else if(table==='voice_messages')rows=[];
    else throw Error('unexpected synthetic table: '+table);
    const data=rows.map(project);return single?data.length>1?bad():ok(data[0]??null,data.length):ok(data,data.length);
   }
   if(op==='delete'){state.writes.push({table,op,rows:[]});return ok(null);}
   state.writes.push({table,op,rows:payload.map(r=>({...r}))});
   if(table==='conversations'){
    if(op==='update'){state.conversations=state.conversations.map(r=>match(r)?{...r,...payload[0]}:r);return ok(null);}
    if(state.mode==='zero-conversation')return single?ok(null):ok([]);
    state.conversations.push(...payload);
    if(state.mode==='wrong-conversation-receipt')return single?ok({id:SYN_OTHER}):ok([{id:SYN_OTHER}]);
   }else if(table==='conversation_members'){
    if(state.mode==='zero-members')return single?ok(null):ok([]);
    state.members.push(...payload);
    if(state.mode==='wrong-member-receipt')return single?ok({conversation_id:SYN_MISSING,user_id:SYN_OTHER}):ok([{conversation_id:SYN_MISSING,user_id:SYN_OTHER}]);
    if(state.mode==='member-insert-error')return bad();
   }else if(table==='messages'){
    if(state.mode==='send-zero')return ok(null);
    if(state.messages.some(r=>r.id===payload[0]?.id))return bad();
    const row={...payload[0],read_at:null};state.messages.push(row);
    if(['send-lost','send-lost-revoked'].includes(state.mode))return bad();
    return single?ok(project(row)):ok([project(row)],1);
   }else if(table==='notifications'){state.notifications.push(...payload);return ok(null);}
   else throw Error('unexpected synthetic write: '+table);
   return fields?(single?ok(project(payload[0])):ok(payload.map(project),payload.length)):ok(null);
  };
  const q:any={
   select:(v:string,options?:{count?:string})=>{fields=v;exact=options?.count==='exact';return q;},
   eq:(key:string,value:any)=>{filters.push({kind:'eq',key,value});return q;},
   in:(key:string,value:any[])=>{filters.push({kind:'in',key,value});return q;},
   neq:(key:string,value:any)=>{filters.push({kind:'neq',key,value});return q;},
   update:(row:Row)=>{op='update';payload=[row];return q;},
   order:()=>q,limit:()=>q,
   insert:(row:Row|Row[])=>{op='insert';payload=Array.isArray(row)?row:[row];return q;},
   delete:()=>{op='delete';return q;},
   maybeSingle:async()=>run(true),then:(okFn:any,badFn:any)=>Promise.resolve().then(()=>run(false)).then(okFn,badFn),
  };return q;
 }};
 return {state,reset,db};
}
