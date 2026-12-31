'use client';

export const dynamic = 'force-dynamic';

import React, { useState, useMemo } from 'react';
import { useTranslations } from 'next-intl';
import { ResultAnnouncement, useSpokenAmount } from '@/components/hesaplama/result-announcement';
import { useIntlLocale } from '@/hooks/use-locale-format';
import { 
  Users, 
  ShieldAlert, 
  CheckCircle2, 
  AlertTriangle,
  AlertCircle,
  Receipt,
  FileCheck,
  Info,
  Wallet,
  TrendingDown,
  LayoutDashboard
} from 'lucide-react';

const NET_ASGARI_UCRET_2026 = 22104; // 2026 Gösterge Net Asgari Ücret

// 2026 Yılı 2022 Sayılı Kanun Kapsamındaki Aylıklar (Memur maaş katsayısına endeksli)
const MAAS_40_69 = 3750; // %40 - %69 Arası Aylık
const MAAS_70_USTU = 5625; // %70 ve Üzeri Aylık
const MAAS_18_YAS_ALTI = 3750; // 18 Yaş Altı Engelli Yakını Aylığı

export default function EngelliAyligiPage() {
  const t = useTranslations('calcAylik.disabilityPension');
  const tAnnouncement = useTranslations('calcAylik.announcement');
  const spokenAmount = useSpokenAmount();
  const intlLocale = useIntlLocale();
  const [householdSize, setHouseholdSize] = useState<number>(3);
  const [totalIncome, setTotalIncome] = useState<number>(18000);
  const [disabilityRate, setDisabilityRate] = useState<number>(55);
  const [hasSgk, setHasSgk] = useState<boolean>(false);
  const [receivesEvdeBakim, setReceivesEvdeBakim] = useState<boolean>(false);

  const formatCurrency = (val: number) => {
    return Math.round(val).toLocaleString(intlLocale) + ' ₺';
  };

  // 2022 Sayılı Kanun Gereği: Kişi başı gelir Net Asgari Ücretin 1/3'ünü aşamaz
  const kisiBasiSinir = NET_ASGARI_UCRET_2026 / 3;

  // =========================================================================
  // MATEMATİKSEL MUHTAÇLIK VE ŞART HESAP MOTORU
  // =========================================================================
  const calculation = useMemo(() => {
    const size = Math.max(1, householdSize);
    
    // Evde bakım maaşı alınıyorsa hane gelirine dahil edilir mi? 
    // 2022 yönetmeliği gereği haneye giren her türlü resmi gelir (evde bakım dahil) hesaplamaya katılır!
    const effectiveIncome = totalIncome + (receivesEvdeBakim ? 11400 : 0);
    const kisiBasiGelir = effectiveIncome / size;

    const isIncomeEligible = kisiBasiGelir < kisiBasiSinir;
    const isSgkEligible = !hasSgk; // SGK'lı olmamak şart
    const isRateEligible = disabilityRate >= 40;

    const isApproved = isIncomeEligible && isSgkEligible && isRateEligible;

    let aylikTutar = 0;
    let kategori: 'rate70' | 'rate40' | 'below40' = 'below40';

    if (disabilityRate >= 70) {
      aylikTutar = MAAS_70_USTU;
      kategori = 'rate70';
    } else if (disabilityRate >= 40) {
      aylikTutar = MAAS_40_69;
      kategori = 'rate40';
    } else {
      aylikTutar = 0;
      kategori = 'below40';
    }

    const fark = kisiBasiSinir - kisiBasiGelir;

    return {
      size,
      effectiveIncome,
      kisiBasiGelir,
      kisiBasiSinir,
      isIncomeEligible,
      isSgkEligible,
      isRateEligible,
      isApproved,
      aylikTutar,
      kategori,
      fark,
    };
  }, [householdSize, totalIncome, disabilityRate, hasSgk, receivesEvdeBakim, kisiBasiSinir]);

  const announcement = [
    calculation.isApproved && tAnnouncement('pension', { amount: spokenAmount(calculation.aylikTutar) }),
    !calculation.isSgkEligible && tAnnouncement('insurance'),
    !calculation.isIncomeEligible && tAnnouncement('income'),
    !calculation.isRateEligible && tAnnouncement('rate'),
    `${t('stats.perCapitaIncome')} ${spokenAmount(calculation.kisiBasiGelir)}.`,
  ].filter(Boolean).join(' ');

  return (
    <div className="space-y-6">
      
      {/* Üst Başlık & Mevzuat Dayanağı */}
      <div className="bg-surface-raised rounded-xl border border-line p-6 shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-5 mb-6">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-lg bg-surface-hover text-indigo-400 light:text-indigo-700 flex items-center justify-center shadow-inner border border-line">
              <Users className="w-7 h-7" />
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
            {t('limitBadge', { amount: formatCurrency(kisiBasiSinir) })}
          </div>
        </div>

        {/* Girdi Formu */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          <div className="space-y-2">
            <label htmlFor="engelli-ayligi-household-size" className="block text-[11px] font-black text-fg-4 uppercase tracking-widest">
              {t('form.householdSize')}
            </label>
            <div className="relative">
              <input
                id="engelli-ayligi-household-size"
                type="number"
                min="1"
                max="20"
                value={householdSize || ''}
                onChange={(e) => setHouseholdSize(Math.max(1, parseInt(e.target.value, 10) || 1))}
                className="w-full px-3 py-2 bg-surface border border-line rounded-md text-fg text-sm font-bold outline-hidden focus:ring-1 focus:ring-indigo-500 transition-all"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-fg-5 font-bold text-[10px] uppercase">{t('form.persons')}</span>
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="engelli-ayligi-household-income" className="block text-[11px] font-black text-fg-4 uppercase tracking-widest">
              {t('form.householdIncome')}
            </label>
            <div className="relative">
              <input
                id="engelli-ayligi-household-income"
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
          </div>

          <div className="space-y-2">
            <label htmlFor="engelli-ayligi-disability-rate" className="block text-[11px] font-black text-fg-4 uppercase tracking-widest">
              {t('form.disabilityRate')}
            </label>
            <div className="relative">
              <input
                id="engelli-ayligi-disability-rate"
                type="number"
                min="0"
                max="100"
                value={disabilityRate || ''}
                onChange={(e) => setDisabilityRate(Math.min(100, Math.max(0, parseInt(e.target.value, 10) || 0)))}
                className="w-full px-3 py-2 bg-surface border border-line rounded-md text-fg text-sm font-bold outline-hidden focus:ring-1 focus:ring-indigo-500 transition-all"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-fg-5 font-bold text-sm">%</span>
            </div>
          </div>

        </div>

        {/* İlave Şart Onay Kutuları */}
        <div className="mt-6 pt-6 border-t border-line space-y-3">
          
          <label className="flex items-start gap-4 cursor-pointer select-none p-4 rounded-lg bg-surface border border-line hover:bg-surface-hover/50 transition-all group">
            <div className="mt-1">
              <input
                type="checkbox"
                checked={hasSgk}
                onChange={(e) => setHasSgk(e.target.checked)}
                className="w-4 h-4 rounded-sm text-indigo-500 focus:ring-indigo-500 border-line bg-surface-raised"
              />
            </div>
            <div className="space-y-1">
              <span className="text-xs font-bold text-fg-0 block uppercase tracking-wide group-hover:text-indigo-400 light:group-hover:text-indigo-700 transition-colors">
                {t('form.sgkLabel')}
              </span>
              <span className="text-[11px] text-fg-5 leading-relaxed block">
                {t('form.sgkHelp')}
              </span>
            </div>
          </label>

          <label className="flex items-start gap-4 cursor-pointer select-none p-4 rounded-lg bg-surface border border-line hover:bg-surface-hover/50 transition-all group">
            <div className="mt-1">
              <input
                type="checkbox"
                checked={receivesEvdeBakim}
                onChange={(e) => setReceivesEvdeBakim(e.target.checked)}
                className="w-4 h-4 rounded-sm text-indigo-500 focus:ring-indigo-500 border-line bg-surface-raised"
              />
            </div>
            <div className="space-y-1">
              <span className="text-xs font-bold text-fg-0 block uppercase tracking-wide group-hover:text-indigo-400 light:group-hover:text-indigo-700 transition-colors">
                {t('form.homeCareLabel')}
              </span>
              <span className="text-[11px] text-fg-5 leading-relaxed block">
                {t('form.homeCareHelp')}
              </span>
            </div>
          </label>

        </div>
      </div>

      {/* SONUÇ KARTLARI */}
      <ResultAnnouncement message={announcement} />
      <div className={`rounded-xl border p-6 shadow-xl animate-in zoom-in-95 duration-300 ${
        calculation.isApproved 
          ? 'bg-emerald-950/10 light:bg-emerald-50/10 border-emerald-900/50 light:border-emerald-200/50' 
          : 'bg-indigo-950/10 light:bg-indigo-50/10 border-indigo-900/50 light:border-indigo-200/50'
      }`}>
        <div className="flex items-start gap-5">
          <div className="mt-1">
            {calculation.isApproved ? (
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
                {calculation.isApproved 
                  ? t('result.approvedTitle') 
                  : t('result.deniedTitle')}
              </h2>

              <span className={`text-[10px] px-2.5 py-1 rounded-full font-black uppercase tracking-wider border ${
                calculation.isApproved 
                  ? 'bg-emerald-950/40 light:bg-emerald-50/40 text-emerald-400 light:text-emerald-700 border-emerald-800' 
                  : 'bg-indigo-950/40 light:bg-indigo-50/40 text-indigo-400 light:text-indigo-700 border-indigo-800'
              }`}>
                {calculation.isApproved ? t('result.approvedBadge') : t('result.deniedBadge')}
              </span>
            </div>

            <div className="text-sm text-fg-3 leading-relaxed max-w-4xl">
              {calculation.isApproved ? (
                <>
                  {t.rich('result.approvedText', {
                    income: formatCurrency(calculation.kisiBasiGelir),
                    limit: formatCurrency(calculation.kisiBasiSinir),
                    amount: formatCurrency(calculation.aylikTutar),
                    strong: (chunks) => <strong>{chunks}</strong>,
                  })}
                </>
              ) : (
                <div className="space-y-2">
                  {hasSgk && (
                    <div className="flex items-center gap-2 text-rose-400 light:text-rose-700 font-bold">
                      <TrendingDown size={14} />
                      <span>{t('result.activeInsurance')}</span>
                    </div>
                  )}
                  {!calculation.isIncomeEligible && (
                    <div className="flex items-center gap-2 text-rose-400 light:text-rose-700 font-bold">
                      <TrendingDown size={14} />
                      <span>{t('result.incomeExceeded', { income: formatCurrency(calculation.kisiBasiGelir), excess: formatCurrency(-calculation.fark) })}</span>
                    </div>
                  )}
                  {disabilityRate < 40 && (
                    <div className="flex items-center gap-2 text-amber-400 light:text-amber-800 font-bold">
                      <AlertCircle size={14} />
                      <span>{t('result.rateTooLow')}</span>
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
                  {formatCurrency(calculation.kisiBasiGelir)}
                </div>
              </div>

              <div className="p-4 bg-surface rounded-lg border border-line shadow-sm">
                <span className="text-[10px] font-black text-fg-5 uppercase tracking-widest block mb-1">{t('stats.needsLimit')}</span>
                <div className="text-xl font-black text-indigo-400 light:text-indigo-700">
                  {formatCurrency(calculation.kisiBasiSinir)}
                </div>
              </div>

              <div className="p-4 bg-surface rounded-lg border border-line shadow-sm">
                <span className="text-[10px] font-black text-fg-5 uppercase                 tracking-widest block mb-1">{t('stats.reportStatus')}</span>
                <div className="text-xl font-black text-indigo-300 light:text-indigo-700">
                                  {t('stats.rateValue', { rate: disabilityRate })}
                </div>
              </div>

              <div className="p-4 bg-surface rounded-lg border border-line shadow-sm">
                <span className="text-[10px] font-black text-fg-5 uppercase tracking-widest block mb-1">{t('stats.grantedPension')}</span>
                <div className="text-xl font-black text-emerald-400 light:text-emerald-700">
                  {formatCurrency(calculation.aylikTutar)} <span className="text-[10px] text-fg-5">{t('stats.perMonth')}</span>
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>

      {/* 2026 KADEMELİ AY LIK TUTARLARI TABLOSU */}
      <div className="bg-surface-raised rounded-xl border border-line overflow-hidden shadow-xl">
        <div className="bg-surface-hover text-fg px-5 py-3.5 flex items-center justify-between border-b border-line">
          <div className="flex items-center gap-2.5 font-bold text-xs sm:text-sm uppercase tracking-wider">
            <Wallet className="w-4 h-4 text-indigo-400 light:text-indigo-700" />
            <span>{t('table.heading')}</span>
          </div>
          <span className="text-[11px] font-mono font-bold text-indigo-300 light:text-indigo-700 bg-indigo-950/50 light:bg-indigo-50/50 border border-indigo-800/60 px-2 py-0.5 rounded">
            {t('table.indexed')}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-surface text-fg-4 font-bold uppercase text-[10px] tracking-widest border-b border-line">
                <th className="p-4">{t('table.colType')}</th>
                <th className="p-4">{t('table.colScope')}</th>
                <th className="p-4">{t('table.colIncome')}</th>
                <th className="p-4 text-right">{t('table.colAmount')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line text-fg-3">
              <tr className={`hover:bg-white/5 transition-colors ${disabilityRate >= 40 && disabilityRate < 70 ? 'bg-indigo-950/20 light:bg-indigo-50/20' : ''}`}>
                <td className="p-4 font-bold text-fg-0">{t('table.rate40Type')}</td>
                <td className="p-4 text-fg-4 font-medium">{t('table.rate40Scope')}</td>
                <td className="p-4 text-fg-5 font-mono text-[10px]">{t('table.perCapitaBelow', { limit: formatCurrency(kisiBasiSinir) })}</td>
                <td className="p-4 text-right font-black text-indigo-400 light:text-indigo-700 text-sm">
                  {formatCurrency(MAAS_40_69)}
                </td>
              </tr>
              <tr className={`hover:bg-white/5 transition-colors ${disabilityRate >= 70 ? 'bg-emerald-950/20 light:bg-emerald-50/20' : ''}`}>
                <td className="p-4 font-bold text-fg-0">{t('table.rate70Type')}</td>
                <td className="p-4 text-fg-4 font-medium">{t('table.rate70Scope')}</td>
                <td className="p-4 text-fg-5 font-mono text-[10px]">{t('table.perCapitaBelow', { limit: formatCurrency(kisiBasiSinir) })}</td>
                <td className="p-4 text-right font-black text-emerald-400 light:text-emerald-700 text-sm">
                  {formatCurrency(MAAS_70_USTU)}
                </td>
              </tr>
              <tr className="hover:bg-white/5 transition-colors">
                <td className="p-4 font-bold text-fg-0">{t('table.under18Type')}</td>
                <td className="p-4 text-fg-4 font-medium">{t('table.under18Scope')}</td>
                <td className="p-4 text-fg-5 font-mono text-[10px]">{t('table.perCapitaBelow', { limit: formatCurrency(kisiBasiSinir) })}</td>
                <td className="p-4 text-right font-black text-indigo-400 light:text-indigo-700 text-sm">
                  {formatCurrency(MAAS_18_YAS_ALTI)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
