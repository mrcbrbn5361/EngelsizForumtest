import Link from 'next/link';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { getLocale } from 'next-intl/server';
import { createClient } from '@/lib/supabase/server';
import { supabaseServer as adminSupabase } from '@/lib/supabase-server';
import { generateAuthorizationCode } from '@/lib/oauth/crypto';
import { isAllowedOAuthRedirect, oauthCallbackUri, OOB_REDIRECT_URI } from '@/lib/oauth/redirect';
import { AlertTriangle, Shield, Check, X, Info } from 'lucide-react';

export const dynamic = 'force-dynamic';
const OOB_COOKIE='ef_oauth_oob';
type Params={ [key:string]: string|string[]|undefined };
const one=(value:string|string[]|undefined)=>typeof value==='string'?value.trim():'';
async function findClient(id:string){
 const {data}=await adminSupabase.from('oauth_clients').select('client_name,redirect_uris').eq('client_id',id).maybeSingle();
 if(data) return {name:data.client_name,uris:(Array.isArray(data.redirect_uris)?data.redirect_uris:[data.redirect_uris]).filter((v):v is string=>typeof v==='string')};
 const {data:legacy}=await adminSupabase.from('mastodon_apps').select('name,redirect_uri').eq('client_id',id).maybeSingle();
 return legacy?{name:legacy.name,uris:[legacy.redirect_uri].filter((v):v is string=>typeof v==='string')}:null;
}
export default async function OAuthAuthorizePage({searchParams}:{searchParams:Promise<Params>}){
 const locale=await getLocale(),en=locale==='en', t=(tr:string,english:string)=>en?english:tr;
 const p=await searchParams;
 const clientId=one(p.client_id),redirectUri=one(p.redirect_uri),scope=one(p.scope)||'read',state=one(p.state);
 const preview=process.env.VERCEL_ENV==='preview';
 const error=(title:string,description:string)=><section className="ef-oauth-wrap"><div className="ef-oauth-card"><AlertTriangle size={32} className="ef-oauth-warning" aria-hidden="true"/><h1>{title}</h1><p>{description}</p><Link href="/developers" className="ef-resource-action">{t('Geliştirici portalına dön','Back to developer portal')}</Link></div></section>;
 if(p.error==='authorization_failed')return error(t('Yetkilendirme tamamlanamadı','Authorization could not be completed'),t('İsteği yeniden başlatın ve uygulama ayarlarını kontrol edin.','Restart the request and check the application settings.'));
 if(p.oob==='1'){
  const supabase=await createClient(),{data:{user}}=await supabase.auth.getUser();
  const code=(await cookies()).get(OOB_COOKIE)?.value;
  if(!user||!code||preview)return error(t('Kod kullanılamıyor','Code unavailable'),t('Yetkilendirme isteğini yeniden başlatın.','Restart the authorization request.'));
  const {data:record}=await adminSupabase.from('oauth_codes').select('code').eq('code',code).eq('user_id',user.id).eq('redirect_uri',OOB_REDIRECT_URI).eq('used',false).gt('expires_at',new Date().toISOString()).maybeSingle();
  if(!record)return error(t('Kod kullanılamıyor','Code unavailable'),t('Kod süresi dolmuş veya kullanılmış olabilir.','The code may have expired or already been used.'));
  return <section className="ef-oauth-wrap"><div className="ef-oauth-card"><Check size={32} aria-hidden="true"/><h1>{t('Yetkilendirme kodunuz','Your authorization code')}</h1><p>{t('Bu tek kullanımlık kodu yalnızca bağlamak istediğiniz uygulamaya yapıştırın.','Paste this one-time code only into the app you intended to connect.')}</p><code className="ef-oauth-code">{record.code}</code></div></section>;
 }
 if(!clientId||!redirectUri)return error(t('Eksik OAuth parametreleri','Missing OAuth parameters'),t('Yetkilendirme isteği için client_id ve redirect_uri zorunludur.','The authorization request requires client_id and redirect_uri.'));
 if(p.response_type && one(p.response_type)!=='code')return error(t('Desteklenmeyen yanıt türü','Unsupported response type'),t('Authorization Code Flow kullanın.','Use the Authorization Code Flow.'));
 if(scope!=='read')return error(t('Desteklenmeyen izin','Unsupported permission'),t('Bu uygulama şu anda read iznini destekler.','This application currently supports the read permission.'));
 const client=await findClient(clientId);
 if(!client)return error(t('Kayıtlı uygulama bulunamadı','Registered app not found'),t('İstemci kimliğini geliştirici ayarlarından doğrulayın.','Verify the client ID in the developer settings.'));
 if(!isAllowedOAuthRedirect(client.uris,redirectUri))return error(t('Geçersiz yönlendirme adresi','Invalid redirect address'),t('Bu adres uygulamanın kayıtlı yönlendirme adresiyle tam olarak eşleşmelidir.','This address must exactly match a registered redirect address for the application.'));
 const supabase=await createClient(),{data:{user}}=await supabase.auth.getUser();
 const returnTo='/oauth/authorize?'+new URLSearchParams({client_id:clientId,redirect_uri:redirectUri,scope,state,response_type:'code'});
 if(!user)redirect('/login?returnTo='+encodeURIComponent(returnTo));
 const userId=user.id;
 async function consent(form:FormData){
  'use server';
  if(process.env.VERCEL_ENV==='preview')redirect('/oauth/authorize?error=authorization_failed');
  const action=form.get('action');
  if(action!=='allow'&&action!=='deny')redirect('/oauth/authorize?error=authorization_failed');
  const fresh=await createClient(),{data:{user:current}}=await fresh.auth.getUser();
  const record=await findClient(clientId);
  if(!current||current.id!==userId||!record||!isAllowedOAuthRedirect(record.uris,redirectUri)||scope!=='read')redirect('/oauth/authorize?error=authorization_failed');
  if(action==='deny')redirect(redirectUri===OOB_REDIRECT_URI?'/developers':oauthCallbackUri(redirectUri,{error:'access_denied',state}));
  const code=generateAuthorizationCode();
  const {error:dbError}=await adminSupabase.from('oauth_codes').insert({code,user_id:current.id,client_id:clientId,redirect_uri:redirectUri,scope,expires_at:new Date(Date.now()+300000).toISOString(),used:false});
  if(dbError)redirect('/oauth/authorize?error=authorization_failed');
  if(redirectUri===OOB_REDIRECT_URI){
   (await cookies()).set(OOB_COOKIE,code,{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'strict',maxAge:300,path:'/oauth/authorize'});
   redirect('/oauth/authorize?oob=1');
  }
  redirect(oauthCallbackUri(redirectUri,{code,state}));
 }
 return <section className="ef-oauth-wrap"><div className="ef-oauth-card">
  <Shield size={32} aria-hidden="true"/><h1>{t('Uygulamaya erişim izni','Grant application access')}</h1>
  <p><strong>{client.name}</strong> {t('Engelsiz Forum hesabınıza erişim istiyor.','is requesting access to your Engelsiz Forum account.')}</p>
  <div className="ef-oauth-info"><Info size={18} aria-hidden="true"/><div><h2>{t('Paylaşılacak bilgiler','Information shared')}</h2><p>{t('Profil kimliği, kullanıcı adı, profil alanları ve e-posta adresi. Şifreniz paylaşılmaz.','Profile ID, username, profile fields and email address. Your password is not shared.')}</p></div></div>
  <dl className="ef-oauth-details"><dt>{t('İzin','Permission')}</dt><dd>read</dd><dt>{t('Uygulamanın adresi','Application callback')}</dt><dd>{redirectUri}</dd><dt>{t('Hesap','Account')}</dt><dd>{user.email}</dd></dl>
  {preview?<div role="note" className="ef-resource-notice">{t('Bu tasarım önizlemesinde yetki kodu oluşturulmaz.','This design preview does not issue authorization codes.')} <Link href="/developers" className="ef-text-link">{t('Geri dön','Go back')}</Link></div>:<form action={consent} className="ef-oauth-actions"><button type="submit" name="action" value="deny"><X size={16}/>{t('Reddet','Deny')}</button><button type="submit" name="action" value="allow"><Check size={16}/>{t('Onayla','Allow')}</button></form>}
 </div></section>;
}
