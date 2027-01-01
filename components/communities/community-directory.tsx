'use client';
import { useMemo,useState,useEffect,useRef,useId } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useLocale } from 'next-intl';
import { Search,Users,MessageSquare,Plus,ArrowRight } from 'lucide-react';
import { useUiText } from '@/hooks/use-ui-text';
import { useAuth } from '@/components/providers/auth-provider';
import { generateUUID } from '@/lib/utils';
import { categoryLabel } from '@/lib/category-labels';
import { createCommunityAction } from '@/app/communities/actions';
import { ResourcePage } from '@/components/layout/resource-page';

export type Category={id:string;slug:string;name:string;description?:string|null};
export type Community={id:string;slug:string;name:string;description?:string|null;category_id?:string|null;members_count?:number|null;topics_count?:number|null};

export function CommunityDirectory({categories,groups,preview,categoriesFailed,groupsFailed,groupsUnavailable}:{categories:Category[];groups:Community[];preview:boolean;categoriesFailed:boolean;groupsFailed:boolean;groupsUnavailable:boolean}){
 const t=useUiText(), locale=useLocale(),{user,readOnly,loading}=useAuth(),router=useRouter();
 const [query,setQuery]=useState(''),[formOwner,setFormOwner]=useState<string|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const formId=useId();
 const ownerRef=useRef(user?.id),pending=useRef(false),generation=useRef(0),mounted=useRef(false),operation=useRef<{owner:string;key:string;id:string}|null>(null);ownerRef.current=user?.id;
 const show=Boolean(user&&!loading&&formOwner===user.id);
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;generation.current++}},[]);
 useEffect(()=>{generation.current++;setFormOwner(null);setBusy(false);setError('');pending.current=false;operation.current=null},[user?.id]);
 const openForm=()=>{if(loading||busy)return;if(!user){router.push('/login?returnTo=%2Fcommunities');return;}setError('');setFormOwner(show?null:user.id)};
 const showError=(message:string)=>message==='Invalid name or description.'?t('Ad ve açıklama uzunluğunu kontrol edin.','Check the name and description lengths.'):message==='Choose a public forum category.'?t('Herkese açık bir kategori seçin.','Choose a public forum category.'):message==='Sign in with an active account.'?t('Aktif bir hesapla giriş yapmanız gerekiyor.','Sign in with an active account.'):t('Topluluk kaydı doğrulanamadı. Aynı taslakla yeniden deneyin.','Community creation could not be verified. Retry the same draft.');
 const verifiedCategories=categoriesFailed?[]:categories;
 const validCount=(value:unknown):value is number=>typeof value==='number'&&Number.isSafeInteger(value)&&value>=0;
 const clean=query.toLocaleLowerCase(locale==='en'?'en':'tr').trim();
 const visibleCategories=useMemo(()=>verifiedCategories.filter(c=>(categoryLabel(c,locale).name+' '+c.name+' '+(c.description||'')).toLocaleLowerCase(locale==='en'?'en':'tr').includes(clean)),[verifiedCategories,clean,locale]);
 const visibleGroups=(groupsFailed||groupsUnavailable?[]:groups).filter(g=>(g.name+' '+(g.description||'')).toLocaleLowerCase(locale==='en'?'en':'tr').includes(clean));
 const submit=async(e:React.FormEvent<HTMLFormElement>)=>{
  e.preventDefault();if(!user||!show||preview||readOnly||busy||pending.current||categoriesFailed)return;
  const owner=user.id,data=new FormData(e.currentTarget),name=String(data.get('name')||'').trim(),description=String(data.get('description')||'').trim(),categoryId=String(data.get('category')||'');
  if(name.length<3||name.length>80||description.length<10||description.length>1000){setError(showError('Invalid name or description.'));return;}
  if(!verifiedCategories.some(c=>c.id===categoryId)){setError(showError('Choose a public forum category.'));return;}
  const draftKey=JSON.stringify([name,description,categoryId]);
  if(operation.current?.owner!==owner||operation.current.key!==draftKey)operation.current={owner,key:draftKey,id:generateUUID()};
  const requestId=operation.current.id;
  pending.current=true;setBusy(true);setError('');const ticket=++generation.current,active=()=>mounted.current&&ownerRef.current===owner&&generation.current===ticket;
  try{const result=await createCommunityAction({name,description,categoryId,expectedUserId:owner,requestId});if(!active())return;if(result.success)router.push('/communities/'+encodeURIComponent(result.slug));else setError(showError(result.error));}
  catch{if(active())setError(showError(''))}finally{if(active()){pending.current=false;setBusy(false)}}
 };
 return <ResourcePage locale={locale} eyebrow={t('Akran desteği','Peer support')} title={t('Topluluklar ve ilgi alanları','Communities and interests')} description={t('Aynı deneyimleri paylaşan insanları keşfedin. Üye toplulukları ve forum kategorileri birbirinden ayrı gösterilir.','Find people with shared experiences. Member communities and forum categories are listed separately.')}>
  <div className="ef-filter-bar ef-panel"><label className="ef-community-search"><Search size={17} aria-hidden="true"/><input className="ef-field" type="search" aria-label={t('Topluluklarda ara','Search communities')} placeholder={t('Topluluk ve kategori ara','Search communities and categories')} value={query} onChange={e=>setQuery(e.target.value)}/></label>
   <button type="button" className="ef-resource-action" aria-expanded={show} aria-controls="community-create" disabled={loading||busy} onClick={openForm}><Plus size={17}/>{t('Topluluk kur','Create a community')}</button></div>
  <div id="community-create" hidden={!show}>{show&&<form key={user?.id} aria-busy={busy} className="ef-resource-article space-y-4" onSubmit={submit}><h2>{t('Yeni topluluk','New community')}</h2><div className="grid gap-3 sm:grid-cols-2"><div className="flex flex-col gap-1"><label htmlFor={formId+'-name'}>{t('Ad','Name')}</label><input id={formId+'-name'} className="ef-field" name="name" disabled={busy} minLength={3} maxLength={80} required/></div><div className="flex flex-col gap-1"><label htmlFor={formId+'-category'}>{t('Forum kategorisi','Forum category')}</label><select id={formId+'-category'} className="ef-field" name="category" disabled={busy||categoriesFailed} required><option value="">{t('Kategori seçin','Choose a category')}</option>{verifiedCategories.map(c=><option key={c.id} value={c.id}>{categoryLabel(c,locale).name}</option>)}</select></div></div><div className="flex flex-col gap-1"><label htmlFor={formId+'-description'}>{t('Açıklama','Description')}</label><textarea id={formId+'-description'} name="description" disabled={busy} className="ef-field" minLength={10} maxLength={1000} rows={4} required/></div>{(preview||readOnly)&&<p role="note" className="ef-resource-notice">{t('Bu önizlemede yeni topluluk kaydedilmez.','This preview does not save new communities.')}</p>}{error&&<p role="alert" className="ef-resource-notice">{error}</p>}<button className="ef-resource-action" type="submit" disabled={busy||preview||readOnly||categoriesFailed||!verifiedCategories.length}>{busy?t('Kaydediliyor…','Saving…'):t('Topluluğu oluştur','Create community')}</button></form>}</div>
  {(categoriesFailed||groupsFailed)&&<p role="alert" className="ef-resource-notice">{t('Bazı veriler alınamadı.','Some information could not be loaded.')} <button type="button" onClick={()=>router.refresh()} className="ef-text-link">{t('Yenile','Retry')}</button></p>}
  <p role="status" className="ef-subtle">{t('Gösterilen topluluk / kategori: ','Communities / categories shown: ')}{groupsFailed||groupsUnavailable?'—':visibleGroups.length} / {categoriesFailed?'—':visibleCategories.length}</p>{query&&<button type="button" className="ef-secondary" onClick={()=>setQuery('')}>{t('Aramayı temizle','Clear search')}</button>}
  <section className="ef-resource-section"><h2>{t('Üye toplulukları','Member communities')}</h2>{visibleGroups.length?<ul className="ef-resource-grid">{visibleGroups.map(g=><li key={g.id}><Link className="ef-resource-card" href={'/communities/'+encodeURIComponent(g.slug||g.id)}><span className="ef-resource-icon"><Users aria-hidden="true" size={22}/></span><div><h3>{g.name}</h3><p>{g.description}</p>{(validCount(g.members_count)||validCount(g.topics_count))&&<p className="ef-subtle">{validCount(g.members_count)&&g.members_count+' '+t('üye',g.members_count===1?'member':'members')}{validCount(g.members_count)&&validCount(g.topics_count)&&' · '}{validCount(g.topics_count)&&g.topics_count+' '+t('konu',g.topics_count===1?'topic':'topics')}</p>}</div><ArrowRight className="ef-resource-arrow" size={17}/></Link></li>)}</ul>:<div className="ef-resource-notice">{groupsFailed||groupsUnavailable?t('Üye toplulukları şu anda görüntülenemiyor.','Member communities are currently unavailable.'):clean?t('Aramanıza uyan üye topluluğu bulunamadı.','No member communities match your search.'):t('Henüz halka açık üye topluluğu yok. Aşağıdaki forum kategorilerine göz atabilir veya yeni bir topluluk kurabilirsiniz.','No public member communities yet. Browse the forum categories below or create a community.')}</div>}</section>
  <section className="ef-resource-section"><h2>{t('Forum kategorileri','Forum categories')}</h2>{visibleCategories.length?<ul className="ef-resource-grid">{visibleCategories.map(c=><li key={c.id}><Link className="ef-resource-card" href={'/category/'+encodeURIComponent(c.slug)}><span className="ef-resource-icon"><MessageSquare aria-hidden="true" size={22}/></span><div><h3>{categoryLabel(c,locale).name}</h3>{categoryLabel(c,locale).description&&<p>{categoryLabel(c,locale).description}</p>}</div><ArrowRight className="ef-resource-arrow" size={17}/></Link></li>)}</ul>:<div className="ef-state">{categoriesFailed?t('Kategoriler yüklenemedi.','Categories could not be loaded.'):clean?t('Aramanıza uyan kategori yok.','No categories match your search.'):t('Gösterilecek kategori yok.','No categories to show.')}</div>}</section>
 </ResourcePage>;
}
