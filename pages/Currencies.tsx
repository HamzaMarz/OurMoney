import React, { useEffect, useState } from 'react';
import { CURRENCY_DEFINITIONS } from '../constants';
import { CurrencyCode } from '../types';
import { store } from '../store';
import { ChevronDown, ChevronUp } from 'lucide-react';

export const Currencies = () => {
  const [ledger, setLedger] = useState<any>({});

  useEffect(() => {
    setLedger(store.calculateTotals());
  }, []);

  const CurrencyCard = ({ currencyCode }: { currencyCode: CurrencyCode }) => {
    const def = CURRENCY_DEFINITIONS[currencyCode];
    const currLedger = ledger[currencyCode] || {};
    const [expanded, setExpanded] = useState(false);

    // Calculate Currency Total
    let total = 0;
    Object.keys(currLedger).forEach(cat => {
         Object.keys(currLedger[cat]).forEach(typ => {
             Object.keys(currLedger[cat][typ]).forEach(cls => {
                total += currLedger[cat][typ][cls];
             });
         });
    });

    return (
      <div className="bg-white dark:bg-dark-800 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700 overflow-hidden mb-6">
        <div 
            className="p-6 flex items-center justify-between cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors"
            onClick={() => setExpanded(!expanded)}
        >
          <div className="flex items-center gap-4">
             <div className="w-12 h-12 rounded-full bg-primary-50 dark:bg-primary-900/30 flex items-center justify-center text-primary-600 font-bold text-xl">
               {def.symbol}
             </div>
             <div>
               <h3 className="text-xl font-bold">{def.nameAr}</h3>
               <p className="text-sm text-slate-500">{total.toLocaleString()} {def.symbol}</p>
             </div>
          </div>
          <button>{expanded ? <ChevronUp /> : <ChevronDown />}</button>
        </div>

        {expanded && (
          <div className="p-6 pt-0 border-t dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/20">
            <div className="space-y-6 mt-6">
              {def.categories.map(cat => {
                 const catLedger = currLedger[cat.id] || {};
                 let catTotal = 0;
                 // Calc category total deep
                 if(catLedger) {
                    Object.values(catLedger).forEach((types: any) => {
                        Object.values(types).forEach((val: any) => catTotal += val);
                    });
                 }
                 
                 // If total is 0 and user wants to see everything? Let's just hide empty for cleanliness or show 0
                 return (
                    <div key={cat.id} className="bg-white dark:bg-dark-900 rounded-lg p-4 border border-slate-200 dark:border-slate-700">
                        <div className="flex justify-between mb-4 pb-2 border-b dark:border-slate-700">
                           <span className="font-bold text-slate-700 dark:text-slate-200">{cat.nameAr}</span>
                           <span className="font-mono">{catTotal.toLocaleString()}</span>
                        </div>
                        
                        {/* Types Breakdown */}
                        {cat.isSpecial ? (
                             <div className="text-sm text-slate-500">فئة خاصة (بدون أنواع)</div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {cat.types?.map(typ => {
                                    const typLedger = catLedger[typ.id] || {};
                                    return (
                                        <div key={typ.id} className="text-sm">
                                            <div className="font-semibold text-slate-600 dark:text-slate-400 mb-1">{typ.nameAr}</div>
                                            <div className="pl-4 space-y-1">
                                                {typ.classifications?.map(cls => {
                                                    const val = typLedger[cls.id] || 0;
                                                    return (
                                                        <div key={cls.id} className="flex justify-between text-slate-500">
                                                            <span>{cls.nameAr}</span>
                                                            <span>{val.toLocaleString()}</span>
                                                        </div>
                                                    )
                                                })}
                                            </div>
                                        </div>
                                    )
                                })}
                            </div>
                        )}
                    </div>
                 )
              })}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6 text-slate-800 dark:text-white">تفاصيل العملات</h1>
      <CurrencyCard currencyCode={CurrencyCode.ILS} />
      <CurrencyCard currencyCode={CurrencyCode.USD} />
      <CurrencyCard currencyCode={CurrencyCode.JOD} />
    </div>
  );
};