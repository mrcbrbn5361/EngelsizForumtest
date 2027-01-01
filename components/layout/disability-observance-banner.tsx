'use client';

import { useEffect, useState } from 'react';
import { useLocale } from 'next-intl';
import { OBSERVANCE_TIME_ZONE, todaysDisabilityObservances } from '@/lib/disability-observances';
import './disability-observance-banner.css';

type ActiveObservances = ReturnType<typeof todaysDisabilityObservances>;
type Statistic = NonNullable<ActiveObservances[number]['worldwide']>;
type Language = 'tr' | 'en';
const formatDate = (now: Date, lang: Language) => new Intl.DateTimeFormat(lang === 'tr' ? 'tr-TR' : 'en-GB',
  {timeZone: OBSERVANCE_TIME_ZONE,day: 'numeric', month: 'long', year: 'numeric'}).format(now);

function PopulationFigure({ label, statistic, lang }: { label: string; statistic?: Statistic; lang: Language }) {
  return (
    <div className="ef-observance-figure">
      <dt>{label}</dt>
      <dd>
        <strong>{statistic ? statistic.value[lang] : lang === 'tr' ? 'Doğrulanmış sayı yok' : 'No verified count'}</strong>
        {statistic ? <>
          <span>{statistic.scope[lang]}</span>
          <a href={statistic.source.url} className="ef-observance-source">
            {statistic.source.label[lang]}{statistic.publication ? ' · '+statistic.publication[lang] : statistic.year === '—' ? (lang === 'tr' ? ' · Veri yılı belirtilmemiş' : ' · Reference year not stated') : ' · ' + statistic.year}
          </a>
          {statistic.publication && statistic.year !== '—' && <span>{lang === 'tr' ? 'Tahminin referansı: ' : 'Estimate reference: '}{statistic.year}</span>}
        </> : <span>{lang === 'tr' ? 'Bu gruba özel güvenilir toplam belirlenemedi.' : 'A reliable total specific to this group was not found.'}</span>}
      </dd>
    </div>
  );
}

/** Uses the same date for every visitor. Nothing is posted or sent to a server. */
export default function DisabilityObservanceBanner({ initialTimestamp }: { initialTimestamp: number }) {
  const lang: Language = useLocale() === 'en' ? 'en' : 'tr';

  // Every page in this application is dynamically rendered. Use the request’s
  // timestamp for the first server/client render so the card does not jump in.
  const [active, setActive] = useState<ActiveObservances>(() => todaysDisabilityObservances(new Date(initialTimestamp)));
  const [date, setDate] = useState(() => formatDate(new Date(initialTimestamp),lang));
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const refresh = () => {
      clearTimeout(timer);
      const now = new Date();
      const next = todaysDisabilityObservances(now);
      const formatted = formatDate(now,lang);
      setActive(previous => previous.length === next.length && previous.every((o, i) => o.id === next[i].id) ? previous : next);
      setDate(formatted);
      // Recheck at the next minute boundary (including midnight), and on focus after suspension.
      timer = setTimeout(refresh, 60_000 - now.getTime() % 60_000 + 50);
    };
    refresh();
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('focus',refresh);
      document.removeEventListener('visibilitychange',refresh);
    };
  }, [lang]);

  if (!active.length) return null;

  return (
    <aside className="ef-observance-wrap" aria-label={lang === 'tr' ? 'Bugünün farkındalık bildirileri' : 'Today’s awareness announcements'} data-disability-observance>
      {active.map(event => (
        <section className="ef-observance-card" key={event.id} aria-labelledby={'awareness-title-' + event.id} data-observance-id={event.id}>
          <header className="ef-observance-header">
            <span className="ef-observance-kicker">{lang === 'tr' ? 'Farkındalık takvimi' : 'Awareness calendar'}</span>
            <span className="ef-observance-date">{date} · {lang === 'tr' ? 'Türkiye saati' : 'Türkiye time'}</span>
            {event.id === active[0].id && <a className="ef-observance-skip" href="#main-content" onClick={e=>{const main=document.getElementById('main-content');if(main){e.preventDefault();main.focus({preventScroll:true});main.scrollIntoView({block:'start',behavior:'instant'});}}}>{lang==='tr'?'Sayfa içeriğine geç':'Skip to page content'}</a>}
          </header>
          <h2 id={'awareness-title-' + event.id}>{event.title[lang]}</h2>
          <p>{event.message[lang]}</p>
          <dl className="ef-observance-stats">
            <PopulationFigure label={lang === 'tr' ? 'Dünya' : 'Worldwide'} statistic={event.worldwide} lang={lang}/>
            <PopulationFigure label={lang === 'tr' ? 'Türkiye' : 'Türkiye'} statistic={event.turkey} lang={lang}/>
          </dl>
          {event.turkeySurvey && <p className="ef-observance-note"><strong>{event.turkeySurvey.value[lang]}</strong>{' · '}{event.turkeySurvey.scope[lang]}{' · '}<a className="ef-observance-source" href={event.turkeySurvey.source.url}>{event.turkeySurvey.source.label[lang]} · {event.turkeySurvey.year}</a>{' · '}{lang === 'tr' ? 'Anket göstergesidir, kayıt sayısına eklenmez.' : 'A survey indicator, not added to registry figures.'}</p>}
          {event.note && <p className="ef-observance-note">{event.note[lang]}</p>}
          <p className="ef-observance-note">
            {lang === 'tr' ? 'Günün kaynağı: ' : 'Observance source: '}
            <a className="ef-observance-source" href={event.dateSource.url}>{event.dateSource.label[lang]}</a>
            {' · '}{lang === 'tr' ? 'Veriler 1 Ocak 2027 tarihinde gözden geçirildi.' : 'Data reviewed on 1 January 2027.'}
          </p>
        </section>
      ))}
    </aside>
  );
}
