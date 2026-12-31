'use client';

export const dynamic = 'force-dynamic';

import React, { useState, useMemo } from 'react';
import { useTranslations } from 'next-intl';
import { useIntlLocale } from '@/hooks/use-locale-format';
import { ResultAnnouncement, useSpokenAmount } from '@/components/hesaplama/result-announcement';
import { 
  Receipt, 
  Info, 
  ShieldCheck,
  FileSpreadsheet,
  TrendingUp,
  ChevronRight,
  Calculator,
  Scale
} from 'lucide-react';

interface DegreeInfo {
  degree: number;
  officialDiscount2026: number; // TL / ay
}

const DEGREES: DegreeInfo[] = [
  { degree: 1, officialDiscount2026: 9900 },
  { degree: 2, officialDiscount2026: 5600 },
  { degree: 3, officialDiscount2026: 2400 },
];

const TAX_BRACKETS = [
  { rate: 15, key: 'first' },
  { rate: 20, key: 'second' },
  { rate: 27, key: 'third' },
  { rate: 35, key: 'fourth' },
  { rate: 40, key: 'fifth' },
];

export default function VergiIndirimiPage() {
  const t = useTranslations('calcVergi.incomeTax');
  const spokenAmount = useSpokenAmount();
  const locale = useIntlLocale();
  const [grossSalary, setGrossSalary] = useState<number>(45000);
  const [selectedDegree, setSelectedDegree] = useState<number>(2);
  const [taxRate, setTaxRate] = useState<number>(20);
  const [customDiscount, setCustomDiscount] = useState<string>('');

  const formatCurrency = (val: number) => {
    return Math.round(val).toLocaleString(locale) + ' ₺';
  };

  const degreeObj = useMemo(() => {
    return DEGREES.find(d => d.degree === selectedDegree) || DEGREES[1];
  }, [selectedDegree]);

  const discountAmount = useMemo(() => {
    const custom = parseFloat(customDiscount);
    if (!isNaN(custom) && custom > 0) return custom;
    return degreeObj.officialDiscount2026;
  }, [customDiscount, degreeObj]);

  // =========================================================================
  // MATEMATİKSEL BORDRO VE VERGİ MATRAHI HESAP MOTORU (193 SAYILI GVK 31)
  // =========================================================================
  const calculation = useMemo(() => {
    const gross = Math.max(0, grossSalary);

    // 1. SGK İşçi Primi (%14) ve İşsizlik Sigortası (%1) = Toplam %15
    const sgkIsci = gross * 0.14;
    const issizlikIsci = gross * 0.01;
    const toplamSgkKesintisi = sgkIsci + issizlikIsci;

    // 2. Standart Gelir Vergisi Matrahı
    const standartMatrah = Math.max(0, gross - toplamSgkKesintisi);

    // 3. İndirimli Gelir Vergisi Matrahı (Engellilik İndirimi Matrahtan Düşülür)
    const indirimliMatrah = Math.max(0, standartMatrah - discountAmount);

    // 4. Standart Gelir Vergisi Tutarı
    const standartGelirVergisi = standartMatrah * (taxRate / 100);

    // 5. İndirimli Gelir Vergisi Tutarı
    const indirimliGelirVergisi = indirimliMatrah * (taxRate / 100);

    // 6. Personele Yansıyan Net Aylık Kazanç (Cepte Kalan Nakit)
    const aylikNetKazanc = Math.min(standartGelirVergisi, discountAmount * (taxRate / 100));

    // 7. Yıllık Toplam Net Avantaj
    const yillikToplamKazanc = aylikNetKazanc * 12;

    // Damga Vergisi (Binde 7,59)
    const damgaVergisi = gross * 0.00759;

    return {
      gross,
      sgkKesintisi: toplamSgkKesintisi,
      standartMatrah,
      indirimliMatrah,
      standartGelirVergisi,
      indirimliGelirVergisi,
      aylikNetKazanc,
      yillikToplamKazanc,
      damgaVergisi,
      uygulananIndirim: discountAmount,
    };
  }, [grossSalary, discountAmount, taxRate]);

  return (
    <div className="space-y-6">
      
      {/* Üst Başlık & Mevzuat Dayanağı */}
      <div className="bg-surface-raised rounded-xl border border-line p-6 shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-5 mb-6">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-lg bg-surface-hover text-indigo-400 light:text-indigo-700 flex items-center justify-center shadow-inner border border-line">
              <Receipt className="w-7 h-7" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-fg-0 tracking-tight">
                {t('header.title')}
              </h1>
              <div className="flex items-center gap-2 mt-0.5">
                <Info size={12} className="text-fg-5" />
                <span className="text-xs text-fg-4 font-medium">
                  {t('header.legal')}
                </span>
              </div>
            </div>
          </div>

          <div className="text-[10px] font-mono font-bold px-3 py-1.5 rounded-md bg-surface text-indigo-300 light:text-indigo-700 border border-indigo-800/50 shadow-sm uppercase tracking-wider">
            {t(`degrees.d${degreeObj.degree}.short`)}
          </div>
        </div>

        {/* Girdi Parametreleri */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          <div className="space-y-2">
            <label htmlFor="vergi-indirimi-gross-salary" className="block text-[11px] font-black text-fg-4 uppercase tracking-widest">
              {t('form.grossLabel')}
            </label>
            <div className="relative">
              <input
                id="vergi-indirimi-gross-salary"
                type="number"
                min="20000"
                max="1000000"
                step="500"
                value={grossSalary || ''}
                onChange={(e) => setGrossSalary(Math.max(0, parseInt(e.target.value, 10) || 0))}
                className="w-full px-3 py-2 bg-surface border border-line rounded-md text-fg text-sm font-bold outline-hidden focus:ring-1 focus:ring-indigo-500 transition-all"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-fg-5 font-bold               text-[10px]">{t('form.currencyUnit')}</span>
            </div>
                          <span className="text-[10px] text-fg-5 italic block">{t('form.grossHint')}</span>
          </div>

          <div className="space-y-2">
            <label htmlFor="vergi-indirimi-degree" className="block text-[11px] font-black text-fg-4 uppercase tracking-widest">
              {t('form.degreeLabel')}
            </label>
            <div className="relative">
              <select
                id="vergi-indirimi-degree"
                value={selectedDegree}
                onChange={(e) => setSelectedDegree(parseInt(e.target.value, 10))}
                className="w-full pl-3 pr-10 py-2 bg-surface border border-line rounded-md text-fg text-xs font-bold appearance-none outline-hidden focus:ring-1 focus:ring-indigo-500 transition-all"
              >
                {DEGREES.map((deg) => (
                  <option key={deg.degree} value={deg.degree}>
                    {t(`degrees.d${deg.degree}.name`)}
                  </option>
                ))}
              </select>
              <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-fg-5">
                <ChevronRight size={14} className="rotate-90" />
              </div>
            </div>
            <span className="text-[10px] text-fg-5 italic block">{t('form.degreeHint')}</span>
          </div>

          <div className="space-y-2">
            <label htmlFor="vergi-indirimi-bracket" className="block text-[11px] font-black text-fg-4 uppercase tracking-widest">
              {t('form.bracketLabel')}
            </label>
            <div className="relative">
              <select
                id="vergi-indirimi-bracket"
                value={taxRate}
                onChange={(e) => setTaxRate(parseInt(e.target.value, 10))}
                className="w-full pl-3 pr-10 py-2 bg-surface border border-line rounded-md text-fg text-xs font-bold appearance-none outline-hidden focus:ring-1 focus:ring-indigo-500 transition-all"
              >
                {TAX_BRACKETS.map((tb) => (
                  <option key={tb.rate} value={tb.rate}>
                    {t(`brackets.${tb.key}`, { rate: tb.rate })}
                  </option>
                ))}
              </select>
              <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-fg-5">
                <ChevronRight size={14} className="rotate-90" />
              </div>
            </div>
            <span className="text-[10px] text-fg-5 italic block">{t('form.bracketHint')}</span>
          </div>

        </div>

        {/* İsteğe Bağlı Özel İndirim Tutarı */}
        <div className="mt-6 pt-4 border-t border-line flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 text-xs text-fg-3">
            <Calculator className="w-4 h-4 text-indigo-400 light:text-indigo-700" />
            <span>
              {t.rich('form.discountLine', {
                amount: formatCurrency(degreeObj.officialDiscount2026),
                strong: (chunks) => <strong className="text-fg">{chunks}</strong>,
              })}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <label htmlFor="vergi-indirimi-custom-discount" className="text-[11px] font-bold text-fg-5 uppercase tracking-wider">{t('form.customLabel')}</label>
            <input
              id="vergi-indirimi-custom-discount"
              type="number"
              value={customDiscount}
              onChange={(e) => setCustomDiscount(e.target.value)}
              placeholder={degreeObj.officialDiscount2026.toString()}
              className="w-28 px-3 py-1 bg-surface border border-line rounded text-fg text-xs font-bold outline-hidden focus:ring-1 focus:ring-indigo-500 transition-all"
            />
          </div>
        </div>
      </div>

      {/* NET KAZANÇ VE AVANTAJ KARTLARI */}
      <ResultAnnouncement
        message={`${t('cards.monthlyTitle')} ${spokenAmount(calculation.aylikNetKazanc)}. ${t('cards.yearlyTitle')} ${spokenAmount(calculation.yillikToplamKazanc)}.`}
      />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        
        <div className="p-6 rounded-xl border border-emerald-900/50 light:border-emerald-200/50 bg-emerald-950/10 light:bg-emerald-50/10 shadow-xl animate-in zoom-in-95 duration-300">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-emerald-900/30 light:bg-emerald-100/30 text-emerald-400 light:text-emerald-700 flex items-center justify-center">
                <TrendingUp size={18} />
              </div>
              <span className="text-xs uppercase font-black text-fg-4 tracking-widest">
                {t('cards.monthlyTitle')}
              </span>
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-600 text-white shadow-sm uppercase">
              {t('cards.monthlyBadge')}
            </span>
          </div>

          <div className="text-4xl font-black text-emerald-400 light:text-emerald-700 mb-3 tracking-tighter">
            +{formatCurrency(calculation.aylikNetKazanc)}
          </div>

          <p className="text-xs text-fg-4 leading-relaxed font-medium">
            {t('cards.monthlyNote')}
          </p>
        </div>

        <div className="p-6 rounded-xl border border-indigo-900/50 light:border-indigo-200/50 bg-indigo-950/10 light:bg-indigo-50/10 shadow-xl animate-in zoom-in-95 duration-300 delay-100">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-indigo-900/30 light:bg-indigo-100/30 text-indigo-400 light:text-indigo-700 flex items-center justify-center">
                <Receipt size={18} />
              </div>
              <span className="text-xs uppercase font-black text-fg-4 tracking-widest">
                {t('cards.yearlyTitle')}
              </span>
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-surface-hover text-indigo-300 light:text-indigo-700 border border-line uppercase">
              {t('cards.yearlyBadge')}
            </span>
          </div>

          <div className="text-4xl font-black text-indigo-400 light:text-indigo-700 mb-3 tracking-tighter">
            +{formatCurrency(calculation.yillikToplamKazanc)}
          </div>

          <p className="text-xs text-fg-4 leading-relaxed font-medium">
            {t('cards.yearlyNote')}
          </p>
        </div>

      </div>

      {/* KARŞILAŞTIRMALI BOR DRO VE VERGİ MATRAHI TABLOSU */}
      <div className="bg-surface-raised rounded-xl border border-line overflow-hidden shadow-xl">
        <div className="bg-surface-hover text-fg px-5 py-3.5 flex items-center justify-between border-b border-line">
          <div className="flex items-center gap-2.5 font-bold text-xs sm:text-sm uppercase tracking-wider">
            <Scale className="w-4 h-4 text-indigo-400 light:text-indigo-700" />
            <span>{t('table.title')}</span>
          </div>
          <span className="text-[11px] font-mono font-bold text-indigo-300 light:text-indigo-700 bg-indigo-950/50 light:bg-indigo-50/50 border border-indigo-800/60 px-2 py-0.5 rounded">
            {t('table.bracketBadge', { rate: taxRate })}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-surface text-fg-4 font-bold uppercase text-[10px] tracking-widest border-b border-line">
                <th className="p-4">{t('table.colItem')}</th>
                <th className="p-4">{t('table.colBasis')}</th>
                <th className="p-4 text-right">{t('table.colStandard')}</th>
                <th className="p-4 text-right text-emerald-400 light:text-emerald-700 bg-emerald-950/20 light:bg-emerald-50/20 font-black">
                  {t('table.colDisabled')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line text-fg-3">
              <tr className="hover:bg-white/5 transition-colors">
                <td className="p-4 font-bold text-fg-0">{t('table.grossLabel')}</td>
                <td className="p-4 text-fg-5 italic">{t('table.grossBasis')}</td>
                <td className="p-4 text-right font-medium">{formatCurrency(calculation.gross)}</td>
                <td className="p-4 text-right font-black text-emerald-400 light:text-emerald-700 bg-emerald-950/20 light:bg-emerald-50/20">{formatCurrency(calculation.gross)}</td>
              </tr>
              <tr className="hover:bg-white/5 transition-colors">
                <td className="p-4 font-bold text-fg-0">{t('table.sgkLabel')}</td>
                <td className="p-4 text-fg-5 italic">{t('table.sgkBasis')}</td>
                <td className="p-4 text-right text-rose-400 light:text-rose-700">-{formatCurrency(calculation.sgkKesintisi)}</td>
                <td className="p-4 text-right text-rose-400 light:text-rose-700 bg-emerald-950/20 light:bg-emerald-50/20">-{formatCurrency(calculation.sgkKesintisi)}</td>
              </tr>
              <tr className="bg-surface-hover/50 transition-colors border-y border-indigo-500/20">
                <td className="p-4 font-bold text-indigo-400                 light:text-indigo-700">{t('table.discountLabel')}</td>
                                <td className="p-4 text-indigo-500 italic font-mono text-[10px]">{t('table.discountBasis')}</td>
                <td className="p-4 text-right text-fg-6">0 ₺</td>
                <td className="p-4 text-right font-black text-indigo-300 light:text-indigo-700">
                  -{formatCurrency(calculation.uygulananIndirim)}
                </td>
              </tr>
              <tr className="hover:bg-white/5 transition-colors">
                <td className="p-4 font-bold text-fg-0">{t('table.baseLabel')}</td>
                <td className="p-4 text-fg-5 italic">{t('table.baseBasis')}</td>
                <td className="p-4 text-right font-medium">{formatCurrency(calculation.standartMatrah)}</td>
                <td className="p-4 text-right font-black text-emerald-400 light:text-emerald-700 bg-emerald-950/20 light:bg-emerald-50/20">
                  {formatCurrency(calculation.indirimliMatrah)}
                </td>
              </tr>
              <tr className="hover:bg-white/5 transition-colors">
                <td className="p-4 font-bold text-fg-0">{t('table.taxLabel', { rate: taxRate })}</td>
                <td className="p-4 text-fg-5 italic">{t('table.taxBasis')}</td>
                <td className="p-4 text-right text-rose-400 light:text-rose-700 font-medium">-{formatCurrency(calculation.standartGelirVergisi)}</td>
                <td className="p-4 text-right font-black text-emerald-400 light:text-emerald-700 bg-emerald-950/20 light:bg-emerald-50/20">
                  -{formatCurrency(calculation.indirimliGelirVergisi)}
                </td>
              </tr>
              <tr className="bg-surface-hover font-black text-fg-0 border-t border-indigo-500/30">
                <td className="p-4 text-sm                 uppercase">{t('table.diffLabel')}</td>
                <td className="p-4 text-indigo-300 light:text-indigo-700 font-mono text-[10px] uppercase">
                                  {t('table.diffBasis')}
                </td>
                                <td className="p-4 text-right text-fg-5 italic">{t('table.baseline')}</td>
                <td className="p-4 text-right text-sm text-emerald-400 light:text-emerald-700 bg-emerald-500/10 shadow-inner">
                                  {t('table.perMonth', { amount: formatCurrency(calculation.aylikNetKazanc) })}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* BAŞVURU REHBERİ */}
      <div className="bg-surface-raised rounded-xl border border-line p-6 shadow-md">
        <h3 className="text-xs font-black text-fg-0 uppercase tracking-widest mb-5 flex items-center gap-2.5">
          <div className="p-1.5 rounded bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 light:text-indigo-700">
            <ShieldCheck size={16} />
          </div>
          <span>{t('guide.title')}</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="p-4 bg-surface rounded-lg border border-line space-y-2 group hover:border-indigo-500/30 transition-colors">
            <span className="text-[10px] font-black text-indigo-400 light:text-indigo-700 uppercase tracking-widest             block">{t('guide.step1Title')}</span>
            <p className="text-xs text-fg-3 leading-relaxed font-medium">
                          {t('guide.step1Body')}
            </p>
          </div>
          <div className="p-4 bg-surface rounded-lg border border-line space-y-2 group hover:border-indigo-500/30 transition-colors">
            <span className="text-[10px] font-black text-indigo-400 light:text-indigo-700 uppercase tracking-widest             block">{t('guide.step2Title')}</span>
            <p className="text-xs text-fg-3 leading-relaxed font-medium">
                          {t('guide.step2Body')}
            </p>
          </div>
          <div className="p-4 bg-surface rounded-lg border border-line space-y-2 group hover:border-indigo-500/30 transition-colors">
            <span className="text-[10px] font-black text-indigo-400 light:text-indigo-700 uppercase tracking-widest             block">{t('guide.step3Title')}</span>
            <p className="text-xs text-fg-3 leading-relaxed font-medium">
                          {t.rich('guide.step3Body', { strong: (chunks) => <strong>{chunks}</strong> })}
            </p>
          </div>
        </div>
      </div>

    </div>
  );
}
