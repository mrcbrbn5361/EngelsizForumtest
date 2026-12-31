import { getLocale } from 'next-intl/server';

/** A theme-aware route fallback. The shared navigation remains in the root layout. */
export default async function Loading() {
  const en = (await getLocale()) === 'en';
  return (
    <div role="status" aria-live="polite" className="ef-route-loading">
      <div className="ef-loading-heading">
        <span className="ef-loading-indicator" aria-hidden="true" />
        <span>{en ? 'Loading page…' : 'Sayfa yükleniyor…'}</span>
      </div>
      <div aria-hidden="true" className="ef-loading-placeholder">
        <div className="ef-loading-title" />
        <div className="ef-loading-line" />
        <div className="ef-loading-grid">
          {[1,2,3].map(i => <div className="ef-loading-card" key={i}><div/><div/><div/></div>)}
        </div>
      </div>
    </div>
  );
}
