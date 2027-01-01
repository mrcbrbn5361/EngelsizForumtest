'use client';
import {accountProfileForView} from '@/lib/account-profile-view';
import React,{useState,useEffect,useCallback,useRef,Suspense} from 'react';
import {useRouter,useSearchParams} from 'next/navigation';
import {useLocale,useTranslations} from 'next-intl';
import {TopicEditor} from '@/components/forum/topic-editor';
import {Save,Loader2,Tag,Pin,Lock,MessageSquare,RefreshCw,LogIn} from 'lucide-react';
import Link from 'next/link';
import {useAuth} from '@/components/providers/auth-provider';
import {supabase,isSupabaseConfigured} from '@/lib/supabase';
import {createTopicAction} from '@/app/actions';
import {containsRecordedAudioAttachment} from '@/lib/recorded-audio-disabled';
import {publicCategoryIds} from '@/lib/public-category-boundary';
import {categoryLabel} from '@/lib/category-labels';
import {useUiText} from '@/hooks/use-ui-text';
import {generateUUID} from '@/lib/utils';
import ClassicSidebar from '@/components/forum/classic-sidebar';
import {useConfirmAction} from '@/components/layout/confirm-action';
const tags=['otv2026','precedent','healthReport','ekpss2026','homeCare','sgkAppeal','medical'] as const;
type Category={id:string;name:string;slug:string};
function NewTopicForm(){
 const t=useTranslations('discussions.new'),ui=useUiText(),locale=useLocale(),router=useRouter(),params=useSearchParams();
 const {user,profile:sessionProfile,loading:authLoading,readOnly}=useAuth();
 const profile=accountProfileForView(user?.id,sessionProfile,authLoading);
 const communityId=params.get('community')||undefined,initialCategory=params.get('category_id')||params.get('kategori')||'';
 const [title,setTitle]=useState(''),[categoryId,setCategoryId]=useState(''),[content,setContent]=useState(''),[tag,setTag]=useState<string>(''),[isPinned,setIsPinned]=useState(false),[isLocked,setIsLocked]=useState(false);
 const [categories,setCategories]=useState<Category[]>([]),[categoryLoading,setCategoryLoading]=useState(true),[categoryError,setCategoryError]=useState(false),[missingCategory,setMissingCategory]=useState(false),[loading,setLoading]=useState(false),[mediaBusy,setMediaBusy]=useState(false),[error,setError]=useState('');
 const busy=useRef(false),latest=useRef(0),mounted=useRef(false),ownerRef=useRef(user?.id),isStaff=profile?.role==='admin'||profile?.role==='moderator';
 // In-memory only, scoped to the keyed account form. Returning to the same
 // normalized draft after an ambiguous response uses its original ID.
 const publicationIds=useRef(new Map<string,string>());
 ownerRef.current=user?.id;
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false}},[]);
 useEffect(()=>{if(!authLoading&&!isStaff){setIsPinned(false);setIsLocked(false)}},[authLoading,isStaff]);
 const {confirmAction,confirmationDialog}=useConfirmAction();
 const loadCategories=useCallback(async()=>{
  const id=++latest.current;setCategoryLoading(true);setCategoryError(false);setMissingCategory(false);
  try{
   if(!isSupabaseConfigured)throw Error();
   const {data,error}=await supabase.from('categories').select('id,name,slug,parent_id,is_private').order('name');
   if(id!==latest.current)return;if(error||!data)throw Error();
   const eligible=publicCategoryIds(data.map(c=>({...c,is_private:c.is_private===null?false:c.is_private})));
   const visible=data.filter(c=>eligible.has(c.id));setCategories(visible);
   const selected=visible.find(c=>c.id===initialCategory||c.slug===initialCategory);
   setCategoryId(previous=>selected?.id||(visible.some(c=>c.id===previous)?previous:''));
   if(initialCategory&&!selected)setMissingCategory(true);
  }catch{if(id===latest.current)setCategoryError(true);}finally{if(id===latest.current)setCategoryLoading(false);}
 },[initialCategory]);
 useEffect(()=>{if(user?.id)void loadCategories();return()=>{latest.current++;};},[user?.id,loadCategories]);
 const submit=async(e:React.FormEvent)=>{
  e.preventDefault();if(readOnly||authLoading||!user||busy.current||mediaBusy||categoryLoading||categoryError)return;setError('');
  if(title.trim().length<5){setError(ui('Başlık en az 5 karakter olmalı.','Use at least 5 characters in the title.'));return;}
  if(!categories.some(c=>c.id===categoryId)){setError(t('toasts.categoryRequired'));return;}
  if(content.trim().length<10){setError(ui('İçerik en az 10 karakter olmalı.','Use at least 10 characters in the discussion.'));return;}
  if(containsRecordedAudioAttachment(content)){setError(ui('Ses kaydı ekleme kapalıdır. Metne dönüştürmeyi kullanın.','Recorded audio attachments are disabled. Use dictation instead.'));return;}
  const owner=user.id,active=()=>mounted.current&&ownerRef.current===owner;
  busy.current=true;setLoading(true);
  try{
   const finalTitle=tag?`${t(`tags.${tag}`)} ${title.trim()}`:title.trim();
   const intent={title:finalTitle,content:content.trim(),categoryId,communityId,expectedUserId:owner,isPinned:isStaff&&isPinned,isLocked:isStaff&&isLocked};
   const key=JSON.stringify(intent);
   let requestId=publicationIds.current.get(key);
   if(!requestId){requestId=generateUUID();publicationIds.current.set(key,requestId);}
   const result=await createTopicAction({...intent,requestId});
   if(!active())return;
   if(!result.success||!('topicId' in result)||result.topicId!==requestId)throw Error();
   router.push('/discussions/'+requestId);
  }catch{if(active())setError(ui('Konu yayımlanamadı. Taslağınız korunuyor; tekrar deneyin.','The discussion could not be published. Your draft is still here; try again.'));}
  finally{if(active()){busy.current=false;setLoading(false);}}
 };
 const cancel=async()=>{
  if(loading||mediaBusy)return;
  const owner=user?.id;
  if(title.trim()||content.trim()){
   if(!await confirmAction({title:ui('Taslağı bırak?','Discard draft?'),description:ui('Bu sayfada yazdığınız değişiklikler kaydedilmeyecek.','Changes written on this page will not be saved.'),actionLabel:ui('Taslağı bırak','Discard draft'),destructive:true}))return;
  }
  if(!mounted.current||ownerRef.current!==owner)return;
  router.push(initialCategory?'/discussions?kategori='+encodeURIComponent(initialCategory):'/discussions');
 };
 const returnTo='/discussions/new'+(params.size?'?'+params.toString():'');
 if(authLoading)return <div className="ef-state" role="status">{ui('Oturum kontrol ediliyor…','Checking your session…')}</div>;
 if(!user)return <section className="ef-panel max-w-lg mx-auto ef-auth-body space-y-4"><MessageSquare size={27} aria-hidden="true" className="text-fg-3"/><h1 className="text-2xl font-bold font-heading">{t('loginRequired.title')}</h1><p className="text-fg-3">{t('loginRequired.description')}</p><Link href={'/login?returnTo='+encodeURIComponent(returnTo)} className="ef-primary"><LogIn size={18} aria-hidden="true"/>{t('loginRequired.button')}</Link></section>;
 return <div className="ef-discussion-workspace space-y-6"><nav aria-label={ui('Sayfa yolu','Breadcrumb')} className="ef-breadcrumb"><Link href="/">{t('breadcrumb.home')}</Link><span aria-hidden="true">/</span><Link href="/discussions">{t('breadcrumb.discussions')}</Link><span aria-hidden="true">/</span><span aria-current="page">{t('breadcrumb.current')}</span></nav>
 <div className="ef-forum-layout"><section className="ef-panel min-w-0" aria-labelledby="new-topic-heading">
  <div className="ef-panel-heading"><div><h1 id="new-topic-heading" className="text-2xl sm:text-3xl font-bold font-heading text-fg">{ui('Yeni tartışma başlat','Start a new discussion')}</h1><p>{t('headerHint')}</p></div></div>
  <form onSubmit={submit} aria-busy={loading} className="ef-topic-compose">
   {readOnly&&<p className="ef-preview-note">{ui('Önizleme salt okunur. Taslağı ve biçimlendirmeyi deneyebilirsiniz; konu yayımlanmaz.','Read-only preview. You can try drafting and formatting, but discussions are not published.')}</p>}
   {error&&<div role="alert" id="topic-error" className="ef-resource-notice">{error}</div>}
   <div className="space-y-2"><label htmlFor="category" className="ef-form-label">{t('category.label')} <span aria-hidden="true">*</span></label>
    <select id="category" required value={categoryId} disabled={categoryLoading||loading||categoryError} onChange={e=>{setCategoryId(e.target.value);setMissingCategory(false);setError('');}} className="ef-field w-full"><option value="">{categoryLoading?ui('Kategoriler yükleniyor…','Loading categories…'):t('category.placeholder')}</option>{categories.map(c=><option key={c.id} value={c.id}>{categoryLabel(c,locale).name}</option>)}</select>
    {categoryError&&<div role="alert" className="ef-state"><p>{ui('Kategoriler yüklenemedi.','Categories could not be loaded.')}</p><button className="ef-secondary" type="button" onClick={loadCategories}><RefreshCw size={16}/>{ui('Tekrar dene','Try again')}</button></div>}
    {missingCategory&&<p role="status" className="ef-subtle">{ui('Bağlantıdaki kategori bulunamadı. Lütfen bir açık kategori seçin.','The linked category is unavailable. Please select a public category.')}</p>}
   </div>
   <fieldset className="space-y-2"><legend className="ef-form-label flex items-center gap-2"><Tag size={16} aria-hidden="true"/>{t('prefix.label')}</legend><div className="ef-filters">{tags.map(id=><button key={id} type="button" aria-pressed={tag===id} onClick={()=>setTag(tag===id?'':id)} disabled={loading}>{t(`tags.${id}`)}</button>)}</div></fieldset>
   <div className="space-y-2"><label htmlFor="title" className="ef-form-label">{t('titleField.label')} <span aria-hidden="true">*</span></label><input id="title" required minLength={5} disabled={loading} placeholder={t('titleField.placeholder')} value={title} onChange={e=>setTitle(e.target.value)} className="ef-field w-full ef-topic-title-input" aria-describedby="topic-title-hint"/><p id="topic-title-hint" className="ef-subtle">{ui('En az 5 karakter.','At least 5 characters.')}</p></div>
   <div className="space-y-2"><label htmlFor="topic-content" className="ef-form-label">{t('content.label')} <span aria-hidden="true">*</span></label><TopicEditor id="topic-content" value={content} onChange={setContent} placeholder={t('content.placeholder')} disabled={loading} onBusyChange={setMediaBusy} /><p className="ef-subtle">{ui('En az 10 karakter. Hassas bilgileri paylaşmadan önce kontrol edin. Taslak hesap değiştiğinde başka hesaba taşınmaz.','At least 10 characters. Check sensitive details before posting. Drafts do not transfer between accounts.')}</p></div>
   {isStaff&&<fieldset className="ef-topic-staff"><legend className="ef-form-label">{t('staff.label')}</legend><label className="ef-auth-check"><input type="checkbox" checked={isPinned} onChange={e=>setIsPinned(e.target.checked)} disabled={loading}/><Pin size={16} aria-hidden="true"/>{t('staff.pin')}</label><label className="ef-auth-check"><input type="checkbox" checked={isLocked} onChange={e=>setIsLocked(e.target.checked)} disabled={loading}/><Lock size={16} aria-hidden="true"/>{t('staff.lock')}</label></fieldset>}
   <div className="ef-confirm-actions"><button type="button" className="ef-secondary" onClick={cancel} disabled={loading||mediaBusy}>{t('cancel')}</button><button type="submit" className="ef-primary" disabled={readOnly||loading||mediaBusy||categoryLoading||categoryError}>{loading?<Loader2 size={18} className="animate-spin" aria-hidden="true"/>:<Save size={18} aria-hidden="true"/>}{loading?t('publishing'):t('publish')}</button></div>
  </form>
 </section><div className="min-w-0"><ClassicSidebar/></div></div>{confirmationDialog}</div>;
}
function NewTopicFallback(){const t=useTranslations('discussions.common');return <div className="ef-state" role="status">{t('loading')}</div>;}
function AccountTopicForm(){const {user}=useAuth();return <NewTopicForm key={user?.id||'anonymous'}/>;}
export default function NewTopicPage(){return <Suspense fallback={<NewTopicFallback/>}><AccountTopicForm/></Suspense>;}
