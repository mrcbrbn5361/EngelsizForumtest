'use client';
import {useEffect,useState} from 'react';
import {Compass,Check,Trash2} from 'lucide-react';
import Link from 'next/link';
import {useLocale} from 'next-intl';
import {usePersonalFeed} from './use-personal-feed';
import {EMPTY_PERSONAL_FEED,FEED_FREQUENCIES,INTEREST_IDS,PERSONAL_INTERESTS,type FeedFrequency,type InterestId,type PersonalFeedPrefs} from '@/lib/personal-feed';
import {sameFeedSelection} from '@/lib/personal-feed-device-write';
import './personal-feed.css';

const frequencies:Record<FeedFrequency,{tr:string;en:string}> = {
 off:{tr:'Kapalı',en:'Off'},
 'on-visit':{tr:'Siteye her girdiğimde',en:'Each site visit'},
 daily:{tr:'Son işaretlemeden 24 saat sonra',en:'24 hours after last marking'},
 weekly:{tr:'Son işaretlemeden 7 gün sonra',en:'7 days after last marking'},
};

export default function PersonalFeedPreferences({accountId}:{accountId:string}){
 const lang=useLocale()==='en'?'en':'tr',t=(tr:string,en:string)=>lang==='tr'?tr:en;
 const {prefs,ready,available,saveSelection}=usePersonalFeed(accountId);
 const [draft,setDraft]=useState<PersonalFeedPrefs>(EMPTY_PERSONAL_FEED);
 const [status,setStatus]=useState('');
 const [reviewed,setReviewed]=useState<PersonalFeedPrefs|null>(null);
 const dirty=!!reviewed&&!sameFeedSelection(draft,reviewed);
 const conflict=!!reviewed&&dirty&&!sameFeedSelection(prefs,reviewed);
 useEffect(()=>{
  if(!ready)return;
  if(!reviewed||!dirty){setDraft({...prefs,interests:[...prefs.interests]});setReviewed(prefs);}
 },[prefs,ready,reviewed,dirty]);
 const reload=()=>{setDraft({...prefs,interests:[...prefs.interests]});setReviewed(prefs);setStatus('');};
 const conflictText=t('Seçimler başka bir sekmede değişti. Güncel seçimleri yükleyip tekrar düzenleyin.','Choices changed in another tab. Load the current choices and edit again.');
 const change=(patch:Partial<PersonalFeedPrefs>)=>{setDraft(previous=>({...previous,...patch}));setStatus('');};
 const toggle=(id:InterestId)=>change({interests:draft.interests.includes(id)?draft.interests.filter(x=>x!==id):[...draft.interests,id]});
 const apply=()=>{
  if(!ready||!reviewed||conflict||!draft.enabled||!draft.interests.length)return;
  const result=saveSelection(draft,reviewed);
  if(result==='saved'){
   setReviewed(draft);
   setStatus(t('Tercihler yalnızca bu cihazda kaydedildi.','Preferences saved on this device only.'));
  }else setStatus(result==='conflict'?conflictText:t('Tarayıcı depolaması kullanılamıyor; tercihler kaydedilmedi.','Browser storage is unavailable; preferences were not saved.'));
 };
 const clear=()=>{
  if(!reviewed||conflict)return;
  const result=saveSelection(EMPTY_PERSONAL_FEED,reviewed);
  if(result==='saved'){setDraft(EMPTY_PERSONAL_FEED);setReviewed(EMPTY_PERSONAL_FEED);setStatus(t('Kişiselleştirme kapatıldı; kayıtlı seçimler silindi.','Personalisation turned off; saved choices removed.'));}
  else setStatus(result==='conflict'?conflictText:t('Kayıtlı tercihler silinemedi.','Could not remove the saved preferences.'));
 };
 return <section className="ef-panel ef-personal-prefs" id="personal-feed" tabIndex={-1} aria-labelledby="personal-feed-title">
  <div className="ef-panel-heading"><div><h2 id="personal-feed-title"><Compass size={20} aria-hidden="true"/> {t('Kişisel gündem ve bildirim tercihleri','Personal feed and updates')}</h2><p>{t('Yalnızca seçtiğiniz konuları öne çıkarın. Bu özellik AI kredisi kullanmaz.','Prioritise only topics you choose. This feature uses no AI credits.')}</p></div><Link prefetch={false} href="/" className="ef-secondary">{t('Gündeme git','Open feed')}</Link></div>
  <div className="ef-personal-body">
   <p className="ef-personal-privacy">{t('Seçimler bu tarayıcıda, hesabınıza ayrı kaydedilir; herkese açık profilinizde görünmez. Ortak cihazdaysanız dilerseniz seçimleri silebilirsiniz. Engel türünüz, sağlık veriniz veya biyografiniz analiz edilmez. Seçimler sohbet, AI veya dış haber servislerine gönderilmez.','Choices are stored separately for your account in this browser, not displayed on your public profile. You can clear them on a shared device. Disability type, health information and biography are not analysed. Choices are not sent to chat, AI or external news services.')}</p>
   {!ready?<p role="status">{t('Cihaz tercihleri okunuyor…','Reading device preferences…')}</p>:<>
    {!available&&<p role="status" className="ef-subtle">{t('Cihaz depolaması şu anda kullanılamıyor olabilir.','Device storage may be unavailable.')}</p>}
    <label className="ef-personal-check"><input type="checkbox" checked={draft.enabled} onChange={e=>change({enabled:e.target.checked})}/><span><strong>{t('Kişisel gündemi aç','Enable personal feed')}</strong><small>{t('İstediğiniz zaman kapatabilirsiniz.','You can turn it off at any time.')}</small></span></label>
    <fieldset className="ef-personal-fieldset" disabled={!draft.enabled}>
     <legend>{t('İlgi alanlarım (birden fazla seçilebilir)','My interests (choose more than one)')}</legend>
     <div className="ef-personal-choices">{INTEREST_IDS.map(id=><label key={id} className="ef-personal-check"><input type="checkbox" checked={draft.interests.includes(id)} onChange={()=>toggle(id)}/><span>{PERSONAL_INTERESTS[id][lang]}</span></label>)}</div>
    </fieldset>
    <label className="ef-personal-frequency">{t('Site içi yeni içerik işareti','In-site new-content indicator')}
     <select className="ef-field" disabled={!draft.enabled} value={draft.frequency} onChange={e=>change({frequency:e.target.value as FeedFrequency})}>{FEED_FREQUENCIES.map(id=><option key={id} value={id}>{frequencies[id][lang]}</option>)}</select>
     <small>{t('İşaret, yalnızca siteye döndüğünüzde ve yeni eşleşen forum konuları varsa görünür. Telefon bildirimi, e-posta veya arka plan mesajı göndermez.','The indicator appears only when you return to the site and new matching forum topics are available. It does not send phone, email or background notifications.')}</small>
    </label>
    {draft.enabled&&!draft.interests.length&&<p className="ef-subtle">{t('Kaydetmek için en az bir ilgi alanı seçin.','Choose at least one interest to save.')}</p>}
    <div className="ef-personal-actions">
     <button type="button" className="ef-primary" disabled={!reviewed||conflict||!draft.enabled||!draft.interests.length} onClick={apply}><Check size={17} aria-hidden="true"/>{t('Bu cihazda kaydet','Save on this device')}</button>
     <button type="button" className="ef-secondary" onClick={clear} disabled={!reviewed||conflict||(!prefs.enabled&&!draft.enabled&&!draft.interests.length)}><Trash2 size={17} aria-hidden="true"/>{t('Kapat ve seçimleri sil','Turn off and clear choices')}</button>
    </div>
    {conflict&&<div role="status" className="ef-subtle"><p>{conflictText}</p><button type="button" className="ef-secondary" onClick={reload}>{t('Güncel seçimleri yükle','Load current choices')}</button></div>}
    {status&&!conflict&&<p role="status" className="ef-subtle">{status}</p>}
   </>}
  </div>
 </section>;
}
