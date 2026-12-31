'use client';
import { useMemo,useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useLocale } from 'next-intl';
import { Search,Users,MessageSquare,Plus,ArrowRight } from 'lucide-react';
import { useUiText } from '@/hooks/use-ui-text';
import { useAuth } from '@/components/providers/auth-provider';
import { categoryLabel } from '@/lib/category-labels';
import { createCommunityAction } from '@/app/communities/actions';
import { ResourcePage } from '@/components/layout/resource-page';

export type Category={id:string;slug:string;name:string;description?:string|null};
export type Community={id:string;slug:string;name:string;description?:string|null;category_id?:string|null;members_count?:number|null;topics_count?:number|null};

export function CommunityDirectory({categories,groups,preview,failed}:{categories:Category[];groups:Community[];preview:boolean;failed:boolean}){
 const t=useUiText(), locale=useLocale(),{user}=useAuth(),router=useRouter();
 const [query,setQuery]=useState(''),[show,setShow]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const clean=query.toLocaleLowerCase(locale==='en'?'en':'tr').trim();
 const visibleCategories=useMemo(()=>categories.filter(c=>(categoryLabel(c,locale).name+' '+c.name+' '+(c.description||'')).toLocaleLowerCase(locale==='en'?'en':'tr').includes(clean)),[categories,clean,locale]);
 const visibleGroups=groups.filter(g=>(g.name+' '+(g.description||'')).toLocaleLowerCase(locale==='en'?'en':'tr').includes(clean));
 const submit=async(e:React.FormEvent<HTMLFormElement>)=>{
  e.preventDefault(); const data=new FormData(e.currentTarget);setBusy(true);setError('');
  try{const result=await createCommunityAction({name:String(data.get('name')||''),description:String(data.get('description')||''),categoryId:String(data.get('category')||'')});if(result.success)router.push('/communities/'+result.slug);else setError(result.error);}catch{setError(t('Topluluk oluşturulamadı.','Could not create the community.'))}finally{setBusy(false);}
 };
 return <ResourcePage locale={locale} eyebrow={t('Akran desteği','Peer support')} title={t('Topluluklar ve ilgi alanları','Communities and interests')} description={t('Aynı deneyimleri paylaşan insanları keşfedin. Üye toplulukları ve forum kategorileri birbirinden ayrı gösterilir.','Find people with shared experiences. Member communities and forum categories are listed separately.')}>
  <div className="ef-filter-bar ef-panel"><label className="ef-community-search"><Search size={17} aria-hidden="true"/><input className="ef-field" type="search" aria-label={t('Topluluklarda ara','Search communities')} placeholder={t('Topluluk ve kategori ara','Search communities and categories')} value={query} onChange={e=>setQuery(e.target.value)}/></label>
   <button type="button" className="ef-resource-action" aria-expanded={show} onClick={()=>user?setShow(!show):router.push('/login?returnTo=%2Fcommunities')}><Plus size={17}/>{t('Topluluk kur','Create a community')}</button></div>
  {show&&<form className="ef-resource-article space-y-4" onSubmit={submit}><h2>{t('Yeni topluluk','New community')}</h2><div className="grid gap-3 sm:grid-cols-2"><label className="flex flex-col gap-1">{t('Ad','Name')}<input className="ef-field" name="name" minLength={3} maxLength={80} required/></label><label className="flex flex-col gap-1">{t('Forum kategorisi','Forum category')}<select className="ef-field" name="category" required><option value="">{t('Kategori seçin','Choose a category')}</option>{categories.map(c=><option key={c.id} value={c.id}>{categoryLabel(c,locale).name}</option>)}</select></label></div><label className="flex flex-col gap-1">{t('Açıklama','Description')}<textarea name="description" className="ef-field" minLength={10} maxLength={1000} rows={4} required/></label>{preview&&<p role="note" className="ef-resource-notice">{t('Bu önizlemede yeni topluluk kaydedilmez.','This preview does not save new communities.')}</p>}{error&&<p role="alert">{error}</p>}<button className="ef-resource-action" type="submit" disabled={busy||preview}>{busy?t('Kaydediliyor…','Saving…'):t('Topluluğu oluştur','Create community')}</button></form>}
  {failed&&<p role="alert" className="ef-resource-notice">{t('Bazı veriler alınamadı.','Some information could not be loaded.')} <button type="button" onClick={()=>router.refresh()} className="ef-text-link">{t('Yenile','Retry')}</button></p>}
  <section className="ef-resource-section"><h2>{t('Üye toplulukları','Member communities')}</h2>{visibleGroups.length?<ul className="ef-resource-grid">{visibleGroups.map(g=><li key={g.id}><Link className="ef-resource-card" href={'/communities/'+g.slug}><span className="ef-resource-icon"><Users aria-hidden="true" size={22}/></span><div><h3>{g.name}</h3><p>{g.description}</p></div><ArrowRight className="ef-resource-arrow" size={17}/></Link></li>)}</ul>:<div className="ef-resource-notice">{clean?t('Aramanıza uyan üye topluluğu bulunamadı.','No member communities match your search.'):t('Henüz halka açık üye topluluğu yok. Aşağıdaki forum kategorilerine göz atabilir veya yeni bir topluluk kurabilirsiniz.','No public member communities yet. Browse the forum categories below or create a community.')}</div>}</section>
  <section className="ef-resource-section"><h2>{t('Forum kategorileri','Forum categories')}</h2>{visibleCategories.length?<ul className="ef-resource-grid">{visibleCategories.map(c=><li key={c.id}><Link className="ef-resource-card" href={'/category/'+c.slug}><span className="ef-resource-icon"><MessageSquare aria-hidden="true" size={22}/></span><div><h3>{categoryLabel(c,locale).name}</h3>{categoryLabel(c,locale).description&&<p>{categoryLabel(c,locale).description}</p>}</div><ArrowRight className="ef-resource-arrow" size={17}/></Link></li>)}</ul>:<div className="ef-state">{t('Gösterilecek kategori yok.','No categories to show.')}</div>}</section>
 </ResourcePage>;
}
