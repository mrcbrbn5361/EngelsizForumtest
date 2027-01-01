'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import { ArrowLeft, HelpCircle, LockKeyhole, RefreshCw, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/components/providers/auth-provider';
import { useUiText } from '@/hooks/use-ui-text';
import {verifiedStaffRole,type StaffRole} from '@/lib/staff-account';

const staffPages=new Set(['/admin','/admin/content','/admin/users','/admin/categories']);

/** A presentation-only access notice. The server continues to decide whether staff content is rendered. */
export function StaffAccessNotice({reloadAccount=false}:{reloadAccount?:boolean}={}){
  const ui=useUiText(),path=usePathname(),router=useRouter(),{user,loading}=useAuth();
  const returnTo=path&&staffPages.has(path)?path:'/admin';
  return <section className="ef-panel ef-workspace max-w-2xl mx-auto p-6 sm:p-8 text-center space-y-4" aria-labelledby="staff-access-heading" aria-busy={loading}>
    <ShieldCheck size={42} className="mx-auto text-fg-4" aria-hidden="true"/>
    <h1 id="staff-access-heading" className="text-2xl font-bold text-fg">{ui('Yönetim alanı','Staff workspace')}</h1>
    {loading?<p role="status" className="text-fg-3">{ui('Hesap durumu doğrulanıyor…','Checking account status…')}</p>:user?
      <div className="space-y-2"><h2 className="text-lg font-semibold text-fg">{ui('Yönetim erişimi doğrulanamadı','Staff access could not be verified')}</h2><p className="text-fg-3">{ui('Bu alan yalnızca yetkili yönetici ve moderatörlere açıktır. Oturumunuz açık, ancak bu oturumda gerekli erişim doğrulanmadı.','This area is available to authorized administrators and moderators only. You are signed in, but the required access was not verified for this session.')}</p></div>:
      <p className="text-fg-3">{ui('Bu alan yalnızca yetkili yönetici ve moderatörlere açıktır. Yetkili hesabınızla giriş yapın.','This area is available to authorized administrators and moderators only. Sign in with an authorized account.')}</p>}
    {reloadAccount&&!loading&&user&&<p className="text-sm text-fg-3">{ui('Erişimi yeniden doğrulamak bu sayfayı ve hesap durumunuzu yeniden yükler.','Rechecking access reloads this page and your account status.')}</p>}
    <div className="flex justify-center flex-wrap gap-3">
      {!loading&&!user&&<Link href={{pathname:'/login',query:{redirectTo:returnTo}}} className="ef-primary">{ui('Giriş yap','Sign in')}</Link>}
      <Link href="/" className="ef-secondary"><ArrowLeft size={16} aria-hidden="true"/>{ui('Foruma dön','Return to forum')}</Link>
      {!loading&&user&&<><button type="button" className="ef-secondary" onClick={()=>{if(reloadAccount)window.location.reload();else router.refresh();}}><RefreshCw size={16} aria-hidden="true"/>{ui('Erişimi yeniden doğrula','Recheck access')}</button><Link href="/help" className="ef-secondary"><HelpCircle size={16} aria-hidden="true"/>{ui('Yardım merkezi','Help centre')}</Link></>}
    </div>
  </section>;
}

/** An authorized moderator entered an administrator-only view; no permission change occurs here. */
export function AdministratorRequiredNotice(){
  const ui=useUiText();
  return <section className="ef-panel ef-workspace max-w-2xl mx-auto p-6 sm:p-8 space-y-4" aria-labelledby="administrator-required-heading">
    <LockKeyhole size={34} className="text-fg-4" aria-hidden="true"/>
    <h2 id="administrator-required-heading" className="text-xl font-bold text-fg">{ui('Yönetici yetkisi gerekli.','Administrator access required.')}</h2>
    <p className="text-fg-3">{ui('Bu sayfa yalnızca yönetici erişimine açıktır. Moderasyon görevlerinize veya genel bakışa dönebilirsiniz.','This page requires administrator access. You can return to your moderation tasks or the staff overview.')}</p>
    <div className="flex flex-wrap gap-3"><Link href="/admin/content" className="ef-primary">{ui('Moderasyona dön','Return to moderation')}</Link><Link href="/admin" className="ef-secondary">{ui('Genel bakış','Overview')}</Link></div>
  </section>;
}

/** Hide a previous staff view while a new browser identity is awaiting the authoritative server view. */
export function StaffSessionBoundary({authorizedUserId,authorizedRole,children}:{authorizedUserId:string;authorizedRole:StaffRole;children:ReactNode}){
  const {user,profile,loading}=useAuth();
  // Client state may only hide an already server-authorized view; it never grants access.
  // A document recheck also reloads the current account profile, unlike a server-only refresh.
  if(loading||user?.id!==authorizedUserId||verifiedStaffRole(profile,authorizedUserId)!==authorizedRole)return <StaffAccessNotice reloadAccount/>;
  return <>{children}</>;
}
