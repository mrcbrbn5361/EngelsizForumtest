import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {beforeEach,describe,it,expect,vi} from 'vitest';
const f=vi.hoisted(()=>({id:'staff',loading:false,locale:'en'}));
vi.mock('@/components/providers/auth-provider',()=>({useAuth:()=>({user:f.id?{id:f.id}:null,loading:f.loading})}));
vi.mock('@/hooks/use-ui-text',()=>({useUiText:()=> (tr:string,en:string)=>f.locale==='tr'?tr:en}));
vi.mock('next/navigation',()=>({useRouter:()=>({refresh:vi.fn()})}));
vi.mock('next-intl',()=>({useLocale:()=>f.locale}));
vi.mock('@/app/admin/actions',()=>({listReportsAction:vi.fn(),updateReportAction:vi.fn()}));
vi.mock('@/components/layout/confirm-action',()=>({useConfirmAction:()=>({confirmAction:vi.fn(),confirmationDialog:null})}));
const {ReportQueue}=await import('@/components/admin/report-queue');
const view=()=>renderToStaticMarkup(createElement(ReportQueue,{expectedStaffId:'staff',readOnly:false}));
describe('report queue hides mismatched account in rendered UI',()=>{
 beforeEach(()=>{f.id='staff';f.loading=false;f.locale='en';});
 it('shows loading, not the report queue while current identity is unresolved',()=>{f.loading=true;expect(view()).toContain('Checking account');expect(view()).not.toContain('Report queue');});
 it.each(['en','tr'])('hides report queue and offers refresh after account change (%s)',locale=>{f.locale=locale;f.id='other';expect(view()).toContain(locale==='tr'?'Hesap değişti':'Account changed');expect(view()).toContain(locale==='tr'?'Yenile':'Refresh');expect(view()).not.toContain('reports-title');});
 it('does not render report queue after logout',()=>{f.id='';expect(view()).not.toContain('reports-title');});
 it('renders the actual report queue for verified matching viewer',()=>{expect(view()).toContain('reports-title');});
});
