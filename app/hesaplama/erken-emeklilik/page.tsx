'use client';

export const dynamic = 'force-dynamic';

import React, { useState, useMemo } from 'react';
import { CalculatorDetail } from '@/components/hesaplama/calculator-detail';
import {CalculatorInput} from '@/components/hesaplama/calculator-input';
import { useTranslations } from 'next-intl';
import { useIntlLocale } from '@/hooks/use-locale-format';
import { 
  Calendar, 
  Award, 
  CheckCircle2, 
  AlertCircle, 
  FileText,
  Clock,
  ShieldAlert,
  Info,
  ChevronRight,
  TrendingUp,
  History
} from 'lucide-react';

/* Historical calculation is retained for a later, separate legal review. Do not enable until verified. */
const RETIREMENT_MODEL_VERIFIED: boolean = false;
type InsuranceType = '4a' | '4b' | '4c'; // 4A: SSK, 4B: Bağ-Kur, 4C: Emekli Sandığı (Memur)

export default function ErkenEmeklilikPage() {
  const t = useTranslations('calcEmeklilik.earlyRetirement');
  const intlLocale = useIntlLocale();
  const [startDate, setStartDate] = useState<string>('2005-04-15');
  const [disabilityDegree, setDisabilityDegree] = useState<number>(2); // 1, 2, 3
  const [currentPaidDays, setCurrentPaidDays] = useState<number>(4100);
  const [insuranceType, setInsuranceType] = useState<InsuranceType>('4a');

  // =========================================================================
  // MATEMATİKSEL ERKEN EMEKLİLİK MOTORU (506 SK Geçici 18 / 5510 SK 28. Madde)
  // =========================================================================
  const calculation = useMemo(() => {
    if (!RETIREMENT_MODEL_VERIFIED || !startDate) {
      return null;
    }

    const start = new Date(startDate);
    const milatDate = new Date('2008-10-01');
    const isBefore2008 = start < milatDate;

    let reqYears = 15;
    let reqDays = 3600;
    let isTaxDiscountMandatory = false;
    let note = '';

    // =========================================================================
    // 1. DÖNEM: 01.10.2008 ÖNCESİ SİGORTA GİRİŞLİLER (506 Sayılı Kanun Kademeli)
    // =========================================================================
    if (isBefore2008) {
      isTaxDiscountMandatory = insuranceType === '4a'; // Historical assumption, not valid as a current general rule.

      const startYear = start.getFullYear();

      if (disabilityDegree === 1) {
        // 1. Derece (%80 ve üzeri)
        reqYears = 15;
        reqDays = 3600;
        note = t('notes.pre2008Degree1');
      } else if (disabilityDegree === 2) {
        // 2. Derece (%60 - %79)
        if (startYear <= 1997) {
          reqYears = 15;
          reqDays = 3600;
        } else if (startYear <= 2000) {
          reqYears = 16;
          reqDays = 3760;
        } else if (startYear <= 2003) {
          reqYears = 17;
          reqDays = 3920;
        } else {
          reqYears = 18;
          reqDays = 4000;
        }
        note = t('notes.pre2008Degree2');
      } else {
        // 3. Derece (%40 - %59)
        if (startYear <= 1991) {
          reqYears = 15;
          reqDays = 3600;
        } else if (startYear <= 1994) {
          reqYears = 16;
          reqDays = 3760;
        } else if (startYear <= 1997) {
          reqYears = 17;
          reqDays = 3920;
        } else if (startYear <= 2000) {
          reqYears = 18;
          reqDays = 4080;
        } else if (startYear <= 2003) {
          reqYears = 19;
          reqDays = 4240;
        } else {
          reqYears = 20;
          reqDays = 4400;
        }
        note = t('notes.pre2008Degree3');
      }

    } else {
      // =======================================================================
      // 2. DÖNEM: 01.10.2008 SONRASI SİGORTA GİRİŞLİLER (5510 Sayılı Kanun 28. Madde)
      // =======================================================================
      isTaxDiscountMandatory = false; // 2008 sonrası vergi indirimi belgesi ARANMAZ; SGK Kurulu raporu esastır

      if (disabilityDegree === 1) {
        // Çalışma gücü kaybı %60 ve üzeri olanlar (Malul düzeyinde olup malullükten yararlanamayanlar)
        reqYears = 15;
        reqDays = 3960;
        note = t('notes.post2008Degree1');
      } else if (disabilityDegree === 2) {
        // %50 - %59 arası
        reqYears = 16;
        reqDays = 4320;
        note = t('notes.post2008Degree2');
      } else {
        // %40 - %49 arası
        reqYears = 18;
        reqDays = 4680;
        note = t('notes.post2008Degree3');
      }
    }

    // Sigortalılık Süresi Tamamlanma Tarihi: İlk Giriş Tarihi + Gerekli Yıl
    const completionDate = new Date(start);
    completionDate.setFullYear(start.getFullYear() + reqYears);

    const today = new Date();
    const isYearsSatisfied = today >= completionDate;
    const isDaysSatisfied = currentPaidDays >= reqDays;
    const isReadyForRetirement = isYearsSatisfied && isDaysSatisfied;

    const remainingDays = Math.max(0, reqDays - currentPaidDays);

    let remainingYearsText = '';
    if (!isYearsSatisfied) {
      const diffMs = completionDate.getTime() - today.getTime();
      const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
      const rYears = Math.floor(diffDays / 365);
      const rMonths = Math.floor((diffDays % 365) / 30);
      remainingYearsText = t('remainingTime.later', { years: rYears, months: rMonths });
    } else {
      remainingYearsText = t('remainingTime.completed');
    }

    return {
      isBefore2008,
      reqYears,
      reqDays,
      isTaxDiscountMandatory,
      note,
      completionDate: completionDate.toLocaleDateString(intlLocale, { day: 'numeric', month: 'long', year: 'numeric' }),
      isYearsSatisfied,
      isDaysSatisfied,
      isReadyForRetirement,
      remainingDays,
      remainingYearsText,
    };
  }, [startDate, disabilityDegree, currentPaidDays, insuranceType, t, intlLocale]);

  return (
    <CalculatorDetail isExample={startDate==='2005-04-15' && disabilityDegree===2 && currentPaidDays===4100 && insuranceType==='4a'}
      reviewPending={!RETIREMENT_MODEL_VERIFIED}
      modelYear={RETIREMENT_MODEL_VERIFIED?2026:undefined}
      title={t('header.title')}
      subtitle={t('header.subtitle')}
      icon={Calendar}
      meta={t('header.badge')}
      onReset={() => { setStartDate('2005-04-15'); setDisabilityDegree(2); setCurrentPaidDays(4100); setInsuranceType('4a'); }}
      summary={!RETIREMENT_MODEL_VERIFIED?t('review.summary',{date:startDate||t('review.notEntered'),days:new Intl.NumberFormat(intlLocale).format(currentPaidDays),status:t('form.insuranceType.options.'+insuranceType),degree:t('form.degree.options.'+disabilityDegree)}):calculation?t('review.pendingTitle'):''}
      notice={<>
{/* 01.10.2008 Milat Uyarısı */}
      <div className="bg-indigo-950/20 light:bg-indigo-50/20 border border-indigo-800 p-5 rounded-lg shadow-lg">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-full bg-indigo-900/50 light:bg-indigo-100/50 flex items-center justify-center shrink-0">
            <ShieldAlert className="w-6 h-6 text-indigo-400 light:text-indigo-700" />
          </div>
          <div className="space-y-1.5">
            <h2 className="font-bold text-lg text-indigo-400 light:text-indigo-700 tracking-tight">
              {t('banner.title')}
            </h2>
            <p className="text-sm text-fg-3 leading-relaxed">
              {t.rich('banner.body', { strong: (chunks) => <strong>{chunks}</strong> })}
            </p>
            <a className="ef-text-link" href="https://www.resmigazete.gov.tr/eskiler/2025/01/20250115-1.htm" target="_blank" rel="noopener noreferrer">{t('review.lawLink')}</a>
          </div>
        </div>
      </div>
      </>}
      controls={<>
{/* Girdi Formu */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          
          <div className="space-y-2">
            <label htmlFor="calc-erken-emeklilik-form-startDate-label" className="block text-[11px] font-black text-fg-4 uppercase tracking-widest">
              {t('form.startDate.label')}
            </label>
            <CalculatorInput
              type="date" lang={intlLocale} min="1900-01-01" max={new Date().toISOString().slice(0,10)} id="calc-erken-emeklilik-form-startDate-label" aria-describedby="calc-erken-emeklilik-form-startDate-label-hint" aria-label={t('form.startDate.label')}
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3 py-2 bg-surface border border-line rounded-md text-fg text-sm font-bold outline-hidden focus:ring-1 focus:ring-indigo-500 transition-all"
            />
            <span id="calc-erken-emeklilik-form-startDate-label-hint" className="text-[10px] text-fg-5 italic block">{t('form.startDate.hint')}</span>
          </div>

          <div className="space-y-2">
            <label htmlFor="calc-erken-emeklilik-form-insuranceType-label" className="block text-[11px] font-black text-fg-4 uppercase tracking-widest">
              {t('form.insuranceType.label')}
            </label>
            <div className="relative">
              <select id="calc-erken-emeklilik-form-insuranceType-label" aria-describedby="calc-erken-emeklilik-form-insuranceType-label-hint" aria-label={t('form.insuranceType.label')}
                value={insuranceType}
                onChange={(e) => setInsuranceType(e.target.value as InsuranceType)}
                className="w-full pl-3 pr-10 py-2 bg-surface border border-line rounded-md text-fg text-xs font-bold appearance-none outline-hidden focus:ring-1 focus:ring-indigo-500 transition-all"
              >
                <option value="4a">{t('form.insuranceType.options.4a')}</option>
                <option value="4b">{t('form.insuranceType.options.4b')}</option>
                <option value="4c">{t('form.insuranceType.options.4c')}</option>
              </select>
              <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-fg-5">
                <ChevronRight size={14} className="rotate-90" />
              </div>
            </div>
            <span id="calc-erken-emeklilik-form-insuranceType-label-hint" className="text-[10px] text-fg-5 italic block">{t('form.insuranceType.hint')}</span>
          </div>

          <div className="space-y-2">
            <label htmlFor="calc-erken-emeklilik-form-degree-label" className="block text-[11px] font-black text-fg-4 uppercase tracking-widest">
              {t('form.degree.label')}
            </label>
            <div className="relative">
              <select id="calc-erken-emeklilik-form-degree-label" aria-describedby="calc-erken-emeklilik-form-degree-label-hint" aria-label={t('form.degree.label')}
                value={disabilityDegree}
                onChange={(e) => setDisabilityDegree(parseInt(e.target.value, 10))}
                className="w-full pl-3 pr-10 py-2 bg-surface border border-line rounded-md text-fg text-xs font-bold appearance-none outline-hidden focus:ring-1 focus:ring-indigo-500 transition-all"
              >
                <option value={1}>{t('form.degree.options.1')}</option>
                <option value={2}>{t('form.degree.options.2')}</option>
                <option value={3}>{t('form.degree.options.3')}</option>
              </select>
              <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-fg-5">
                <ChevronRight size={14} className="rotate-90" />
              </div>
            </div>
            <span id="calc-erken-emeklilik-form-degree-label-hint" className="text-[10px] text-fg-5 italic block">{t('form.degree.hint')}</span>
          </div>

          <div className="space-y-2">
            <label htmlFor="calc-erken-emeklilik-form-paidDays-label" className="block text-[11px] font-black text-fg-4 uppercase tracking-widest">
              {t('form.paidDays.label')}
            </label>
            <CalculatorInput
              type="number"
              min="0"
              max="15000" id="calc-erken-emeklilik-form-paidDays-label" aria-describedby="calc-erken-emeklilik-form-paidDays-label-hint" aria-label={t('form.paidDays.label')}
              value={currentPaidDays}
              onChange={(e) => setCurrentPaidDays(Math.max(0, Number(e.target.value) || 0))}
              className="w-full px-3 py-2 bg-surface border border-line rounded-md text-fg text-sm font-bold outline-hidden focus:ring-1 focus:ring-indigo-500 transition-all"
            />
            <span id="calc-erken-emeklilik-form-paidDays-label-hint" className="text-[10px] text-fg-5 italic block">{t('form.paidDays.hint')}</span>
          </div>

        </div>
      </>}
      results={<>
{/* Current-law calculation is withheld; show only what the user entered. */}
      {!RETIREMENT_MODEL_VERIFIED&&<section className="ef-panel p-4 sm:p-6 space-y-4" aria-labelledby="retirement-review-heading">
        <h2 id="retirement-review-heading" className="text-lg font-bold text-fg">{t('review.pendingTitle')}</h2>
        <p className="text-fg-3">{t('review.pendingBody')}</p>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3" data-retirement-input-summary>
          <div className="p-3 border border-line rounded-md bg-surface"><dt className="text-sm text-fg-4">{t('form.startDate.label')}</dt><dd className="font-semibold text-fg">{startDate||t('review.notEntered')}</dd></div>
          <div className="p-3 border border-line rounded-md bg-surface"><dt className="text-sm text-fg-4">{t('form.insuranceType.label')}</dt><dd className="font-semibold text-fg">{t('form.insuranceType.options.'+insuranceType)}</dd></div>
          <div className="p-3 border border-line rounded-md bg-surface"><dt className="text-sm text-fg-4">{t('form.degree.label')}</dt><dd className="font-semibold text-fg">{t('form.degree.options.'+disabilityDegree)}</dd></div>
          <div className="p-3 border border-line rounded-md bg-surface"><dt className="text-sm text-fg-4">{t('form.paidDays.label')}</dt><dd className="font-semibold text-fg">{new Intl.NumberFormat(intlLocale).format(currentPaidDays)}</dd></div>
        </dl>
        <p className="text-fg-3" role="note">{t('review.noEmploymentDecision')}</p>
        <a className="ef-secondary inline-flex" href="https://www.sgk.gov.tr/" target="_blank" rel="noopener noreferrer">{t('review.sgkLink')}</a>
      </section>}
      {RETIREMENT_MODEL_VERIFIED&&calculation && (
        <div className={`rounded-xl border p-6 shadow-xl animate-in zoom-in-95 duration-300 ${
          calculation.isReadyForRetirement 
            ? 'bg-emerald-950/10 light:bg-emerald-50/10 border-emerald-900/50 light:border-emerald-200/50' 
            : 'bg-indigo-950/10 light:bg-indigo-50/10 border-indigo-900/50 light:border-indigo-200/50'
        }`}>
          <div className="flex items-start gap-5">
            <div className="mt-1">
              {calculation.isReadyForRetirement ? (
                <div className="w-12 h-12 rounded-full bg-emerald-900/30 light:bg-emerald-100/30 text-emerald-400 light:text-emerald-700 flex items-center justify-center shadow-inner">
                  <CheckCircle2 size={28} />
                </div>
              ) : (
                <div className="w-12 h-12 rounded-full bg-indigo-900/30 light:bg-indigo-100/30 text-indigo-400 light:text-indigo-700 flex items-center justify-center shadow-inner">
                  <Clock size={28} />
                </div>
              )}
            </div>

            <div className="space-y-4 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-fg-0 tracking-tight">
                  {calculation.isReadyForRetirement 
                    ? t('result.readyTitle') 
                    : t('result.pendingTitle')}
                </h2>

                <span className={`text-[10px] px-2.5 py-1 rounded-full font-black uppercase tracking-wider border ${
                  calculation.isReadyForRetirement 
                    ? 'bg-emerald-950/40 light:bg-emerald-50/40 text-emerald-400 light:text-emerald-700 border-emerald-800' 
                    : 'bg-indigo-950/40 light:bg-indigo-50/40 text-indigo-400 light:text-indigo-700 border-indigo-800'
                }`}>
                  {calculation.isReadyForRetirement ? t('result.badgeReady') : t('result.badgePending')}
                </span>
              </div>

              <p className="text-sm text-fg-3 leading-relaxed max-w-4xl">
                {calculation.isReadyForRetirement
                  ? t.rich('result.readyBody', {
                      years: calculation.reqYears,
                      days: calculation.reqDays,
                      taxDiscount: String(calculation.isTaxDiscountMandatory),
                      strong: (chunks) => <strong>{chunks}</strong>,
                    })
                  : t.rich('result.pendingBody', {
                      startDate,
                      degree: disabilityDegree,
                      years: calculation.reqYears,
                      days: calculation.reqDays,
                      strong: (chunks) => <strong>{chunks}</strong>,
                    })}
              </p>

              {/* 4'lü İstatistik Paneli */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-line">
                
                <div className="p-4 bg-surface rounded-lg border border-line shadow-sm">
                  <span className="text-[10px] font-black text-fg-5 uppercase tracking-widest                   block mb-1">{t('result.stats.insuranceDuration.label')}</span>
                  <div className="text-xl font-black text-fg">
                                      {t('result.stats.insuranceDuration.value', { years: calculation.reqYears })}
                  </div>
                  <div className={`text-[11px] mt-1 font-bold ${calculation.isYearsSatisfied ? 'text-emerald-400 light:text-emerald-700' : 'text-amber-400 light:text-amber-800'}`}>
                    {calculation.completionDate}
                  </div>
                </div>

                <div className="p-4 bg-surface rounded-lg border border-line shadow-sm">
                  <span className="text-[10px] font-black text-fg-5 uppercase tracking-widest                   block mb-1">{t('result.stats.requiredPremium.label')}</span>
                  <div className="text-xl font-black text-indigo-400 light:text-indigo-700">
                                      {t('result.stats.requiredPremium.value', { days: calculation.reqDays })}
                  </div>
                  <div className={`text-[11px] mt-1 font-bold ${calculation.isDaysSatisfied ? 'text-emerald-400 light:text-emerald-700' : 'text-fg-4'}`}>
                                      {t('result.stats.requiredPremium.current', { days: currentPaidDays })}
                  </div>
                </div>

                <div className="p-4 bg-surface rounded-lg border border-line shadow-sm">
                  <span className="text-[10px] font-black text-fg-5 uppercase tracking-widest                   block mb-1">{t('result.stats.remaining.label')}</span>
                  <div className={`text-xl font-black ${calculation.remainingDays === 0 ? 'text-emerald-400 light:text-emerald-700' : 'text-rose-400 light:text-rose-700'}`}>
                                      {calculation.remainingDays === 0 ? t('result.stats.remaining.done') : t('result.stats.remaining.days', { days: calculation.remainingDays })}
                  </div>
                  <div className="text-[11px] text-fg-5 mt-1 font-medium">
                                      {calculation.remainingDays > 0 ? t('result.stats.remaining.monthsLeft', { months: (calculation.remainingDays / 30).toFixed(1) }) : t('result.stats.remaining.criteriaMet')}
                  </div>
                </div>

                <div className="p-4 bg-surface rounded-lg border border-line shadow-sm">
                  <span className="text-[10px] font-black text-fg-5 uppercase tracking-widest                   block mb-1">{t('result.stats.taxDiscount.label')}</span>
                  <div className={`text-xl font-black ${calculation.isTaxDiscountMandatory ? 'text-indigo-300 light:text-indigo-700' : 'text-fg-4'}`}>
                                      {calculation.isTaxDiscountMandatory ? t('result.stats.taxDiscount.mandatory') : t('result.stats.taxDiscount.notRequired')}
                  </div>
                  <div className="text-[11px] text-fg-5 mt-1 font-medium italic">
                                      {calculation.isTaxDiscountMandatory ? t('result.stats.taxDiscount.mandatoryHint') : t('result.stats.taxDiscount.notRequiredHint')}
                  </div>
                </div>

              </div>

              <div className="flex items-center gap-2 p-3 bg-surface-hover/50 rounded-lg border border-line/50">
                <History size={14} className="text-indigo-400 light:text-indigo-700" />
                <p className="text-[11px] text-fg-4 italic">
                  {calculation.note}
                </p>
              </div>

            </div>
          </div>
        </div>
      )}
      </>}
      details={<>
{/* YASAL MEVZUAT VE DETAY BİLGİLENDİRME BLOKLARI */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        
        <div className="bg-surface-raised rounded-xl border border-line p-5 shadow-lg group hover:border-indigo-500/50 transition-colors">
          <h3 className="text-xs font-black text-indigo-400 light:text-indigo-700 uppercase tracking-widest mb-4 flex items-center gap-2.5">
            <div className="p-1.5 rounded bg-indigo-500/10 border border-indigo-500/20">
              <Award size={14} />
            </div>
            <span>{t('info.comparisonTitle')}</span>
          </h3>
          <ul className="text-xs text-fg-3 space-y-3 leading-relaxed font-medium">
            <li className="p-3 bg-surface rounded border border-line">
              <strong className="text-indigo-300 light:text-indigo-700 block mb-1">{t('info.disabilityPension.label')}</strong> {t('info.disabilityPension.text')}
            </li>
            <li className="p-3 bg-surface rounded border border-line">
              <strong className="text-indigo-300 light:text-indigo-700 block mb-1">{t('info.earlyPension.label')}</strong> {t('info.earlyPension.text')}
            </li>
          </ul>
        </div>

        <div className="bg-surface-raised rounded-xl border border-line p-5 shadow-lg group hover:border-indigo-500/50 transition-colors">
          <h3 className="text-xs font-black text-indigo-400 light:text-indigo-700 uppercase tracking-widest mb-4 flex items-center gap-2.5">
            <div className="p-1.5 rounded bg-indigo-500/10 border border-indigo-500/20">
              <FileText size={14} />
            </div>
            <span>{t('info.stepsTitle')}</span>
          </h3>
          <div className="space-y-2">
            {(['step1', 'step2', 'step3', 'step4'] as const).map((stepKey, idx) => (
              <div key={stepKey} className="flex items-start gap-3 p-2.5 bg-surface rounded border border-line">
                <span className="text-indigo-400 light:text-indigo-700 font-black font-mono text-sm leading-none mt-0.5">{idx + 1}.</span>
                <p className="text-xs text-fg-3 font-medium leading-relaxed">{t(`info.steps.${stepKey}`)}</p>
              </div>
            ))}
          </div>
        </div>

      </div>
      </>}
    />
  );
}
