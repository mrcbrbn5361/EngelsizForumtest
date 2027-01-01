/** Credit-free, opt-in topic matching. Only existing public forum items are used.
 * No model inference, user profiling, external data fetch or server mutation.
 */
export const PERSONAL_INTERESTS = {
  rights: {
    tr:'Haklar ve sosyal destek',en:'Rights and social support',
    slugs:['yasal-haklar-ve-mevzuat','mevzuat-ve-haklar','hukuki-danismanlik-hak-arama','engelli-emekliligi-otv-muafiyeti','erken-emeklilik-ve-sgk','evde-bakim-engelli-maaslari','otv-muafiyeti-ve-araclar'],
    sources:[{name:'Resmî Gazete',url:'https://www.resmigazete.gov.tr/'},{name:'Aile ve Sosyal Hizmetler Bakanlığı',url:'https://www.aile.gov.tr/eyhgm/duyurular'},{name:'SGK',url:'https://sgk.gov.tr/duyuru'}],
  },
  employment: {
    tr:'İstihdam ve kariyer',en:'Employment and careers',
    slugs:['egitim-ve-kariyer','is-ilanlari-is-deneyimleri','istihdam-ekpss-hazirlik','kamu-istihdam-ekpss','beceri-gelistirme-kurslar'],
    sources:[{name:'ÖSYM · EKPSS',url:'https://www.osym.gov.tr/SinavGrubu/Menu/350'},{name:'İŞKUR',url:'https://www.iskur.gov.tr/'}],
  },
  education: {
    tr:'Eğitim ve öğrenme',en:'Education and learning',
    slugs:['egitim-ve-kariyer','beceri-gelistirme-kurslar','ozel-egitim-rehabilitasyon','universite-akademik-yasam'],
    sources:[{name:'Millî Eğitim Bakanlığı',url:'https://www.meb.gov.tr/'},{name:'ÖSYM',url:'https://www.osym.gov.tr/'}],
  },
  health: {
    tr:'Sağlık ve destek hizmetleri',en:'Health and support services',
    slugs:['saglik-ve-erisilebilirlik','fizik-tedavi-ve-rehabilitasyon','medikal-tedavi-rehberi','medikal-cihazlar-protez','ortez-protez-ve-cihazlar'],
    sources:[{name:'Sağlık Bakanlığı',url:'https://www.saglik.gov.tr/TR-11693/duyurular.html'},{name:'SGK',url:'https://sgk.gov.tr/duyuru'}],
  },
  accessibility: {
    tr:'Erişilebilirlik ve teknoloji',en:'Accessibility and technology',
    slugs:['saglik-ve-erisilebilirlik','teknoloji-ve-yapay-zeka','dijital-erisilebilirlik-yazilim','dijital-erisim-ve-yazilim','ekran-okuyucular-sesli-asistanlar','akilli-ev-yardimci-donanimlar','mobil-uygulamalar-ipuclari','fiziksel-erisilebilirlik-mimari','yapay-zeka-betimleme-araclari','teknofest-projeleri-ve-arge'],
    sources:[{name:'W3C Web Accessibility Initiative',url:'https://www.w3.org/WAI/news/'},{name:'Aile ve Sosyal Hizmetler Bakanlığı',url:'https://www.aile.gov.tr/eyhgm/duyurular'}],
  },
  community: {
    tr:'Topluluk, spor ve kültür',en:'Community, sports and culture',
    slugs:['sosyal-yasam-kalitesi','spor-sanat-hobiler','engelsiz-turizm-gezi','kisisel-hikayeler-deneyimler','ikinci-el-cihaz-ekipman'],
    sources:[{name:'Aile ve Sosyal Hizmetler Bakanlığı',url:'https://www.aile.gov.tr/eyhgm/duyurular'}],
  },
} as const;
export type InterestId=keyof typeof PERSONAL_INTERESTS;
export const INTEREST_IDS=Object.keys(PERSONAL_INTERESTS) as InterestId[];
export const FEED_FREQUENCIES=['off','on-visit','daily','weekly'] as const;
export type FeedFrequency=typeof FEED_FREQUENCIES[number];
export type PersonalFeedPrefs={enabled:boolean;interests:InterestId[];frequency:FeedFrequency;seenAt:number|null};
export const EMPTY_PERSONAL_FEED:PersonalFeedPrefs={enabled:false,interests:[],frequency:'off',seenAt:null};
export const PERSONAL_FEED_STORAGE_PREFIX='ef_personal_feed_v1:';
export function personalFeedKey(accountId:string){return PERSONAL_FEED_STORAGE_PREFIX+encodeURIComponent(accountId);}
export const PERSONAL_FEED_CHANGED='ef:personal-feed-changed';

export function normalizePersonalFeed(raw:unknown):PersonalFeedPrefs{
 if(!raw||typeof raw!=='object')return {...EMPTY_PERSONAL_FEED,interests:[]};
 const p=raw as Partial<PersonalFeedPrefs>;
 const interests=Array.isArray(p.interests)?INTEREST_IDS.filter(id=>p.interests!.includes(id)):[];
 if(p.enabled!==true||!interests.length)return {...EMPTY_PERSONAL_FEED,interests:[]};
 const frequency=FEED_FREQUENCIES.includes(p.frequency as FeedFrequency)?p.frequency as FeedFrequency:'off';
 const seenAt=typeof p.seenAt==='number'&&Number.isFinite(p.seenAt)&&p.seenAt>=0?p.seenAt:null;
 return {enabled:true,interests,frequency,seenAt};
}
type FeedCategory={id:string;slug?:string|null;name?:string|null;parent_id?:string|null;is_private?:boolean|null};
type FeedItem={id:string;category_id:string;title:string;created_at:string;category?:FeedCategory|null};
export type MatchedItem<T extends FeedItem>={item:T;interests:InterestId[];time:number};
export function selectPersonalFeed<T extends FeedItem>(items:readonly T[],catalogue:readonly FeedCategory[],prefs:PersonalFeedPrefs, now=Date.now()):MatchedItem<T>[]{
 if(!prefs.enabled||!prefs.interests.length)return [];
 const byId=new Map(catalogue.map(c=>[c.id,c]));
 const result:MatchedItem<T>[]=[];
 const seen=new Set<string>();
 for(const item of items){
  if(!item.id||seen.has(item.id)||!item.title.trim())continue;
  const cat=byId.get(item.category_id), inline=item.category;
  // Reject private/ambiguous items; only a known public category can contribute.
  if(!cat||cat.is_private===true||inline?.is_private===true)continue;
  const slugs=new Set<string>(),visited=new Set<string>();let parent:FeedCategory|undefined=cat,blocked=false;
  while(parent&&!visited.has(parent.id)){
   visited.add(parent.id);
   if(parent.is_private===true){blocked=true;break}
   if(parent.slug)slugs.add(parent.slug);
   if(parent.parent_id&&!byId.has(parent.parent_id)){blocked=true;break;}
   parent=parent.parent_id?byId.get(parent.parent_id):undefined;
  }
  // If the joined category differs, never use its slug to infer membership.
  if(blocked||parent&&visited.has(parent.id)||!slugs.size)continue;
  const interests=prefs.interests.filter(id=>PERSONAL_INTERESTS[id].slugs.some(slug=>slugs.has(slug)));
  if(!interests.length)continue;
  const time=Date.parse(item.created_at);
  if(!Number.isFinite(time)||time>now)continue;
  seen.add(item.id);result.push({item,interests,time});
 }
 return result.sort((a,b)=>b.time-a.time||a.item.id.localeCompare(b.item.id));
}
export function personalFeedNewCount<T extends FeedItem>(matches:readonly MatchedItem<T>[],prefs:PersonalFeedPrefs,now=Date.now()){
 if(!prefs.enabled||prefs.frequency==='off'||prefs.seenAt===null||prefs.seenAt>now)return 0;
 const interval=prefs.frequency==='daily'?86400000:prefs.frequency==='weekly'?7*86400000:0;
 if(now-prefs.seenAt<interval)return 0;
 return matches.filter(x=>x.time>prefs.seenAt!).length;
}
export function personalFeedSources(prefs:PersonalFeedPrefs){
 if(!prefs.enabled)return [];
 const sources=new Map<string,{name:string;url:string}>();
 for(const id of prefs.interests)for(const source of PERSONAL_INTERESTS[id].sources)sources.set(source.url,source);
 return [...sources.values()];
}
