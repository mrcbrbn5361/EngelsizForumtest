import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { getConsoleRequestPath } from '@/lib/developer-console';
import { categoryLabel } from '@/lib/category-labels';

const mocks=vi.hoisted(()=>({staff:vi.fn(),from:vi.fn(),update:vi.fn()}));
vi.mock('@/lib/admin-access',()=>({getStaffAccess:mocks.staff}));
vi.mock('@/lib/supabase-server',()=>({getSupabaseServer:()=>({from:mocks.from})}));
import { updateMemberAction, updateReportAction, listReportsAction, createBadgeAction, setBadgeAwardAction, saveCategoryAction, updateTopicModerationAction, listMemberDashboardAction } from '@/app/admin/actions';
const admin='00000000-0000-0000-0000-000000000001';
const target='00000000-0000-0000-0000-000000000002';
describe('Professional preview safety',()=>{
 beforeEach(()=>{vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY','synthetic-test');vi.stubEnv('VERCEL_ENV','production');mocks.staff.mockReset();mocks.from.mockReset();mocks.update.mockReset();mocks.staff.mockResolvedValue({id:admin,role:'admin'});const builder={eq:vi.fn().mockReturnThis(),select:vi.fn().mockReturnThis(),maybeSingle:vi.fn().mockResolvedValue({data:{id:target},error:null})};mocks.update.mockReturnValue(builder);mocks.from.mockReturnValue({update:mocks.update});});
 afterEach(()=>vi.unstubAllEnvs());
 it('rejects anonymous role assignment and reports',async()=>{mocks.staff.mockResolvedValue(null);expect((await updateMemberAction(target,{role:'admin'})).ok).toBe(false);expect((await listReportsAction()).ok).toBe(false);expect(mocks.from).not.toHaveBeenCalled();});
 it('rejects moderator role assignment',async()=>{mocks.staff.mockResolvedValue({id:admin,role:'moderator'});expect((await updateMemberAction(target,{role:'admin'})).ok).toBe(false);expect(mocks.from).not.toHaveBeenCalled();});
 it('keeps preview member and report changes read-only',async()=>{vi.stubEnv('VERCEL_ENV','preview');expect((await updateMemberAction(target,{role:'moderator'})).error).toBe('PREVIEW_READ_ONLY');expect((await updateReportAction(target,'resolved')).error).toBe('PREVIEW_READ_ONLY');expect(mocks.from).not.toHaveBeenCalled();});
 it('blocks badge, category and topic flag mutations in the shared-data preview',async()=>{
   vi.stubEnv('VERCEL_ENV','preview');
   const badge={name:'Synthetic badge',slug:'synthetic-badge',description:'Fixture',icon:'award'};
   const category={name:'Synthetic category',slug:'synthetic-category',description:'Fixture',icon:'FolderTree',sort_order:1,parent_id:null};
   expect((await createBadgeAction(badge)).error).toBe('PREVIEW_READ_ONLY');
   expect((await setBadgeAwardAction(target,target,true)).error).toBe('PREVIEW_READ_ONLY');
   expect((await saveCategoryAction(category)).error).toBe('PREVIEW_READ_ONLY');
   expect((await updateTopicModerationAction(target,{is_locked:true})).error).toBe('PREVIEW_READ_ONLY');
   expect(mocks.from).not.toHaveBeenCalled();
 });
 it('rejects unauthorized admin data and badge operations',async()=>{
   mocks.staff.mockResolvedValue({id:target,role:'moderator'});
   expect((await listMemberDashboardAction()).ok).toBe(false);
   expect((await setBadgeAwardAction(target,target,true)).ok).toBe(false);
   expect(mocks.from).not.toHaveBeenCalled();
 });
 it('validates topic moderation flags',async()=>{
   expect((await updateTopicModerationAction(target,{is_locked:'true'} as any)).ok).toBe(false);
   expect(mocks.from).not.toHaveBeenCalled();
 });
 it('allows a verified administrator to assign an allowed role',async()=>{expect((await updateMemberAction(target,{role:'moderator'})).ok).toBe(true);expect(mocks.update).toHaveBeenCalledWith({role:'moderator'});});
 it('rejects self role changes and unexpected data',async()=>{expect((await updateMemberAction(admin,{role:'user'})).ok).toBe(false);expect((await updateMemberAction(target,{role:'user',xp:100} as any)).ok).toBe(false);expect(mocks.from).not.toHaveBeenCalled();});
 it('validates the report state before update',async()=>{expect((await updateReportAction(target,'pending' as any)).ok).toBe(false);expect(mocks.from).not.toHaveBeenCalled();});
 it('allows only intended same origin console requests',()=>{const origin='https://preview.example';expect(getConsoleRequestPath('/api/discussions?limit=5','GET',origin)).toBe('/api/discussions?limit=5');expect(getConsoleRequestPath('/api/v1/calculate/balthazard','POST',origin)).not.toBeNull();expect(getConsoleRequestPath('https://other.example/api/discussions','GET',origin)).toBeNull();expect(getConsoleRequestPath('/api/developer/apps','POST',origin)).toBeNull();expect(getConsoleRequestPath('/api/v1/calculate/balthazard','DELETE',origin)).toBeNull();});
 it('localizes managed categories but preserves unknown community data',()=>{expect(categoryLabel({slug:'otv-muafiyeti-ve-araclar',name:'ÖTV',description:'eski tutar'},'en').name).toBe('Vehicle tax exemption & adapted vehicles');expect(categoryLabel({slug:'custom',name:'Custom',description:'member text'},'en').description).toBe('member text');});
});
