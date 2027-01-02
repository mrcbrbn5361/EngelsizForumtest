'use client';

import React, { useState, useMemo, useRef, useLayoutEffect } from 'react';
import { 
  Percent, 
  Plus, 
  Trash2
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { CalculatorDetail } from '@/components/hesaplama/calculator-detail';
import {CalculatorInput} from '@/components/hesaplama/calculator-input';
import {appendBalthazardRateRow,balthazardRateFieldId,defaultBalthazardRateRows,removeBalthazardRateRow,updateBalthazardRateRow} from '@/lib/balthazard-rate-rows';

interface CalculationStep {
  step: number;
  addedRate: number;
  kind: 'base' | 'add' | 'age';
  previous: string;
  subtotal: number;
}

export default function BalthazardPage() {
  const tHeader = useTranslations('calcBalthazard.header');
  const tForm = useTranslations('calcBalthazard.form');
  const tResult = useTranslations('calcBalthazard.result');
  const tSteps = useTranslations('calcBalthazard.steps');
  const tNotes = useTranslations('calcBalthazard.notes');
  // Stable row IDs preserve CalculatorInput's uncommitted invalid drafts
  // when another specialty is added or removed.
  const [rateRows,setRateRows]=useState(defaultBalthazardRateRows);
  const rates=useMemo(()=>rateRows.map(row=>row.rate),[rateRows]);
  const [isOver65, setIsOver65] = useState<boolean>(false);
  const nextRateId=useRef(2),pendingRateFocus=useRef<number|null>(null);

  useLayoutEffect(()=>{
    const id=pendingRateFocus.current;
    pendingRateFocus.current=null;
    if(id!==null)document.getElementById(balthazardRateFieldId(id))?.focus();
  },[rateRows]);

  const addRate = (defaultVal = 10) => {
    const id=nextRateId.current;
    const next=appendBalthazardRateRow(rateRows,id,defaultVal);
    if(next!==rateRows){
      nextRateId.current++;
      pendingRateFocus.current=id;
      setRateRows(next);
    }
  };

  const updateRate = (id: number, val: number) => {
    const clamped = Math.min(99, Math.max(0, isNaN(val) ? 0 : val));
    setRateRows(previous=>updateBalthazardRateRow(previous,id,clamped));
  };

  const removeRate = (id: number) => {
    const removed=removeBalthazardRateRow(rateRows,id);
    if(removed.rows!==rateRows){
      pendingRateFocus.current=removed.focusId;
      setRateRows(removed.rows);
    }
  };

  const resetForm = () => {
    pendingRateFocus.current=null;
    setRateRows(defaultBalthazardRateRows());
    setIsOver65(false);
  };

  const calculation = useMemo(() => {
    const validRates = rates.filter(r => r > 0).sort((a, b) => b - a);

    if (validRates.length === 0) {
      return {
        rawScore: 0,
        finalScore: 0,
        steps: [] as CalculationStep[],
        isTamBagimli: false,
        degree: 0,
      };
    }

    const steps: CalculationStep[] = [];
    let currentScore = validRates[0];

    steps.push({
      step: 1,
      addedRate: validRates[0],
      kind: 'base',
      previous: '',
      subtotal: currentScore,
    });

    for (let i = 1; i < validRates.length; i++) {
      const nextRate = validRates[i];
      const addedValue = (nextRate * (100 - currentScore)) / 100;
      currentScore = currentScore + addedValue;

      steps.push({
        step: i + 1,
        addedRate: nextRate,
        kind: 'add',
        previous: (currentScore - addedValue).toFixed(2),
        subtotal: currentScore,
      });
    }

    if (isOver65) {
      const ageBonus = (10 * (100 - currentScore)) / 100;
      currentScore = currentScore + ageBonus;
      steps.push({
        step: steps.length + 1,
        addedRate: 10,
        kind: 'age',
        previous: '',
        subtotal: currentScore,
      });
    }

    const finalScore = Math.min(100, Math.round(currentScore));
    let degree = 0;
    if (finalScore >= 80) degree = 1;
    else if (finalScore >= 60) degree = 2;
    else if (finalScore >= 40) degree = 3;

    return {
      rawScore: currentScore,
      finalScore,
      steps,
      isTamBagimli: finalScore >= 80,
      degree,
    };
  }, [rates, isOver65]);

  return (
    <CalculatorDetail isExample={rates.length===2 && rates[0]===40 && rates[1]===20 && !isOver65} title={tHeader('title')} subtitle={tHeader('subtitle')} icon={Percent}
      onReset={resetForm} summary={tResult('finalLabel') + ': ' + calculation.finalScore + '%'}
      controls={<>
{/* Form & Input Section */}
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold uppercase tracking-wider text-fg text-xs">
                {tForm('ratesLabel')}
              </span>

            </div>

            <div className="space-y-2.5">
              {rateRows.map((row, idx) => (
                <div key={row.id} className="flex items-center gap-3">
                  <label htmlFor={balthazardRateFieldId(row.id)} className="text-xs font-bold text-fg-4 w-20 shrink-0">
                    {tForm('branch', { number: idx + 1 })}
                  </label>
                  <div className="relative flex-1 max-w-xs min-w-0">
                    <CalculatorInput
                      id={balthazardRateFieldId(row.id)}
                      type="number" aria-label={tForm('branch', {number: idx + 1})}
                      min={0}
                      max={99}
                      value={row.rate}
                      onChange={(e) => updateRate(row.id, Number(e.target.value) || 0)}
                      placeholder="0"
                      className="w-full h-10 pl-3.5 pr-8 bg-surface-hover border border-line rounded-md text-base font-mono font-bold text-fg focus:outline-none focus:border-indigo-400 light:focus:border-indigo-700"
                    />
                    <span className="absolute right-3.5 top-2.5 text-xs font-mono font-bold text-fg-4">%</span>
                  </div>
                  {rates.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeRate(row.id)}
                      className="ef-calc-remove-rate p-2 text-fg-4 hover:text-rose-400 light:hover:text-rose-700 transition-colors cursor-pointer"
                      title={tForm('deleteTitle')}
                      aria-label={tForm('deleteAria') + ' ' + tForm('branch', {number: idx + 1})}
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
              ))}
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => addRate(10)}
                disabled={rates.length >= 12}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-surface-hover border border-line hover:bg-line text-xs font-bold text-fg transition-colors disabled:opacity-40 cursor-pointer"
              >
                <Plus size={15} />
                <span>{tForm('addRate')}</span>
              </button>

              <label className="flex items-center gap-2 text-xs font-semibold text-fg-3 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={isOver65}
                  onChange={(e) => setIsOver65(e.target.checked)}
                  className="rounded border-line bg-surface-raised text-indigo-500 focus:ring-0 w-4 h-4 cursor-pointer"
                />
                <span>{tForm('over65')}</span>
              </label>
            </div>
          </div>
      </>}
      results={<>
{/* Result Output - Large, High-Contrast */}
          <div className="p-6 bg-surface-raised border-2 border-line rounded-xl space-y-4 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-line">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-fg-4">
                  {tResult('finalLabel')}
                </div>
                <div className="text-5xl sm:text-6xl font-mono font-black text-fg tracking-tight mt-1">
                  %{calculation.finalScore}
                </div>
                <div className="text-xs text-fg-5 font-mono mt-1 font-semibold">
                  {tResult('raw', { value: calculation.rawScore.toFixed(3) })}
                </div>
              </div>

              <div className="text-left sm:text-right space-y-1">
                <div className="text-sm font-bold text-indigo-300 light:text-indigo-700">
                  {calculation.degree > 0 ? tResult('degree', { degree: calculation.degree }) : tResult('noDegree')}
                </div>
                <div className="text-xs text-fg-3 font-medium">
                  {calculation.finalScore >= 90 && tResult('otvUnconditional')}
                  {calculation.finalScore >= 40 && calculation.finalScore < 90 && tResult('cardAndTax')}
                  {calculation.finalScore < 40 && tResult('minimumRequired')}
                </div>
              </div>
            </div>

            {/* Step-by-step breakdown */}
            <div className="space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-fg">
                {tSteps('title')}
              </div>
              <div className="space-y-1.5 font-mono text-xs text-fg-3 divide-y divide-line/60">
                {calculation.steps.map((st) => (
                  <div key={st.step} className="pt-2 flex items-center justify-between">
                    <span>
                      {tSteps('step', {
                        number: st.step,
                        formula:
                          st.kind === 'base'
                            ? tSteps('base', { rate: st.addedRate })
                            : st.kind === 'add'
                              ? tSteps('add', { previous: st.previous, rate: st.addedRate })
                              : tSteps('age'),
                      })}
                    </span>
                    <span className="text-fg font-bold">%{st.subtotal.toFixed(2)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
      </>}
      details={<>
{/* Legal Notes */}
          <div className="text-xs text-fg-3 space-y-2 leading-relaxed bg-surface-raised p-4 rounded-md border border-line">
            <div className="font-bold text-fg">{tNotes('title')}</div>
            <p>
              {tNotes('body')}
            </p>
          </div>
      </>}
    />
  );
}
