import { beforeEach, describe, expect, it, vi } from 'vitest';

type Row = Record<string, any>;

const db: { topics: Row[]; threads: Row[]; profiles: Row[]; threadsIsView: boolean } = {
  topics: [],
  threads: [],
  profiles: [],
  threadsIsView: false,
};
let currentUserId: string | null = null;

/**
 * Returns the rows a table exposes; a `threads` view mirrors `topics`.
 */
function rowsOf(table: string): Row[] {
  if (table === 'threads' && db.threadsIsView) return db.topics;
  return (db as any)[table];
}

/**
 * Minimal stand-in for the Supabase query builder used by deleteTopicAction.
 */
const readErrors: Record<string, {code:string;message:string} | undefined> = {};
let mutateBeforeDelete: ((table:string)=>void) | null = null;
const deletionCalls: Array<{table:string;filters:Record<string,unknown>}> = [];
const verifyErrors: Record<string, {code:string;message:string} | undefined> = {};

function fakeFrom(table: string) {
  const filters: Record<string,unknown> = {};
  let selected = '';
  let deleting = false;
  const query = {
    select(columns:string) { selected=columns; return query; },
    eq(col:string,val:unknown) {filters[col]=val;return query;},
    async maybeSingle() {
      return {data:rowsOf(table).find(r=>Object.entries(filters).every(([key,value])=>r[key]===value))??null,
        error:(selected==='id' ? verifyErrors[table] : undefined) || readErrors[table] || null};
    },
    delete() {deleting=true;return query;},
    then(resolve:(x:{error:null})=>unknown) {
      if (!deleting) throw Error('Unexpected query without delete');
      deletionCalls.push({table,filters:{...filters}});
      mutateBeforeDelete?.(table);
      if (!(table==='threads'&&db.threadsIsView)) {
        (db as any)[table]=(db as any)[table].filter((row:Row)=>!Object.entries(filters).every(([key,value])=>row[key]===value));
      }
      return Promise.resolve({error:null}).then(resolve);
    }
  };
  return query;
}

vi.mock('next/headers', () => ({ cookies: async () => ({ getAll: () => [], set: () => {} }) }));
vi.mock('next/cache', () => ({ revalidatePath: () => {} }));
vi.mock('@supabase/ssr', () => ({
  createServerClient: () => ({
    auth: {
      getUser: async () => ({
        data: { user: currentUserId ? { id: currentUserId } : null },
        error: currentUserId ? null : { message: 'no session' },
      }),
    },
  }),
}));
vi.mock('@/lib/supabase-server', () => ({
  supabaseServer: {},
  getSupabaseServer: () => ({ from: fakeFrom }),
}));

const { deleteTopicAction } = await import('@/app/actions');

const TOPIC = 't-1';

describe('deleteTopicAction', () => {
  beforeEach(() => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://example.supabase.co';
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'anon';
    db.topics = [{ id: TOPIC, author_id: 'author' }];
    db.threads = [{ id: TOPIC, author_id: 'author' }];
    db.profiles = [
      { id: 'author', role: 'user' },
      { id: 'other', role: 'user' },
      { id: 'mod', role: 'moderator', account_status:'active' },
      { id: 'admin', role: 'admin', account_status:'active' },
    ];
    db.threadsIsView = false;
    for(const key of Object.keys(readErrors))delete readErrors[key];
    for(const key of Object.keys(verifyErrors))delete verifyErrors[key];
    deletionCalls.length=0;mutateBeforeDelete=null;
    currentUserId = 'author';
  });

  it('rejects a stale staff UI identity before destructive mutation',async()=>{
    currentUserId='mod';
    const call=deleteTopicAction as unknown as (id:string,expected:string,staffOnly?:boolean)=>Promise<{success:boolean}>;
    expect((await call(TOPIC,'admin',true)).success).toBe(false);
    expect(deletionCalls).toHaveLength(0);
  });

  it('removes the topic from both topics and a separate threads table', async () => {
    const result = await deleteTopicAction(TOPIC,currentUserId||'');
    expect(result).toEqual({ success: true });
    expect(db.topics).toHaveLength(0);
    expect(db.threads).toHaveLength(0);
  });

  it('works when threads is a view over topics', async () => {
    db.threadsIsView = true;
    const result = await deleteTopicAction(TOPIC,currentUserId||'');
    expect(result.success).toBe(true);
    expect(db.topics).toHaveLength(0);
  });

  it('removes a topic that only exists in the threads table', async () => {
    db.topics = [];
    const result = await deleteTopicAction(TOPIC,currentUserId||'');
    expect(result.success).toBe(true);
    expect(db.threads).toHaveLength(0);
  });

  it('lets a moderator delete someone else\'s topic', async () => {
    currentUserId = 'mod';
    expect((await deleteTopicAction(TOPIC,currentUserId||'')).success).toBe(true);
  });

  it('refuses a user who is neither the author nor staff', async () => {
    currentUserId = 'other';
    const result = await deleteTopicAction(TOPIC,currentUserId||'');
    expect(result.success).toBe(false);
    expect(db.topics).toHaveLength(1);
    expect(db.threads).toHaveLength(1);
  });

  it('refuses an anonymous request', async () => {
    currentUserId = null;
    expect((await deleteTopicAction(TOPIC,currentUserId||'')).success).toBe(false);
    expect(db.topics).toHaveLength(1);
  });

  it('reports a missing topic instead of claiming success', async () => {
    db.topics = [];
    db.threads = [];
    const result = await deleteTopicAction(TOPIC,currentUserId||'');
    expect(result.success).toBe(false);
  });
  it('lets an active administrator delete another author’s topic', async()=>{
    currentUserId='admin';
    expect((await deleteTopicAction(TOPIC,currentUserId||'')).success).toBe(true);
    expect(db.topics).toHaveLength(0);
    expect(db.threads).toHaveLength(0);
  });

  it.each(['suspended','banned','disabled','unknown',''])('denies explicit nonactive staff status %s',async(status)=>{
    for(const actor of ['mod','admin']){
      currentUserId=actor;
      db.profiles.find(p=>p.id===actor)!.account_status=status;
      expect((await deleteTopicAction(TOPIC,currentUserId||'')).success).toBe(false);
    }
    expect(deletionCalls).toHaveLength(0);
    expect(db.topics).toHaveLength(1);expect(db.threads).toHaveLength(1);
  });

  it('retains existing compatibility for legacy null account status',async()=>{
    currentUserId='mod';db.profiles.find(p=>p.id==='mod')!.account_status=null;
    expect((await deleteTopicAction(TOPIC,currentUserId||'')).success).toBe(true);
  });

  it('does not grant staff authority when profile query also returns an error',async()=>{
    currentUserId='mod';readErrors.profiles={code:'PGRST500',message:'synthetic profile failure'};
    expect((await deleteTopicAction(TOPIC,currentUserId||'')).success).toBe(false);
    expect(deletionCalls).toHaveLength(0);
  });

  it('denies an owner whose same-ID rows have different owners before mutation',async()=>{
    db.threads[0].author_id='other';
    expect((await deleteTopicAction(TOPIC,currentUserId||'')).success).toBe(false);
    expect(deletionCalls).toHaveLength(0);
    expect(db.topics).toHaveLength(1);expect(db.threads).toHaveLength(1);
  });

  it('denies an owner of the legacy row if main row is owned by someone else',async()=>{
    db.topics[0].author_id='other';
    expect((await deleteTopicAction(TOPIC,currentUserId||'')).success).toBe(false);
    expect(deletionCalls).toHaveLength(0);
  });

  it('scopes ordinary owner deletion at mutation time and rejects an ownership race',async()=>{
    mutateBeforeDelete=table=>{if(table==='topics')db.topics[0].author_id='other';};
    expect((await deleteTopicAction(TOPIC,currentUserId||'')).success).toBe(false);
    expect(db.topics).toHaveLength(1);
    expect(db.topics[0].author_id).toBe('other');
    expect(db.threads).toHaveLength(1);
    expect(deletionCalls.every(c=>c.filters.author_id==='author')).toBe(true);
  });

  it('keeps own-row deletion available to non-staff, matching existing owner policy',async()=>{
    db.profiles.find(p=>p.id==='author')!.account_status='suspended';
    expect((await deleteTopicAction(TOPIC,currentUserId||'')).success).toBe(true);
    expect(deletionCalls.every(c=>c.filters.author_id==='author')).toBe(true);
  });

  it('does not mutate when either source lookup has an unverified error',async()=>{
    for(const table of ['topics','threads']){
      readErrors[table]={code:'PGRST500',message:'synthetic query failure'};
      expect((await deleteTopicAction(TOPIC,currentUserId||'')).success).toBe(false);
      delete readErrors[table];
    }
    expect(deletionCalls).toHaveLength(0);
  });

  it.each(['42P01','PGRST205'])('permits primary deletion when optional legacy relation is explicitly absent (%s)',async(code)=>{
    db.threads=[];
    readErrors.threads={code,message:'synthetic absent legacy relation'};
    expect((await deleteTopicAction(TOPIC,currentUserId||'')).success).toBe(true);
    expect(deletionCalls.map(c=>c.table)).toEqual(['topics']);
  });

  it('does not claim success when final verification fails',async()=>{
    verifyErrors.topics={code:'PGRST500',message:'synthetic verification failure'};
    expect((await deleteTopicAction(TOPIC,currentUserId||'')).success).toBe(false);
  });

  it('denies staff-only deletion after staff role loss while preserving ordinary author deletion',async()=>{
    currentUserId='author';
    expect((await deleteTopicAction(TOPIC,'author',true)).success).toBe(false);
    expect(deletionCalls).toHaveLength(0);
    expect((await deleteTopicAction(TOPIC,'author')).success).toBe(true);
  });
  it('denies missing expected actor without touching topic or legacy thread',async()=>{
    expect((await deleteTopicAction(TOPIC,undefined as any)).success).toBe(false);
    expect(deletionCalls).toHaveLength(0);
  });
});
