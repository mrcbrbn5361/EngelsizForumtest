'use client';

export const dynamic = 'force-dynamic';

import React, { useState, useMemo } from 'react';
import { CalculatorDetail } from '@/components/hesaplama/calculator-detail';
import { CalculatorScrollableTable } from '@/components/hesaplama/calculator-scrollable-table';
import {CalculatorInput} from '@/components/hesaplama/calculator-input';
import { useTranslations } from 'next-intl';
import { useIntlLocale } from '@/hooks/use-locale-format';
import { 
  Car, 
  AlertTriangle, 
  CheckCircle2, 
  ShieldCheck, 
  Receipt, 
  FileCheck2,
  Info,
  ChevronRight,
  TrendingDown,
  Scale,
  Sparkles
} from 'lucide-react';

// GİB 2026 guidance and 31.12.2026 Official Gazette, Series 18, Article 1.
const OTV_LIMIT_2026 = 2873900;
// Current-year figure is informational ONLY; it does not update the 2026 calculation.
const OTV_REFERENCE_2027 = 3673700;
const OTV_REFERENCE_SOURCE = 'https://www.resmigazete.gov.tr/eskiler/2026/12/20261231M5-11.pdf#page=1';
const OTV_2026_SOURCE = 'https://gib.gov.tr/vergi-konulari/1_bireysel/8_engelliler_icin_vergi_avantajlari/8';

interface EngineOption {
  id: string;
  rate: number;
}

const ENGINE_OPTIONS: EngineOption[] = [
  { id: 'ice_1600', rate: 80 },
  { id: 'hev_standard', rate: 80 },
  { id: 'phev_incentive', rate: 30 },
  { id: 'ev_10', rate: 10 },
  { id: 'ev_40', rate: 40 },
  { id: 'ev_50', rate: 50 },
];

export default function OtvHesaplamaPage() {
  const t = useTranslations('calcVergi.otv');
  const locale = useIntlLocale();
  const [listPrice, setListPrice] = useState<number>(1850000);
  const [selectedEngine, setSelectedEngine] = useState<string>('ice_1600');
  const [priceDraftValid,setPriceDraftValid]=useState(true);
  const [pricePresetRevision,setPricePresetRevision]=useState(0);
  const selectPricePreset=(price:number)=>{
    // A preset is deliberate replacement of the price draft, including when
    // its value equals the last valid committed price.
    setListPrice(price);
    setPricePresetRevision(previous=>previous+1);
  };

  const formatCurrency = (val: number) => {
    return Math.round(val).toLocaleString(locale) + ' ₺';
  };

  const referenceRelation = listPrice < OTV_REFERENCE_2027 ? 'below' : listPrice === OTV_REFERENCE_2027 ? 'at' : 'above';
  const referenceStatus = t(`reference2027.${referenceRelation}`);
  const engineBadge = (opt: EngineOption) => t('engineBadge', { rate: opt.rate });

  const currentEngine = useMemo(() => {
    return ENGINE_OPTIONS.find(e => e.id === selectedEngine) || ENGINE_OPTIONS[0];
  }, [selectedEngine]);

  // =========================================================================
  // MATEMATİKSEL GERİYE DÖNÜK TERS HESAP MOTORU
  // =========================================================================
  const calculation = useMemo(() => {
    const isExceeded = listPrice > OTV_LIMIT_2026;
    const otvRate = currentEngine.rate;

    if (listPrice <= 0) {
      return {
        isExceeded,
        kdvHaricFiyat: 0,
        hamFabrikaFiyati: 0,
        normalOtvTutari: 0,
        normalKdvTutari: 0,
        engelliOdenecekTutar: 0,
        engelliKdvTutari: 0,
        toplamVergiAvantaji: 0,
        indirimYuzdesi: 0,
      };
    }

    // 1. KDV Hariç Satış Fiyatı: Liste Fiyatı / 1.20
    const kdvHaricFiyat = listPrice / 1.20;

    // 2. Ham Fabrika Bedeli: KDV Hariç / (1 + ÖTV Oranı / 100)
    const hamFabrikaFiyati = kdvHaricFiyat / (1 + (otvRate / 100));

    // 3. Normal Araç ÖTV Tutarı: Ham Bedel * (ÖTV Oranı / 100)
    const normalOtvTutari = hamFabrikaFiyati * (otvRate / 100);

    // 4. Normal Araç KDV Tutarı: (Ham Bedel + ÖTV) * 0.20
    const normalKdvTutari = (hamFabrikaFiyati + normalOtvTutari) * 0.20;

    // 5. Engelli Bireyin Ödeyeceği Tutar: Ham Fabrika Bedeli x 1.20 (ÖTV Sıfırlanır, %20 KDV ödenir)
    const engelliOdenecekTutar = hamFabrikaFiyati * 1.20;

    // 6. Engellinin Ödeyeceği KDV Tutarı: Ham Bedel * 0.20
    const engelliKdvTutari = hamFabrikaFiyati * 0.20;

    // 7. Toplam Sağlanan Vergi Avantajı: Liste Fiyatı - Engelli Fiyatı
    const toplamVergiAvantaji = listPrice - engelliOdenecekTutar;

    // İndirim Oranı (%)
    const indirimYuzdesi = (toplamVergiAvantaji / listPrice) * 100;

    return {
      isExceeded,
      kdvHaricFiyat,
      hamFabrikaFiyati,
      normalOtvTutari,
      normalKdvTutari,
      engelliOdenecekTutar,
      engelliKdvTutari,
      toplamVergiAvantaji,
      indirimYuzdesi: parseFloat(indirimYuzdesi.toFixed(1)),
    };
  }, [listPrice, currentEngine]);

  return (
    <CalculatorDetail isExample={listPrice===1850000 && selectedEngine==='ice_1600'}
      modelYear={2026}
      title={t('header.title')}
      subtitle={t('header.legal')}
      icon={Car}
      meta={t('header.limitBadge', { limit: OTV_LIMIT_2026.toLocaleString(locale) })}
      onReset={() => { setListPrice(1850000); setSelectedEngine('ice_1600'); }}
      notice={
        <section aria-labelledby="otv-2027-reference-heading" className="rounded-lg border border-line bg-surface-raised p-4 sm:p-5 space-y-3">
          <h2 id="otv-2027-reference-heading" className="font-bold text-fg text-lg">{t('reference2027.title')}</h2>
          <p className="text-fg font-semibold text-xl break-words" data-otv-reference-value>{formatCurrency(OTV_REFERENCE_2027)}</p>
          <p className="text-sm text-fg-3 leading-relaxed">{t('reference2027.scope')}</p>
          <p className="text-sm text-fg-3 leading-relaxed">{t('reference2027.modelWarning')}</p>
          <a href={OTV_REFERENCE_SOURCE} target="_blank" rel="noopener noreferrer" className="ef-text-link inline-flex min-h-11 items-center break-words">{t('reference2027.source')}</a>
          <p className="text-sm text-fg-3">{t('reference2027.historical', { limit: formatCurrency(OTV_LIMIT_2026) })}</p>
          <a href={OTV_2026_SOURCE} target="_blank" rel="noopener noreferrer" className="ef-text-link inline-flex min-h-11 items-center break-words">{t('reference2027.historicalSource')}</a>
        </section>
      }
      summary={t('reference2027.comparisonTitle') + ': ' + referenceStatus + ' ' + (calculation.isExceeded ? t('results.invalid') : t('results.netPriceTitle') + ': ' + formatCurrency(calculation.engelliOdenecekTutar))}
      controls={<>
{/* Girdi Formu */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          
          {/* Fiyat Girdisi */}
          <div className="space-y-3">
            <label htmlFor="calc-otv-form-priceLabel" className="block text-xs font-black text-fg-4 uppercase tracking-widest">
              {t('form.priceLabel')}
            </label>
            <div className="relative group">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-fg-5 group-focus-within:text-indigo-400 light:group-focus-within:text-indigo-700 transition-colors">
                <Receipt size={18} />
              </div>
              <CalculatorInput
                type="number"
                id="calc-otv-form-priceLabel" aria-label={t('form.priceLabel')}
                min="1"
                max="10000000"
                step="1"
                value={listPrice}
                draftRevision={pricePresetRevision} onDraftValidityChange={setPriceDraftValid}
                onChange={(e) => setListPrice(Math.max(0, Number(e.target.value) || 0))}
                placeholder={t('form.pricePlaceholder')}
                className={`w-full pl-11 pr-12 py-3 rounded-lg border text-lg font-bold transition-all outline-hidden focus:ring-2 focus:ring-indigo-500/30 ${
                  calculation.isExceeded 
                    ? 'border-rose-800 bg-rose-950/20 light:bg-rose-50/20 text-rose-200 light:text-rose-800' 
                    : 'border-line bg-surface text-fg'
                }`}
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-fg-5 font-bold text-sm">
                {t('form.currencyUnit')}
              </span>
            </div>

            {/* Hızlı Seçim Butonları */}
            <div className="flex flex-wrap gap-2 pt-1">
              <span className="text-[10px] font-bold text-fg-5 uppercase self-center tracking-wider mr-1">{t('form.presets')}</span>
              {[1400000, 1850000, 2100000, OTV_LIMIT_2026].map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => selectPricePreset(p)}
                  aria-pressed={priceDraftValid && listPrice === p}
                  className={`text-[11px] px-2.5 py-1 rounded-md border font-bold transition-all cursor-pointer ${
                    priceDraftValid && listPrice === p 
                      ? 'bg-indigo-600 text-white border-indigo-500 shadow-sm' 
                      : 'bg-surface-hover text-fg-4 border-line hover:text-fg hover:bg-line'
                  }`}
                >
                  {p === OTV_LIMIT_2026 ? t('form.capPreset') : formatCurrency(p)}
                </button>
              ))}
            </div>
          </div>

          {/* Motor Tipi Seçimi */}
          <div className="space-y-3">
            <label htmlFor="otv-engine-type" className="block text-xs font-black text-fg-4 uppercase tracking-widest">
              {t('form.engineLabel')}
            </label>
            <div className="relative">
              <select
                id="otv-engine-type"
                value={selectedEngine}
                onChange={(e) => setSelectedEngine(e.target.value)}
                className="w-full pl-4 pr-10 py-3 rounded-lg border border-line bg-surface text-fg text-sm font-bold appearance-none outline-hidden focus:ring-2 focus:ring-indigo-500/30 transition-all"
              >
                {ENGINE_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id} className="bg-surface-raised">
                    {t(`engines.${opt.id}.name`)} ({engineBadge(opt)})
                  </option>
                ))}
              </select>
              <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-fg-5">
                <ChevronRight size={18} className="rotate-90" />
              </div>
            </div>
            <div className="flex items-start gap-2 p-3 bg-surface-hover/50 rounded-lg border border-line/50">
              <Info size={14} className="text-indigo-400 light:text-indigo-700 mt-0.5 shrink-0" />
              <p className="text-[11px] text-fg-4 leading-relaxed italic">
                {t(`engines.${currentEngine.id}.desc`)}
              </p>
            </div>
          </div>

        </div>
      </>}
      results={<>
      <section aria-labelledby="otv-reference-comparison" className="rounded-lg border border-line bg-surface-raised p-4 space-y-2">
        <h3 id="otv-reference-comparison" className="font-bold text-fg">{t('reference2027.comparisonTitle')}</h3>
        <p data-otv-reference-relation={referenceRelation} className="text-sm text-fg-3 break-words">{referenceStatus}</p>
        <p className="text-sm text-fg-3">{t('reference2027.notEligibility')}</p>
      </section>
      {/* 2026 Üst Limit Aşıldı Uyarısı */}
      {calculation.isExceeded && (
        <div className="bg-rose-950/20 light:bg-rose-50/20 border border-rose-800 p-5 rounded-lg shadow-lg animate-in fade-in slide-in-from-top-2 duration-300">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-full bg-rose-900/50 light:bg-rose-100/50 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-6 h-6 text-rose-500" />
            </div>
            <div className="space-y-1.5">
              <h2 className="font-bold text-lg text-rose-400 light:text-rose-700 tracking-tight">
                {t('exceeded.title')}
              </h2>
              <p className="text-sm text-rose-200/80 light:text-rose-800/80 leading-relaxed">
                {t.rich('exceeded.body', {
                  price: formatCurrency(listPrice),
                  limit: `${OTV_LIMIT_2026.toLocaleString(locale)} TL`,
                  over: formatCurrency(listPrice - OTV_LIMIT_2026),
                  strong: (chunks) => <strong className="text-rose-300 light:text-rose-700">{chunks}</strong>,
                })}
              </p>
            </div>
          </div>
        </div>
      )}
{/* SONUÇ KARTLARI */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        
        {/* Sol Kart: Engelli Bireyin Ödeyeceği Tutar */}
        <div className={`p-6 rounded-xl border shadow-lg transition-all animate-in zoom-in-95 duration-300 ${
          calculation.isExceeded 
            ? 'bg-rose-950/10 light:bg-rose-50/10 border-rose-900/50 light:border-rose-200/50' 
            : 'bg-emerald-950/10 light:bg-emerald-50/10 border-emerald-900/50 light:border-emerald-200/50'
        }`}>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${calculation.isExceeded ? 'bg-rose-900/30 light:bg-rose-100/30 text-rose-400 light:text-rose-700' : 'bg-emerald-900/30 light:bg-emerald-100/30 text-emerald-400 light:text-emerald-700'}`}>
                <FileCheck2 size={18} />
              </div>
              <span className="text-xs uppercase font-black text-fg-4 tracking-widest">
                {t('results.netPriceTitle')}
              </span>
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-950/60 light:bg-indigo-50/60 text-indigo-300 light:text-indigo-700 border border-indigo-800">
              {t('results.exemptBadge')}
            </span>
          </div>

          <div className={`text-4xl font-black mb-3 tracking-tighter ${calculation.isExceeded ? 'text-rose-500' : 'text-emerald-400 light:text-emerald-700'}`}>
            {calculation.isExceeded ? t('results.invalid') : formatCurrency(calculation.engelliOdenecekTutar)}
          </div>

          <div className="text-xs text-fg-4 leading-relaxed font-medium">
            {calculation.isExceeded ? (
              <span className="text-rose-400 light:text-rose-700 flex items-center gap-1.5">
                <AlertTriangle size={12} />
                {t('results.exceededNote')}
              </span>
            ) : (
              <span className="flex items-center gap-1.5">
                <CheckCircle2 size={12} className="text-emerald-500" />
                {t('results.includedNote')}
              </span>
            )}
          </div>
        </div>

        {/* Sağ Kart: Sağlanan Toplam Vergi Avantajı */}
        <div className="p-6 rounded-xl border border-indigo-900/50 light:border-indigo-200/50 bg-indigo-950/10 light:bg-indigo-50/10 shadow-lg animate-in zoom-in-95 duration-300 delay-100">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-indigo-900/30 light:bg-indigo-100/30 text-indigo-400 light:text-indigo-700 flex items-center justify-center">
                <TrendingDown size={18} />
              </div>
              <span className="text-xs uppercase font-black text-fg-4 tracking-widest">
                {t('results.savingsTitle')}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-600 text-white shadow-sm">
                {calculation.isExceeded ? '—' : t('results.savingsBadge', { percent: calculation.indirimYuzdesi })}
              </span>
            </div>
          </div>

          <div className="text-4xl font-black text-indigo-400 light:text-indigo-700 mb-3 tracking-tighter">
            {calculation.isExceeded ? '—' : formatCurrency(calculation.toplamVergiAvantaji)}
          </div>

          <div className="text-xs text-fg-4 leading-relaxed font-medium flex items-center gap-1.5">
            <Sparkles size={12} className="text-amber-400 light:text-amber-800" />
            {t('results.savingsNote')}
          </div>
        </div>

      </div>
      </>}
      details={<>
{/* DETAYLI VERGİ VE FİYAT DAĞILIM TABLOSU */}
      <div className="bg-surface-raised rounded-xl border border-line overflow-hidden shadow-xl">
        <div className="bg-surface-hover text-fg px-5 py-3.5 flex items-center justify-between border-b border-line">
          <div className="flex items-center gap-2.5 font-bold text-xs sm:text-sm uppercase tracking-wider">
            <Scale className="w-4 h-4 text-indigo-400 light:text-indigo-700" />
            <span>{t('table.title')}</span>
          </div>
          <span className="text-[11px] font-mono font-bold text-indigo-300 light:text-indigo-700 bg-indigo-950/50 light:bg-indigo-50/50 border border-indigo-800/60 px-2 py-0.5 rounded">
            {engineBadge(currentEngine)}
          </span>
        </div>

        <CalculatorScrollableTable label={t('table.title')}>
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-surface text-fg-4 font-bold uppercase text-[10px] tracking-widest border-b border-line">
                <th scope="col" className="p-4">{t('table.colItem')}</th>
                <th scope="col" className="p-4">{t('table.colLogic')}</th>
                <th scope="col" className="p-4 text-right">{t('table.colStandard')}</th>
                <th scope="col" className="p-4 text-right text-emerald-400 light:text-emerald-700 bg-emerald-950/20 light:bg-emerald-50/20 font-black">
                  {t('table.colDisabled')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line text-fg-3">
              <tr className="hover:bg-white/5 transition-colors">
                <td className="p-4 font-bold text-fg-0">{t('table.baseLabel')}</td>
                <td className="p-4 text-fg-5 font-mono text-[10px]">
                  {t('table.baseLogic')}
                </td>
                <td className="p-4 text-right font-medium">
                  {formatCurrency(calculation.hamFabrikaFiyati)}
                </td>
                <td className="p-4 text-right font-black text-emerald-400 light:text-emerald-700 bg-emerald-950/20 light:bg-emerald-50/20">
                  {formatCurrency(calculation.hamFabrikaFiyati)}
                </td>
              </tr>
              <tr className="hover:bg-white/5 transition-colors">
                <td className="p-4 font-bold text-fg-0">
                  {t('table.otvLabel')}
                </td>
                <td className="p-4 text-fg-5 font-mono text-[10px]">
                  {t('table.otvLogic', { rate: currentEngine.rate })}
                </td>
                <td className="p-4 text-right font-medium text-rose-400 light:text-rose-700">
                  +{formatCurrency(calculation.normalOtvTutari)}
                </td>
                <td className="p-4 text-right font-black text-emerald-500 light:text-emerald-800 bg-emerald-950/20 light:bg-emerald-50/20">
                  {t('table.otvExempt')}
                </td>
              </tr>
              <tr className="hover:bg-white/5 transition-colors">
                <td className="p-4 font-bold text-fg-0">
                  {t('table.vatLabel')}
                </td>
                <td className="p-4 text-fg-5 font-mono text-[10px]">
                  {t('table.vatLogic')}
                </td>
                <td className="p-4 text-right font-medium">
                  +{formatCurrency(calculation.normalKdvTutari)}
                </td>
                <td className="p-4 text-right font-black text-emerald-400 light:text-emerald-700 bg-emerald-950/20 light:bg-emerald-50/20">
                  +{formatCurrency(calculation.engelliKdvTutari)}
                </td>
              </tr>
              <tr className="bg-surface-hover font-black text-fg-0 border-t border-indigo-500/30">
                <td className="p-4 text-sm                 uppercase">{t('table.totalLabel')}</td>
                <td className="p-4 text-indigo-300 light:text-indigo-700 font-mono text-[10px] uppercase">
                                  {t('table.totalLogic')}
                </td>
                <td className="p-4 text-right text-sm">
                  {formatCurrency(listPrice)}
                </td>
                <td className="p-4 text-right text-sm text-emerald-400 light:text-emerald-800 bg-emerald-500/10 shadow-inner">
                  {calculation.isExceeded ? t('table.capExceeded') : formatCurrency(calculation.engelliOdenecekTutar)}
                </td>
              </tr>
            </tbody>
          </table>
        </CalculatorScrollableTable>
      </div>

      {/* YASAL MEVZUAT BLOKLARI */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        
        <div className="bg-surface-raised rounded-xl border border-line p-5 shadow-lg group hover:border-indigo-500/50 transition-colors">
          <div className="flex items-center gap-2.5 text-indigo-400 light:text-indigo-700 font-bold text-xs uppercase mb-3 tracking-wider">
            <div className="p-1.5 rounded bg-indigo-500/10 border border-indigo-500/20">
              <FileCheck2 size={14} />
            </div>
            <span>{t('notes.severe.title')}</span>
          </div>
          <p className="text-xs text-fg-4 leading-relaxed font-medium">
            {t.rich('notes.severe.body', { strong: (chunks) => <strong>{chunks}</strong> })}
          </p>
        </div>

        <div className="bg-surface-raised rounded-xl border border-line p-5 shadow-lg group hover:border-indigo-500/50 transition-colors">
          <div className="flex items-center gap-2.5 text-indigo-400 light:text-indigo-700 font-bold text-xs uppercase mb-3 tracking-wider">
            <div className="p-1.5 rounded bg-indigo-500/10 border border-indigo-500/20">
              <ShieldCheck size={14} />
            </div>
            <span>{t('notes.orthopedic.title')}</span>
          </div>
          <p className="text-xs text-fg-4 leading-relaxed font-medium">
            {t.rich('notes.orthopedic.body', { strong: (chunks) => <strong>{chunks}</strong> })}
          </p>
        </div>

        <div className="bg-surface-raised rounded-xl border border-line p-5 shadow-lg group hover:border-indigo-500/50 transition-colors">
          <div className="flex items-center gap-2.5 text-amber-400 light:text-amber-800 font-bold text-xs uppercase mb-3 tracking-wider">
            <div className="p-1.5 rounded bg-amber-500/10 border border-amber-500/20">
              <AlertTriangle size={14} />
            </div>
            <span>{t('notes.resale.title')}</span>
          </div>
          <p className="text-xs text-fg-4 leading-relaxed font-medium">
            {t.rich('notes.resale.body', { strong: (chunks) => <strong>{chunks}</strong> })}
            <a className="ef-text-link block mt-2" href="https://resmigazete.gov.tr/eskiler/2025/01/20250115-8.htm" target="_blank" rel="noopener noreferrer">{t('notes.resale.source')}</a>
          </p>
        </div>

      </div>
      </>}
    />
  );
}
