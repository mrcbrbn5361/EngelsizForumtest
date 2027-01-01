import { beforeEach, describe, expect, test, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { GET as accountGET } from '../api/v1/accounts/[id]/route';
import { GET as instanceGET } from '../api/v1/instance/route';
import { GET as nodeinfoGET } from '../nodeinfo/2.0/route';
import { mapProfileToAccount } from '@/lib/mastodon-mappers';

const mocked = vi.hoisted(() => ({ from: vi.fn(), profileFields: vi.fn(), topicFields: vi.fn() }));
vi.mock('@/lib/supabase-server', () => ({supabaseServer: {from: mocked.from}}));

const profile = {
  id: 'synthetic-author', username: 'test-user', full_name: 'Synthetic user',
  avatar_url: 'https://example.invalid/avatar.png', bio: '<synthetic>', created_at: '2027-01-01T00:00:00Z',
  level: 3, xp: 27, privacy_prefs: { syntheticOnly: true }, notification_prefs: { syntheticOnly: true },
};
const fields = 'id,username,full_name,avatar_url,bio,created_at,level,xp';
const request = (path: string) => new NextRequest('https://example.invalid'+path, {headers:{host:'example.invalid','x-forwarded-proto':'https'}});

beforeEach(() => vi.resetAllMocks());

describe('Mastodon public service projections', () => {
  test('account projection preserves mapper schema and output with no private columns', async () => {
    const eq = vi.fn().mockReturnValue({single: async () => ({data:Object.fromEntries(fields.split(',').map(k => [k, profile[k as keyof typeof profile]])),error:null})});
    mocked.profileFields.mockReturnValue({eq});
    mocked.from.mockReturnValue({select:mocked.profileFields});
    const response = await accountGET(request('/api/v1/accounts/synthetic-author'), {params:Promise.resolve({id:profile.id})});
    expect(response.status).toBe(200);
    expect(response.headers.get('access-control-allow-origin')).toBe('*');
    expect(mocked.from).toHaveBeenCalledExactlyOnceWith('profiles');
    expect(mocked.profileFields).toHaveBeenCalledExactlyOnceWith(fields);
    expect(eq).toHaveBeenCalledExactlyOnceWith('id',profile.id);
    const body = await response.json();
    expect(body).toEqual(mapProfileToAccount(profile,'https://example.invalid'));
    expect(JSON.stringify(body)).not.toContain('syntheticOnly');
    expect(body.note).toContain('&lt;synthetic&gt;');
  });
  test('unknown account retains existing error response contract', async () => {
    mocked.profileFields.mockReturnValue({eq:()=>({single:async()=>({data:null,error:{message:'synthetic not found'}})})});
    mocked.from.mockReturnValue({select:mocked.profileFields});
    const response=await accountGET(request('/api/v1/accounts/missing'),{params:Promise.resolve({id:'missing'})});
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({error:'Account not found'});
    expect(mocked.profileFields).toHaveBeenCalledExactlyOnceWith(fields);
  });
  test.each([0, 123])('instance and NodeInfo preserve profile counts for %s synthetic profiles', async (count) => {
    const result={count,error:null,data:null};
    mocked.profileFields.mockResolvedValue(result);
    mocked.topicFields.mockResolvedValue({count:42,error:null,data:null});
    mocked.from.mockImplementation((table:string) => {
      if (table==='profiles')return {select:mocked.profileFields};
      if (table==='topics')return {select:mocked.topicFields};
      throw Error('Unexpected table');
    });
    const instance=await instanceGET(request('/api/v1/instance'));
    expect(instance.status).toBe(200);
    const body=await instance.json();
    expect(body.stats).toEqual({user_count:count,status_count:42,domain_count:0});
    expect(Object.keys(body).sort()).toEqual(['uri','title','short_description','description','email','version','urls','stats','thumbnail','languages','registrations','approval_required','invites_enabled','configuration','contact_account','rules'].sort());
    const nodeinfo=await nodeinfoGET(request('/nodeinfo/2.0'));
    expect(nodeinfo.status).toBe(200);
    const node=await nodeinfo.json();
    expect(node.usage).toEqual({users:{total:count,activeHalfyear:count,activeMonth:count},localPosts:42});
    expect(Object.keys(node).sort()).toEqual(['version','software','protocols','services','openRegistrations','usage','metadata'].sort());
    expect(mocked.profileFields.mock.calls).toEqual([['id',{count:'exact',head:true}],['id',{count:'exact',head:true}]]);
    expect(mocked.topicFields.mock.calls).toEqual([['*',{count:'exact',head:true}],['*',{count:'exact',head:true}]]);
  });
});
