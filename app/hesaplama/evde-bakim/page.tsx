'use client';

export const dynamic = 'force-dynamic';

import React, { useState, useMemo } from 'react';
import { useTranslations } from 'next-intl';
import { ResultAnnouncement, useSpokenAmount } from '@/components/hesaplama/result-announcement';
import { useIntlLocale } from '@/hooks/use-locale-format';
import { 
  Home, 
  Users, 
  ShieldAlert, 
  CheckCircle2, 
  AlertTriangle,
  Info,
  Building,
  TrendingDown,
  Wallet,
  LayoutDashboard
} from 'lucide-react';

const NET_ASGARI_UCRET_2026 = 22104; // 2026 Tahmini / Gösterge Net Asgari Ücret
const EVDE_BAKIM_MAASI_2026 = 11400; // 2026 Memur Katsayılı Evde Bakım Aylığı

export default function EvdeBakimPage() {
  const t = useTranslations('calcAylik.homeCare');
  const tAnnouncement = useTranslations('calcAylik.announcement');
  const spokenAmount = useSpokenAmount();
  const intlLocale = useIntlLocale();
  const [householdSize, setHouseholdSize] = useState<number>(4);
  const [totalIncome, setTotalIncome] = useState<number>(45000);
  const [isTamBagimli, setIsTamBagimli] = useState<boolean>(true);
  const [hasReport, setHasReport] = useState<boolean>(true);

  const formatCurrency = (val: number) => {
    return Math.round(val).toLocaleString(intlLocale) + ' ₺';
  };

  // 2828 Sayılı Kanun Ek 7. Madde: Net Asgari Ücretin 2/3'ü
  const kisiBasiGelirSiniri = (NET_ASGARI_UCRET_2026 * 2) / 3;

  // =========================================================================
  // MATEMATİKSEL GELİR TESTİ VE KRİTER DEĞERLENDİRME MOTORU
  // =========================================================================
  const calculation = useMemo(() => {
    const size = Math.max(1, householdSize);
    const income = Math.max(0, totalIncome);

    const kisiBasiDusenGelir = income / size;
    const isIncomeEligible = kisiBasiDusenGelir <= kisiBasiGelirSiniri;
    const isMedicallyEligible = isTamBagimli && hasReport;
    const isFullyApproved = isIncomeEligible && isMedicallyEligible;

    const fark = kisiBasiGelirSiniri - kisiBasiDusenGelir;

    return {
      householdSize: size,
      totalIncome: income,
      kisiBasiDusenGelir,
      kisiBasiGelirSiniri,
      isIncomeEligible,
      isMedicallyEligible,
      isFullyApproved,
      fark,
      aylikTutar: EVDE_BAKIM_MAASI_2026,
    };
  }, [householdSize, totalIncome, isTamBagimli, hasReport, kisiBasiGelirSiniri]);

  const announcement = [
    calculation.isFullyApproved && tAnnouncement('care', { amount: spokenAmount(calculation.aylikTutar) }),
    !calculation.isIncomeEligible && tAnnouncement('income'),
    !calculation.isMedicallyEligible && tAnnouncement('report'),
    `${t('stats.perCapitaIncome')} ${spokenAmount(calculation.kisiBasiDusenGelir)}.`,
  ].filter(Boolean).join(' ');

  return (
    <div className="space-y-6">
      
      {/* Üst Başlık & Mevzuat Dayanağı */}
      <div className="bg-surface-raised rounded-xl border border-line p-6 shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-5 mb-6">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-lg bg-surface-hover text-indigo-400 light:text-indigo-700 flex items-center justify-center shadow-inner border border-line">
              <Home className="w-7 h-7" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-fg-0 tracking-tight">
                {t('title')}
              </h1>
              <div className="flex items-center gap-2 mt-0.5">
                <Info size={12} className="text-fg-5" />
                <span className="text-xs text-fg-4 font-medium">
                  {t('subtitle')}
                </span>
              </div>
            </div>
          </div>

          <div className="text-[10px] font-mono font-bold px-3 py-1.5 rounded-md bg-surface text-indigo-300 light:text-indigo-700 border border-indigo-800/50 shadow-sm uppercase tracking-wider">
            {t('limitBadge', { amount: formatCurrency(kisiBasiGelirSiniri) })}
          </div>
        </div>

        {/* Girdi Formu */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          <div className="space-y-2">
            <label htmlFor="evde-bakim-household-size" className="block text-[11px] font-black text-fg-4 uppercase tracking-widest">
              {t('form.householdSize')}
            </label>
            <div className="relative">
              <input
                id="evde-bakim-household-size"
                type="number"
                min="1"
                max="20"
                value={householdSize || ''}
                onChange={(e) => setHouseholdSize(Math.max(1, parseInt(e.target.value, 10) || 1))}
                className="w-full px-3 py-2 bg-surface border border-line rounded-md text-fg text-sm font-bold outline-hidden focus:ring-1 focus:ring-indigo-500 transition-all"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-fg-5 font-bold text-[10px] uppercase               tracking-tighter">{t('form.persons')}</span>
            </div>
                          <span className="text-[10px] text-fg-5 italic block">{t('form.householdSizeHint')}</span>
          </div>

          <div className="space-y-2">
            <label htmlFor="evde-bakim-total-income" className="block text-[11px] font-black text-fg-4 uppercase tracking-widest">
              {t('form.totalIncome')}
            </label>
            <div className="relative">
              <input
                id="evde-bakim-total-income"
                type="number"
                min="0"
                max="500000"
                step="500"
                value={totalIncome || ''}
                onChange={(e) => setTotalIncome(Math.max(0, parseInt(e.target.value, 10) || 0))}
                className="w-full px-3 py-2 bg-surface border border-line rounded-md text-fg text-sm font-bold outline-hidden focus:ring-1 focus:ring-indigo-500 transition-all"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-fg-5 font-bold text-[10px] uppercase">TL</span>
            </div>
            <span className="text-[10px] text-fg-5 italic block">{t('form.totalIncomeHint')}</span>
          </div>

        </div>

        {/* Sağlık ve Rapor Şartları */}
        <div className="mt-6 pt-6 border-t border-line space-y-3">
          <label className="flex items-start gap-4 cursor-pointer select-none p-4 rounded-lg bg-surface border border-line hover:bg-surface-hover/50 transition-all group">
            <div className="mt-1">
              <input
                type="checkbox"
                checked={isTamBagimli}
                onChange={(e) => setIsTamBagimli(e.target.checked)}
                className="w-4 h-4 rounded-sm text-indigo-500 focus:ring-indigo-500 border-line bg-surface-raised"
              />
            </div>
            <div className="space-y-1">
              <span className="text-xs font-bold text-fg-0 block uppercase tracking-wide group-hover:text-indigo-400 light:group-hover:text-indigo-700 transition-colors">
                {t('form.fullyDependentLabel')}
              </span>
              <span className="text-[11px] text-fg-5 leading-relaxed block">
                {t('form.fullyDependentHelp')}
              </span>
            </div>
          </label>

          <label className="flex items-start gap-4 cursor-pointer select-none p-4 rounded-lg bg-surface border border-line hover:bg-surface-hover/50 transition-all group">
            <div className="mt-1">
              <input
                type="checkbox"
                checked={hasReport}
                onChange={(e) => setHasReport(e.target.checked)}
                className="w-4 h-4 rounded-sm text-indigo-500 focus:ring-indigo-500 border-line bg-surface-raised"
              />
            </div>
            <div className="space-y-1">
              <span className="text-xs font-bold text-fg-0 block uppercase tracking-wide group-hover:text-indigo-400 light:group-hover:text-indigo-700 transition-colors">
                {t('form.eReportLabel')}
              </span>
              <span className="text-[11px] text-fg-5 leading-relaxed block">
                {t('form.eReportHelp')}
              </span>
            </div>
          </label>
        </div>
      </div>

      {/* SONUÇ VE DEĞERLENDİRME KARTI */}
      <ResultAnnouncement message={announcement} />
      <div className={`rounded-xl border p-6 shadow-xl animate-in zoom-in-95 duration-300 ${
        calculation.isFullyApproved 
          ? 'bg-emerald-950/10 light:bg-emerald-50/10 border-emerald-900/50 light:border-emerald-200/50' 
          : 'bg-indigo-950/10 light:bg-indigo-50/10 border-indigo-900/50 light:border-indigo-200/50'
      }`}>
        <div className="flex items-start gap-5">
          <div className="mt-1">
            {calculation.isFullyApproved ? (
              <div className="w-12 h-12 rounded-full bg-emerald-900/30 light:bg-emerald-100/30 text-emerald-400 light:text-emerald-700 flex items-center justify-center shadow-inner">
                <CheckCircle2 size={28} />
              </div>
            ) : (
              <div className="w-12 h-12 rounded-full bg-indigo-900/30 light:bg-indigo-100/30 text-indigo-400 light:text-indigo-700 flex items-center justify-center shadow-inner">
                <AlertTriangle size={28} />
              </div>
            )}
          </div>

          <div className="space-y-4 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-fg-0 tracking-tight uppercase">
                {calculation.isFullyApproved 
                  ? t('result.approvedTitle') 
                  : t('result.deniedTitle')}
              </h2>

              <span className={`text-[10px] px-2.5 py-1 rounded-full font-black uppercase tracking-wider border ${
                calculation.isFullyApproved 
                  ? 'bg-emerald-950/40 light:bg-emerald-50/40 text-emerald-400 light:text-emerald-700 border-emerald-800' 
                  : 'bg-indigo-950/40 light:bg-indigo-50/40 text-indigo-400 light:text-indigo-700 border-indigo-800'
              }`}>
                {calculation.isFullyApproved ? t('result.approvedBadge') : t('result.deniedBadge')}
              </span>
            </div>

            <div className="text-sm text-fg-3 leading-relaxed max-w-4xl">
              {calculation.isFullyApproved ? (
                <>
                  {t.rich('result.approvedText', {
                    income: formatCurrency(calculation.kisiBasiDusenGelir),
                    amount: formatCurrency(calculation.aylikTutar),
                    strong: (chunks) => <strong>{chunks}</strong>,
                  })}
                </>
              ) : (
                <div className="space-y-2">
                  {!calculation.isIncomeEligible && (
                    <div className="flex items-center gap-2 text-rose-400 light:text-rose-700 font-bold">
                      <TrendingDown size={14} />
                      <span>{t('result.incomeExceeded', { excess: formatCurrency(-calculation.fark) })}</span>
                    </div>
                  )}
                  {!calculation.isMedicallyEligible && (
                    <div className="flex items-center gap-2 text-amber-400 light:text-amber-800 font-bold">
                      <ShieldAlert size={14} />
                      <span>{t('result.reportRequired')}</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* İstatistikler */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-line">
              <div className="p-4 bg-surface rounded-lg border border-line shadow-sm">
                <span className="text-[10px] font-black text-fg-5 uppercase tracking-widest block mb-1">{t('stats.perCapitaIncome')}</span>
                <div className="text-xl font-black text-fg">
                  {formatCurrency(calculation.kisiBasiDusenGelir)}
                </div>
              </div>

              <div className="p-4 bg-surface rounded-lg border border-line shadow-sm">
                <span className="text-[10px] font-black text-fg-5 uppercase tracking-widest block mb-1">{t('stats.legalLimit')}</span>
                <div className="text-xl font-black text-indigo-400 light:text-indigo-700">
                  {formatCurrency(calculation.kisiBasiGelirSiniri)}
                </div>
              </div>

              <div className="p-4 bg-surface rounded-lg border border-line shadow-sm">
                <span className="text-[10px] font-black text-fg-5 uppercase tracking-widest block mb-1">{t('stats.remainingLimit')}</span>
                <div className={`text-xl font-black ${calculation.fark >= 0 ? 'text-emerald-400 light:text-emerald-700' : 'text-rose-400 light:text-rose-700'}`}>
                  {calculation.fark >= 0 ? '+' + formatCurrency(calculation.fark) : formatCurrency(calculation.fark)}
                </div>
              </div>

              <div className="p-4 bg-surface rounded-lg border border-line shadow-sm">
                <span className="text-[10px] font-black text-fg-5 uppercase tracking-widest block mb-1">{t('stats.careAllowance')}</span>
                <div className="text-xl font-black text-indigo-300 light:text-indigo-700">
                  {formatCurrency(calculation.aylikTutar)} <span className="text-[10px] text-fg-5">{t('stats.perMonth')}</span>
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>

      {/* BAŞVURU ŞARTLARI VE KİMLER BAKICI OLABİLİR? */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        
        <div className="bg-surface-raised rounded-xl border border-line p-5 shadow-lg group hover:border-indigo-500/50 transition-colors">
          <h3 className="text-xs font-black text-fg-0 uppercase tracking-widest mb-4 flex items-center gap-2.5">
            <div className="p-1.5 rounded bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 light:text-indigo-700">
              <Building size={14} />
            </div>
            <span>{t('caregivers.heading')}</span>
          </h3>
          <ul className="text-xs text-fg-3 space-y-2 leading-relaxed font-medium">
                        <li className="flex gap-2"><span>•</span> <span>{t('caregivers.item1')}</span></li>
                        <li className="flex gap-2"><span>•</span> <span>{t('caregivers.item2')}</span></li>
                        <li className="flex gap-2"><span>•</span> <span>{t('caregivers.item3')}</span></li>
                        <li className="flex gap-2 text-indigo-300 light:text-indigo-700"><span>•</span> <span>{t('caregivers.item4')}</span></li>
          </ul>
        </div>

        <div className="bg-surface-raised rounded-xl border border-line p-5 shadow-lg group hover:border-indigo-500/50 transition-colors">
          <h3 className="text-xs font-black text-fg-0 uppercase tracking-widest mb-4 flex items-center gap-2.5">
            <div className="p-1.5 rounded bg-amber-500/10 border border-amber-500/20 text-amber-400 light:text-amber-800">
              <ShieldAlert size={14} />
            </div>
            <span>{t('procedure.heading')}</span>
          </h3>
          <ul className="text-xs text-fg-3 space-y-2 leading-relaxed font-medium">
                        <li className="flex gap-2"><span>•</span> <span>{t('procedure.item1')}</span></li>
                        <li className="flex gap-2"><span>•</span> <span>{t('procedure.item2')}</span></li>
                        <li className="flex gap-2"><span>•</span> <span>{t('procedure.item3')}</span></li>
          </ul>
        </div>

      </div>

    </div>
  );
}
