import React, { useState, useContext } from 'react';
import { store } from '../store';
import { AppContext } from '../App';
import { ExchangeRates, CurrencyCode } from '../types';
import { Save } from 'lucide-react';

export const ExchangeRatesPage = () => {
    const { showToast } = useContext(AppContext);

    // Use strings for local state to handle decimal input correctly (e.g. "3.") without immediate parsing
    const [rates, setRates] = useState<Record<string, string>>(() => {
        const current = store.getRates();
        return {
            [CurrencyCode.USD]: String(current[CurrencyCode.USD]),
            [CurrencyCode.JOD]: String(current[CurrencyCode.JOD]),
            [CurrencyCode.ILS]: String(current[CurrencyCode.ILS])
        };
    });

    const handleSave = () => {
        const numericRates: ExchangeRates = {
            [CurrencyCode.ILS]: 1,
            [CurrencyCode.USD]: parseFloat(rates[CurrencyCode.USD]) || 0,
            [CurrencyCode.JOD]: parseFloat(rates[CurrencyCode.JOD]) || 0
        };
        store.saveRates(numericRates);
        showToast('تم حفظ أسعار الصرف بنجاح', 'success');
    };



    const updateRate = (code: CurrencyCode, value: string) => {
        setRates(prev => ({ ...prev, [code]: value }));
    };

    return (
        <div className="max-w-2xl mx-auto">
            <h1 className="text-2xl font-bold mb-6 text-slate-800 dark:text-white">أسعار الصرف</h1>

            <div className="bg-white dark:bg-dark-800 p-8 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700">
                <div className="flex justify-between items-center mb-6">
                    <p className="text-slate-500">حدد سعر صرف العملات مقابل العملة الرئيسية (الشيكل)</p>
                </div>

                <div className="space-y-6">
                    <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-700">
                        <div className="flex items-center gap-3">
                            <div className="font-bold text-lg">🇺🇸 دولار أمريكي</div>
                            <span className="text-slate-400 font-mono">USD</span>
                        </div>
                        <div className="flex items-center gap-3">
                            <input
                                type="number"
                                dir="ltr"
                                step="0.01"
                                value={rates[CurrencyCode.USD]}
                                onChange={e => updateRate(CurrencyCode.USD, e.target.value)}
                                className="w-32 h-12 text-center font-bold text-xl rounded-lg border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-dark-800 text-slate-800 dark:text-white focus:border-primary-500 focus:ring-4 focus:ring-primary-500/10 outline-none transition-all font-mono"
                                placeholder="0.00"
                            />
                            <span className="text-slate-500 font-bold text-lg">₪</span>
                        </div>
                    </div>

                    <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-700">
                        <div className="flex items-center gap-3">
                            <div className="font-bold text-lg">🇯🇴 دينار أردني</div>
                            <span className="text-slate-400 font-mono">JOD</span>
                        </div>
                        <div className="flex items-center gap-3">
                            <input
                                type="number"
                                dir="ltr"
                                step="0.01"
                                value={rates[CurrencyCode.JOD]}
                                onChange={e => updateRate(CurrencyCode.JOD, e.target.value)}
                                className="w-32 h-12 text-center font-bold text-xl rounded-lg border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-dark-800 text-slate-800 dark:text-white focus:border-primary-500 focus:ring-4 focus:ring-primary-500/10 outline-none transition-all font-mono"
                                placeholder="0.00"
                            />
                            <span className="text-slate-500 font-bold text-lg">₪</span>
                        </div>
                    </div>
                </div>

                <button
                    onClick={handleSave}
                    className="mt-8 w-full bg-slate-800 hover:bg-slate-900 text-white py-4 rounded-xl font-bold flex justify-center items-center gap-2 transition-transform active:scale-[0.98] shadow-lg shadow-slate-200 dark:shadow-none"
                >
                    <Save size={20} />
                    حفظ التغييرات
                </button>
            </div>
        </div>
    );
};