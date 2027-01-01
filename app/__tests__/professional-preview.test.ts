import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { getConsoleRequestPath } from '@/lib/developer-console';
import { categoryLabel } from '@/lib/category-labels';

const mocks=vi.hoisted(()=>({staff:vi.fn(),from:vi.fn(),update:vi.fn(),getServer:vi.fn()}));
vi.mock('@/lib/admin-access',()=>({getStaffAccess:mocks.staff}));
vi.mock('@/lib/supabase-server',()=>({getSupabaseServer:mocks.getServer}));
import { updateMemberAction, updateReportAction, listReportsAction, createBadgeAction, setBadgeAwardAction, saveCategoryAction, updateTopicModerationAction, listMemberDashboardAction } from '@/app/admin/actions';
const admin='00000000-0000-0000-0000-000000000001';
const target='00000000-0000-0000-0000-000000000002';
const reviewed={username:'synthetic_member',role:'user',account_status:'active',is_verified:false};
describe('Professional preview safety',()=>{
 beforeEach(()=>{vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY','synthetic-test');vi.stubEnv('VERCEL_ENV','production');mocks.staff.mockReset();mocks.from.mockReset();mocks.update.mockReset();mocks.getServer.mockReset();mocks.getServer.mockReturnValue({from:mocks.from});mocks.staff.mockResolvedValue({id:admin,role:'admin'});const builder={eq:vi.fn().mockReturnThis(),select:vi.fn().mockReturnThis(),maybeSingle:vi.fn().mockImplementation(async()=>({data:{id:target,...reviewed,is_verified:mocks.update.mock.lastCall?.[0]?.is_verified},error:null}))};mocks.update.mockReturnValue(builder);mocks.from.mockReturnValue({update:mocks.update});});
 afterEach(()=>vi.unstubAllEnvs());
 it('rejects anonymous role assignment and reports',async()=>{mocks.staff.mockResolvedValue(null);expect((await updateMemberAction(target,{role:'admin'},admin)).ok).toBe(false);expect((await listReportsAction(admin)).ok).toBe(false);expect(mocks.from).not.toHaveBeenCalled();});
 it('rejects moderator role assignment',async()=>{mocks.staff.mockResolvedValue({id:admin,role:'moderator'});expect((await updateMemberAction(target,{role:'admin'},admin)).ok).toBe(false);expect(mocks.from).not.toHaveBeenCalled();});
 it('keeps preview member and report changes read-only',async()=>{vi.stubEnv('VERCEL_ENV','preview');expect(await updateMemberAction(target,{role:'moderator'},admin)).toEqual({ok:false,error:'PREVIEW_READ_ONLY'});expect((await updateReportAction(target,'resolved',admin)).error).toBe('PREVIEW_READ_ONLY');expect(mocks.from).not.toHaveBeenCalled();});
 it('blocks badge, category and topic flag mutations in the shared-data preview',async()=>{
   vi.stubEnv('VERCEL_ENV','preview');
   const badge={name:'Synthetic badge',slug:'synthetic-badge',description:'Fixture',icon:'award'};
   const category={name:'Synthetic category',slug:'synthetic-category',description:'Fixture',icon:'FolderTree',sort_order:1,parent_id:null};
   expect((await createBadgeAction(badge,admin)).error).toBe('PREVIEW_READ_ONLY');
   expect(await setBadgeAwardAction(target,target,true,admin)).toEqual({ok:false,error:'PREVIEW_READ_ONLY'});
   expect((await saveCategoryAction(category,admin)).error).toBe('PREVIEW_READ_ONLY');
   expect(await updateTopicModerationAction(target,{is_locked:true},admin,{is_locked:false})).toEqual({ok:false,error:'PREVIEW_READ_ONLY'});
   expect(mocks.from).not.toHaveBeenCalled();
 });
 it('rejects unauthorized admin data and badge operations',async()=>{
   mocks.staff.mockResolvedValue({id:target,role:'moderator'});
   expect((await listMemberDashboardAction(admin)).ok).toBe(false);
   expect((await setBadgeAwardAction(target,target,true,admin)).ok).toBe(false);
   expect(mocks.from).not.toHaveBeenCalled();
 });
 it('validates topic moderation flags',async()=>{
   expect((await updateTopicModerationAction(target,{is_locked:'true'} as any,admin,{is_locked:false})).ok).toBe(false);
   expect(mocks.from).not.toHaveBeenCalled();
 });
 it('rejects every role-bearing patch before service client creation, including mixed and invalid role',async()=>{
   for(const role of ['user','moderator','admin',undefined,null,'owner','superadmin']) {
     expect(await updateMemberAction(target,{role} as any,admin)).toEqual({ok:false,error:'ROLE_ASSIGNMENT_RESTRICTED'});
     expect(await updateMemberAction(target,{role,is_verified:true} as any,admin)).toEqual({ok:false,error:'ROLE_ASSIGNMENT_RESTRICTED'});
   }
   expect(await updateMemberAction(admin,{role:'user'},admin)).toEqual({ok:false,error:'ROLE_ASSIGNMENT_RESTRICTED'});
   expect(mocks.getServer).not.toHaveBeenCalled();expect(mocks.from).not.toHaveBeenCalled();expect(mocks.update).not.toHaveBeenCalled();
 });
 it('preserves admin verification-only changes in both directions',async()=>{
   expect(await updateMemberAction(target,{is_verified:true},admin,reviewed)).toEqual({ok:true,changed:true,member:{id:target,...reviewed,is_verified:true}});
   expect(await updateMemberAction(target,{is_verified:false},admin,{...reviewed,is_verified:true})).toEqual({ok:true,changed:true,member:{id:target,...reviewed,is_verified:false}});
   expect(mocks.getServer).toHaveBeenCalledTimes(2);expect(mocks.update.mock.calls).toEqual([[{is_verified:true}],[{is_verified:false}]]);
 });
 it('rejects untrusted claimed owner privilege and malformed or extra verification fields',async()=>{
   mocks.staff.mockResolvedValue({id:admin,role:'admin',owner:true,canGrantRoles:true});
   expect(await updateMemberAction(target,{role:'admin'},admin)).toEqual({ok:false,error:'ROLE_ASSIGNMENT_RESTRICTED'});
   for(const patch of [null,[],{}, {is_verified:'true'}, {is_verified:true,is_staff:true}, {is_verified:false,xp:5}, {is_verified:true,account_status:'active'}]) {
     expect(await updateMemberAction(target,patch as any,admin)).toEqual({ok:false,error:'INVALID_REQUEST'});
   }
   expect(mocks.getServer).not.toHaveBeenCalled();
 });
 it('rejects verification when not admin or in preview',async()=>{
   mocks.staff.mockResolvedValue({id:admin,role:'moderator'});
   expect(await updateMemberAction(target,{is_verified:true},admin)).toEqual({ok:false,error:'FORBIDDEN'});
   mocks.staff.mockResolvedValue({id:admin,role:'admin'});
   vi.stubEnv('VERCEL_ENV','preview');
   expect(await updateMemberAction(target,{is_verified:true},admin)).toEqual({ok:false,error:'PREVIEW_READ_ONLY'});
   expect(mocks.getServer).not.toHaveBeenCalled();
 });
 it('rejects self role changes and unexpected data',async()=>{expect((await updateMemberAction(admin,{role:'user'},admin)).ok).toBe(false);expect((await updateMemberAction(target,{role:'user',xp:100} as any,admin)).ok).toBe(false);expect(mocks.from).not.toHaveBeenCalled();});
 it('validates the report state before update',async()=>{expect((await updateReportAction(target,'pending' as any,admin)).ok).toBe(false);expect(mocks.from).not.toHaveBeenCalled();});
 it('allows only intended same origin console requests',()=>{const origin='https://preview.example';expect(getConsoleRequestPath('/api/discussions?limit=5','GET',origin)).toBe('/api/discussions?limit=5');expect(getConsoleRequestPath('/api/v1/calculate/balthazard','POST',origin)).not.toBeNull();expect(getConsoleRequestPath('https://other.example/api/discussions','GET',origin)).toBeNull();expect(getConsoleRequestPath('/api/developer/apps','POST',origin)).toBeNull();expect(getConsoleRequestPath('/api/v1/calculate/balthazard','DELETE',origin)).toBeNull();});
 it('localizes managed categories but preserves unknown community data',()=>{expect(categoryLabel({slug:'otv-muafiyeti-ve-araclar',name:'ÖTV',description:'eski tutar'},'en').name).toBe('Vehicle tax exemption & adapted vehicles');expect(categoryLabel({slug:'custom',name:'Custom',description:'member text'},'en').description).toBe('member text');});
});
