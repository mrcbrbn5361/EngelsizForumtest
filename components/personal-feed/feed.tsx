'use client';
import Link from 'next/link';
import {useState} from 'react';
import {Compass,ExternalLink,Bell,Check} from 'lucide-react';
import {useLocale} from 'next-intl';
import {usePersonalFeed} from './use-personal-feed';
import {PERSONAL_INTERESTS,selectPersonalFeed,personalFeedNewCount,personalFeedSources} from '@/lib/personal-feed';
import type {DirectoryCategory,HomeTopic} from '@/components/forum/forum-index-client';
import './personal-feed.css';

export default function PersonalFeed({accountId,topics,categories,loading,error}:{accountId:string;topics:HomeTopic[];categories:DirectoryCategory[];loading:boolean;error:boolean}){
 const lang=useLocale()==='en'?'en':'tr',t=(tr:string,en:string)=>lang==='tr'?tr:en;
 const {ready,prefs,markSeen}=usePersonalFeed(accountId);
 const [notice,setNotice]=useState('');
 if(!ready)return null;
 const matches=selectPersonalFeed(topics,categories,prefs),sources=personalFeedSources(prefs);
 const newCount=personalFeedNewCount(matches,prefs);
 const formatDate=(time:number)=>new Intl.DateTimeFormat(lang==='tr'?'tr-TR':'en-GB',{dateStyle:'medium'}).format(time);
 return <section className="ef-panel ef-personal-feed" aria-labelledby="personal-feed-heading">
  <div className="ef-panel-heading"><div><h2 id="personal-feed-heading"><Compass size={20} aria-hidden="true"/> {t('Sana özel gündem','Your personal feed')}</h2><p>{prefs.enabled?t('Yalnızca seçtiğiniz konulara göre, son yüklenen herkese açık forum içerikleri.','Recent loaded public forum topics matched only to the interests you chose.'):t('İlgi alanlarınızı seçerek bu cihazda kendi gündeminizi oluşturun.','Choose your interests to create your own feed on this device.')}</p></div><Link prefetch={false} href="/tercihler#personal-feed" className="ef-secondary">{prefs.enabled?t('Tercihleri düzenle','Edit preferences'):t('İlgi alanlarını seç','Choose interests')}</Link></div>
  {prefs.enabled&&<div className="ef-personal-body">
   <p className="ef-subtle">{t('AI kredisi kullanılmaz: konu kategorileriyle eşleşme yapılır. Bu liste otomatik dış haber taraması veya AI özeti değildir.','No AI credits are used: topics are matched by category. This is not automatic external news monitoring or an AI summary.')}</p>
   <div className="ef-personal-tags" aria-label={t('Seçili ilgi alanları','Selected interests')}>{prefs.interests.map(id=><span key={id}>{PERSONAL_INTERESTS[id][lang]}</span>)}</div>
   {!!newCount&&<div className="ef-personal-update" role="status"><Bell size={18} aria-hidden="true"/><span>{t('Son işaretlemeden bu yana','Since your last marking')} {newCount} {t('yeni eşleşen konu','new matching topics')}.</span><button type="button" className="ef-secondary" onClick={()=>{const result=markSeen(prefs);setNotice(result==='saved'?t('Yeni konu işaretleri temizlendi.','New-topic indicators cleared.'):result==='conflict'?t('Seçimler başka bir sekmede değişti; işaretler değiştirilmedi.','Choices changed in another tab; indicators were not changed.'):t('Tarayıcıya kaydedilemedi.','Could not save on this device.'));}}><Check size={16} aria-hidden="true"/>{t('Yeni işaretlerini temizle','Clear new indicators')}</button></div>}
   
   {loading&&<p role="status">{t('İlgili konular yükleniyor…','Loading matching topics…')}</p>}
   {!loading&&error&&<p role="status">{t('Forum gündemi şu anda alınamıyor. Kaynak bağlantılarını yine kullanabilirsiniz.','The forum feed is unavailable right now. Source links are still available.')}</p>}
   {!loading&&!error&&!matches.length&&<p>{t('Son yüklenen konular arasında bu seçimlerle eşleşen konu yok. Bu, forumda hiç konu olmadığı anlamına gelmez.','None of the recently loaded topics match these choices. This does not mean there are no matching topics in the forum.')}</p>}
   {!!matches.length&&<ul className="ef-personal-list">{matches.slice(0,6).map(({item,interests,time})=><li key={item.id}><div className="ef-personal-topic"><Link prefetch={false} href={'/discussions/'+encodeURIComponent(item.id)} className="ef-topic-link">{item.title}</Link><div className="ef-personal-topic-meta"><time dateTime={item.created_at}>{formatDate(time)}</time><span>{interests.map(id=>PERSONAL_INTERESTS[id][lang]).join(' · ')}</span></div></div></li>)}</ul>}
   {!!sources.length&&<div className="ef-personal-sources"><h3>{t('İlgili resmî ve birincil haber kaynakları','Relevant official and primary news sources')}</h3><p className="ef-subtle">{t('Kaynaktaki güncel duyuruları doğrudan okuyun. Bu bağlantılar otomatik haber çekmez.','Read current announcements at the source. These links do not fetch news automatically.')}</p><ul>{sources.map(source=><li key={source.url}><a href={source.url} className="ef-text-link" rel="noreferrer">{source.name}<ExternalLink size={14} aria-hidden="true"/></a></li>)}</ul></div>}
  </div>}
  {notice&&<p className="ef-subtle" role="status">{notice}</p>}
 </section>;
}
