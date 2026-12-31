'use client';

export const dynamic = 'force-dynamic';

import React, { useState, useMemo } from 'react';
import { useTranslations } from 'next-intl';
import { ResultAnnouncement, useSpokenAmount } from '@/components/hesaplama/result-announcement';
import { useIntlLocale } from '@/hooks/use-locale-format';
import { 
  Briefcase, 
  AlertTriangle, 
  CheckCircle2, 
  Receipt, 
  FileSpreadsheet,
  HelpCircle,
  ShieldCheck,
  Info,
  Scale,
  TrendingDown,
  Clock,
  History
} from 'lucide-react';

const KIDEM_TAVANI_2026 = 41828; // 2026 Resmi Kıdem Tazminatı Tavanı (TL / Yıl)
const DAMGA_VERGISI_ORANI = 0.00759; // Binde 7,59

export default function KidemIhbarPage() {
  const t = useTranslations('calcEmeklilik.severance');
  const spokenAmount = useSpokenAmount();
  const intlLocale = useIntlLocale();
  const [years, setYears] = useState<number>(4);
  const [months, setMonths] = useState<number>(6);
  const [days, setDays] = useState<number>(15);
  const [grossSalary, setGrossSalary] = useState<number>(38000);
  const [regularPerks, setRegularPerks] = useState<number>(4500); // Yemek, yol, ikramiye giydirilmiş ek haklar
  const [includeIhbar, setIncludeIhbar] = useState<boolean>(true);
  const [isHealthResignation, setIsHealthResignation] = useState<boolean>(false);

  const formatCurrency = (val: number) => {
    return Math.round(val).toLocaleString(intlLocale) + ' ₺';
  };

  // =========================================================================
  // MATEMATİKSEL KIDEM VE İHBAR TAZMİNATI HESAP MOTORU (1475 K. 14 / 4857 K. 17)
  // =========================================================================
  const calculation = useMemo(() => {
    // Toplam Giydirilmiş Brüt Aylık Ücret
    const giydirilmisBrut = Math.max(0, grossSalary + regularPerks);

    // Kıdem Tavan Kontrolü: Giydirilmiş brüt ücret tavanı aşarsa tavan uygulanır
    const isTavanAsildi = giydirilmisBrut > KIDEM_TAVANI_2026;
    const kidemBazUcret = isTavanAsildi ? KIDEM_TAVANI_2026 : giydirilmisBrut;

    // Toplam Hizmet Süresi (Yıl Cinsinden Kesirli)
    const toplamGun = (years * 365) + (months * 30) + days;
    const toplamYil = toplamGun / 365;

    // 1 Yıl Şartı Denetimi: Kıdem için en az 365 gün çalışılmış olmalıdır
    const isKidemHakEdildi = toplamGun >= 365;

    // Brüt Kıdem Tazminatı: Her tam yıl için 30 günlük (1 aylık) baz ücret + artık süreler
    const brutKidem = isKidemHakEdildi ? (kidemBazUcret * toplamYil) : 0;

    // Kıdemden YALNIZCA Damga Vergisi Kesilir (%0,759). Gelir vergisi ve SGK KESİLMEZ!
    const kidemDamgaVergisi = brutKidem * DAMGA_VERGISI_ORANI;
    const netKidem = brutKidem - kidemDamgaVergisi;

    // =========================================================================
    // İHBAR TAZMİNATI HESABI (4857 SAYILI KANUN 17. MADDE)
    // =========================================================================
    let ihbarHaftasi = 0;
    if (toplamGun < 180) {
      ihbarHaftasi = 2; // 6 aydan az: 2 hafta
    } else if (toplamGun < 540) {
      ihbarHaftasi = 4; // 6 ay - 1.5 yıl: 4 hafta
    } else if (toplamGun < 1080) {
      ihbarHaftasi = 6; // 1.5 yıl - 3 yıl: 6 hafta
    } else {
      ihbarHaftasi = 8; // 3 yıldan fazla: 8 hafta
    }

    // İhbar tazminatında kıdem tavanı UYGULANMAZ; giydirilmiş brüt baz alınır!
    const gunlukBrut = giydirilmisBrut / 30;
    const brutIhbar = includeIhbar && !isHealthResignation ? (gunlukBrut * (ihbarHaftasi * 7)) : 0;

    // İhbardan Gelir Vergisi (%15-20 dilimi ortalama %15 baz alınır) ve Damga Vergisi kesilir
    const ihbarGelirVergisi = brutIhbar * 0.15;
    const ihbarDamgaVergisi = brutIhbar * DAMGA_VERGISI_ORANI;
    const netIhbar = brutIhbar - ihbarGelirVergisi - ihbarDamgaVergisi;

    // Genel Toplamlar
    const toplamBrutTazminat = brutKidem + brutIhbar;
    const toplamNetEleGecen = netKidem + netIhbar;
    const toplamKesinti = (brutKidem - netKidem) + (brutIhbar - netIhbar);

    return {
      giydirilmisBrut,
      kidemBazUcret,
      isTavanAsildi,
      toplamGun,
      toplamYil,
      isKidemHakEdildi,
      brutKidem,
      kidemDamgaVergisi,
      netKidem,
      ihbarHaftasi,
      brutIhbar,
      ihbarGelirVergisi,
      ihbarDamgaVergisi,
      netIhbar,
      toplamBrutTazminat,
      toplamNetEleGecen,
      toplamKesinti,
    };
  }, [years, months, days, grossSalary, regularPerks, includeIhbar, isHealthResignation]);

  return (
    <div className="space-y-6">
      
      {/* Engelli Çalışan İçin 24/I-a Bilgilendirme Kutusu */}
      <div className="bg-indigo-950/20 light:bg-indigo-50/20 border border-indigo-800 p-5 rounded-lg shadow-lg">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-full bg-indigo-900/50 light:bg-indigo-100/50 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-6 h-6 text-indigo-400 light:text-indigo-700" />
          </div>
          <div className="space-y-1.5">
            <h2 className="font-bold text-lg text-indigo-400 light:text-indigo-700 tracking-tight">
              {t('alert.title')}
            </h2>
            <p className="text-sm text-fg-3 leading-relaxed">
              {t.rich('alert.body', { strong: (chunks) => <strong>{chunks}</strong> })}
            </p>
          </div>
        </div>
      </div>

      {/* Başlık ve Girdi Formu */}
      <div className="bg-surface-raised rounded-xl border border-line p-6 shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-5 mb-6">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-lg bg-surface-hover text-indigo-400 light:text-indigo-700 flex items-center justify-center shadow-inner border border-line">
              <Briefcase className="w-7 h-7" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-fg-0 tracking-tight">
                {t('header.title')}
              </h1>
              <div className="flex items-center gap-2 mt-0.5">
                <Info size={12} className="text-fg-5" />
                <span className="text-xs text-fg-4 font-medium">
                  {t('header.subtitle')}
                </span>
              </div>
            </div>
          </div>

          <div className="text-[10px] font-mono font-bold px-3 py-1.5 rounded-md bg-surface text-indigo-300 light:text-indigo-700 border border-indigo-800/50 shadow-sm uppercase tracking-wider">
            {t('header.ceilingBadge', { amount: formatCurrency(KIDEM_TAVANI_2026) })}
          </div>
        </div>

        {/* Hizmet Süresi */}
        <fieldset className="min-w-0 space-y-3 mb-6">
          <legend className="block text-[11px] font-black text-fg-4 uppercase tracking-widest">
            {t('form.serviceDuration.label')}
          </legend>
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-1">
              <input
                id="kidem-ihbar-years"
                type="number"
                min="0"
                max="50"
                value={years || ''}
                onChange={(e) => setYears(Math.max(0, parseInt(e.target.value, 10) || 0))}
                className="w-full px-3 py-2 bg-surface border border-line rounded-md text-fg text-sm font-bold outline-hidden focus:ring-1 focus:ring-indigo-500 transition-all text-center"
              />
              <label htmlFor="kidem-ihbar-years" className="text-[10px] text-fg-5 uppercase font-black tracking-tighter block text-center">{t('form.serviceDuration.years')}</label>
            </div>
            <div className="space-y-1">
              <input
                id="kidem-ihbar-months"
                type="number"
                min="0"
                max="11"
                value={months || ''}
                onChange={(e) => setMonths(Math.min(11, Math.max(0, parseInt(e.target.value, 10) || 0)))}
                className="w-full px-3 py-2 bg-surface border border-line rounded-md text-fg text-sm font-bold outline-hidden focus:ring-1 focus:ring-indigo-500 transition-all text-center"
              />
              <label htmlFor="kidem-ihbar-months" className="text-[10px] text-fg-5 uppercase font-black tracking-tighter block text-center">{t('form.serviceDuration.months')}</label>
            </div>
            <div className="space-y-1">
              <input
                id="kidem-ihbar-days"
                type="number"
                min="0"
                max="29"
                value={days || ''}
                onChange={(e) => setDays(Math.min(29, Math.max(0, parseInt(e.target.value, 10) || 0)))}
                className="w-full px-3 py-2 bg-surface border border-line rounded-md text-fg text-sm font-bold outline-hidden focus:ring-1 focus:ring-indigo-500 transition-all text-center"
              />
              <label htmlFor="kidem-ihbar-days" className="text-[10px] text-fg-5 uppercase font-black tracking-tighter block text-center">{t('form.serviceDuration.days')}</label>
            </div>
          </div>
        </fieldset>

        {/* Maaş ve Yan Haklar */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label htmlFor="kidem-ihbar-gross-salary" className="block text-[11px] font-black text-fg-4 uppercase tracking-widest">
              {t('form.grossSalary.label')}
            </label>
            <div className="relative">
              <input
                id="kidem-ihbar-gross-salary"
                type="number"
                min="20000"
                max="1000000"
                step="500"
                value={grossSalary || ''}
                onChange={(e) => setGrossSalary(Math.max(0, parseInt(e.target.value, 10) || 0))}
                className="w-full px-3 py-2 bg-surface border border-line rounded-md text-fg text-sm font-bold outline-hidden focus:ring-1 focus:ring-indigo-500 transition-all"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-fg-5 font-bold text-[10px] uppercase">TL</span>
            </div>
            <span className="text-[10px] text-fg-5 italic block">{t('form.grossSalary.hint')}</span>
          </div>

          <div className="space-y-2">
            <label htmlFor="kidem-ihbar-perks" className="block text-[11px] font-black text-fg-4 uppercase tracking-widest">
              {t('form.perks.label')}
            </label>
            <div className="relative">
              <input
                id="kidem-ihbar-perks"
                type="number"
                min="0"
                max="500000"
                step="100"
                value={regularPerks || ''}
                onChange={(e) => setRegularPerks(Math.max(0, parseInt(e.target.value, 10) || 0))}
                className="w-full px-3 py-2 bg-surface border border-line rounded-md text-fg text-sm font-bold outline-hidden focus:ring-1 focus:ring-indigo-500 transition-all"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-fg-5 font-bold text-[10px] uppercase">TL</span>
            </div>
            <span className="text-[10px] text-fg-5 italic block">{t('form.perks.hint')}</span>
          </div>
        </div>

        {/* Fesih Türü ve Seçenekler */}
        <div className="mt-6 pt-6 border-t border-line space-y-3">
          <label className="flex items-start gap-4 cursor-pointer select-none p-4 rounded-lg bg-surface border border-line hover:bg-surface-hover/50 transition-all group">
            <div className="mt-1">
              <input
                type="checkbox"
                checked={isHealthResignation}
                onChange={(e) => setIsHealthResignation(e.target.checked)}
                className="w-4 h-4 rounded-sm text-indigo-500 focus:ring-indigo-500 border-line bg-surface-raised"
              />
            </div>
            <div className="space-y-1">
              <span className="text-xs font-bold text-fg-0 block uppercase tracking-wide group-hover:text-indigo-400 light:group-hover:text-indigo-700 transition-colors">
                {t('form.healthResignation.label')}
              </span>
              <span className="text-[11px] text-fg-5 leading-relaxed block">
                {t('form.healthResignation.hint')}
              </span>
            </div>
          </label>

          {!isHealthResignation && (
            <label className="flex items-start gap-4 cursor-pointer select-none p-4 rounded-lg bg-surface border border-line hover:bg-surface-hover/50 transition-all group">
              <div className="mt-1">
                <input
                  type="checkbox"
                  checked={includeIhbar}
                  onChange={(e) => setIncludeIhbar(e.target.checked)}
                  className="w-4 h-4 rounded-sm text-indigo-500 focus:ring-indigo-500 border-line bg-surface-raised"
                />
              </div>
              <div className="space-y-1">
                <span className="text-xs font-bold text-fg-0 block uppercase tracking-wide group-hover:text-indigo-400 light:group-hover:text-indigo-700 transition-colors">
                  {t('noticeOption.label')}
                </span>
                <span className="text-[11px] text-fg-5 leading-relaxed block">
                  {t('noticeOption.hint')}
                </span>
              </div>
            </label>
          )}
        </div>
      </div>

      {/* TAVAN UYARISI */}
      {calculation.isTavanAsildi && (
        <div className="bg-amber-950/20 light:bg-amber-50/20 border border-amber-800/50 p-4 rounded-lg flex items-start gap-3 animate-in slide-in-from-top-1">
          <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
          <div className="text-[11px] text-amber-200/80 light:text-amber-800/80 leading-relaxed">
            <strong className="text-amber-400 light:text-amber-800 block mb-0.5">{t('ceilingWarning.title')}</strong> 
            {t.rich('ceilingWarning.body', {
              gross: formatCurrency(calculation.giydirilmisBrut),
              ceiling: formatCurrency(KIDEM_TAVANI_2026),
              amount: (chunks) => <strong className="text-fg">{chunks}</strong>,
            })}
          </div>
        </div>
      )}

      <ResultAnnouncement
        message={Number.isFinite(calculation.toplamNetEleGecen) ? [
          `${t('cards.total.label')} ${spokenAmount(calculation.toplamNetEleGecen)}.`,
          `${t('cards.netSeverance.label')} ${spokenAmount(calculation.netKidem)}.`,
          `${t('cards.netNotice.label')} ${spokenAmount(calculation.netIhbar)}.`,
        ].join(' ') : ''}
      />

      {/* NET SONUÇ KARTLARI */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        
        <div className="p-6 rounded-xl border border-indigo-900/50 light:border-indigo-200/50 bg-indigo-950/10 light:bg-indigo-50/10 shadow-xl animate-in zoom-in-95 duration-300">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs uppercase font-black text-fg-4             tracking-widest">{t('cards.netSeverance.label')}</span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-surface-hover text-indigo-300 light:text-indigo-700 border border-line">{t('cards.netSeverance.badge')}</span>
          </div>
          <div className="text-3xl font-black text-fg mb-2">{formatCurrency(calculation.netKidem)}</div>
          <p className="text-[11px] text-fg-5 font-medium">
                        {calculation.isKidemHakEdildi ? t('cards.netSeverance.years', { years: calculation.toplamYil.toFixed(2) }) : t('cards.netSeverance.notEligible')}
          </p>
        </div>

        <div className="p-6 rounded-xl border border-line bg-surface-raised shadow-xl animate-in zoom-in-95 duration-300 delay-75">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs uppercase font-black text-fg-4             tracking-widest">{t('cards.netNotice.label')}</span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-surface text-fg-4 border border-line">{t('cards.netNotice.weeks', { weeks: calculation.ihbarHaftasi })}</span>
          </div>
          <div className="text-3xl font-black text-fg mb-2">{formatCurrency(calculation.netIhbar)}</div>
          <p className="text-[11px] text-fg-5 font-medium italic">
                        {isHealthResignation ? t('cards.netNotice.resignation') : includeIhbar ? t('cards.netNotice.deducted') : t('cards.netNotice.excluded')}
          </p>
        </div>

        <div className="p-6 rounded-xl border border-emerald-900/50 light:border-emerald-200/50 bg-emerald-950/10 light:bg-emerald-50/10 shadow-xl animate-in zoom-in-95 duration-300 delay-150">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs uppercase font-black text-emerald-400 light:text-emerald-700             tracking-widest">{t('cards.total.label')}</span>
                        <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-600 text-white shadow-sm uppercase">{t('cards.total.badge')}</span>
          </div>
          <div className="text-3xl font-black text-emerald-400 light:text-emerald-700 mb-2">{formatCurrency(calculation.toplamNetEleGecen)}</div>
          <p className="text-[11px] text-fg-5 font-medium flex items-center gap-1.5">
            <CheckCircle2 size={12} className="text-emerald-500" />
            {t('cards.total.hint')}
          </p>
        </div>

      </div>

      {/* DETAYLI KALEM VE KESİNTİ DÖKÜM TABLOSU */}
      <div className="bg-surface-raised rounded-xl border border-line overflow-hidden shadow-xl">
        <div className="bg-surface-hover text-fg px-5 py-3.5 flex items-center justify-between border-b border-line">
          <div className="flex items-center gap-2.5 font-bold text-xs sm:text-sm uppercase tracking-wider">
            <FileSpreadsheet className="w-4 h-4 text-indigo-400 light:text-indigo-700" />
            <span>{t('table.title')}</span>
          </div>
          <span className="text-[11px] font-mono font-bold text-indigo-300 light:text-indigo-700 bg-indigo-950/50 light:bg-indigo-50/50 border border-indigo-800/60 px-2 py-0.5 rounded">
                        {t('table.duration', { years, months, days })}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-surface text-fg-4 font-bold uppercase text-[10px] tracking-widest border-b border-line">
                <th className="p-4">{t('table.columns.item')}</th>
                <th className="p-4">{t('table.columns.baseSalary')}</th>
                <th className="p-4 text-right">{t('table.columns.gross')}</th>
                <th className="p-4 text-right text-rose-400 light:text-rose-700">{t('table.columns.incomeTax')}</th>
                <th className="p-4 text-right text-rose-400 light:text-rose-700">{t('table.columns.stampTax')}</th>
                <th className="p-4 text-right text-emerald-400 light:text-emerald-700 bg-emerald-950/20 light:bg-emerald-50/20 font-black">{t('table.columns.net')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line text-fg-3">
              <tr className="hover:bg-white/5 transition-colors">
                <td className="p-4 font-bold text-fg-0">{t('table.rows.severance')}</td>
                <td className="p-4 text-fg-5 italic">{formatCurrency(calculation.kidemBazUcret)}</td>
                <td className="p-4 text-right font-medium">{formatCurrency(calculation.brutKidem)}</td>
                <td className="p-4 text-right text-fg-6">{t('table.rows.exempt')}</td>
                <td className="p-4 text-right text-rose-400 light:text-rose-700">-{formatCurrency(calculation.kidemDamgaVergisi)}</td>
                <td className="p-4 text-right font-black text-emerald-400 light:text-emerald-700 bg-emerald-950/20 light:bg-emerald-50/20">{formatCurrency(calculation.netKidem)}</td>
              </tr>
              <tr className="hover:bg-white/5 transition-colors">
                <td className="p-4 font-bold text-fg-0">{t('table.rows.notice')}</td>
                <td className="p-4 text-fg-5 italic">{formatCurrency(calculation.giydirilmisBrut)}</td>
                <td className="p-4 text-right font-medium">{formatCurrency(calculation.brutIhbar)}</td>
                <td className="p-4 text-right text-rose-400 light:text-rose-700">-{formatCurrency(calculation.ihbarGelirVergisi)}</td>
                <td className="p-4 text-right text-rose-400 light:text-rose-700">-{formatCurrency(calculation.ihbarDamgaVergisi)}</td>
                <td className="p-4 text-right font-black text-emerald-400 light:text-emerald-700 bg-emerald-950/20 light:bg-emerald-50/20">{formatCurrency(calculation.netIhbar)}</td>
              </tr>
              <tr className="bg-surface-hover font-black text-fg-0 border-t border-indigo-500/30">
                <td className="p-4 text-sm uppercase" colSpan={2}>{t('table.rows.totals')}</td>
                <td className="p-4 text-right text-sm">{formatCurrency(calculation.toplamBrutTazminat)}</td>
                <td className="p-4 text-right text-rose-400 light:text-rose-700">-{formatCurrency(calculation.ihbarGelirVergisi)}</td>
                <td className="p-4 text-right text-rose-400 light:text-rose-700">-{formatCurrency(calculation.toplamKesinti - calculation.ihbarGelirVergisi)}</td>
                <td className="p-4 text-right text-sm text-emerald-400 light:text-emerald-700 bg-emerald-500/10 shadow-inner font-black">
                  {formatCurrency(calculation.toplamNetEleGecen)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
