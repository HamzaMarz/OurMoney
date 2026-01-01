import React, { useEffect, useState } from 'react';
import { store } from '../store';
import { CurrencyCode } from '../types';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { TrendingUp, TrendingDown, DollarSign, Wallet } from 'lucide-react';

// Custom Text Icons for specific currencies
const IconILS = ({ className, size }: { className?: string; size?: number }) => (
  <span 
    className={`${className} flex items-center justify-center font-bold select-none`} 
    style={{ fontSize: size ? size - 2 : 20, width: size, height: size, lineHeight: '1em' }}
  >
    ₪
  </span>
);

const IconJOD = ({ className, size }: { className?: string; size?: number }) => (
  <span 
    className={`${className} flex items-center justify-center font-bold select-none`} 
    style={{ fontSize: size ? size * 0.6 : 12, width: size, height: size, lineHeight: '1em' }}
  >
    JOD
  </span>
);

export const Dashboard = () => {
  const [ledger, setLedger] = useState<any>({});
  const [totals, setTotals] = useState<Record<CurrencyCode, number>>({ ILS: 0, USD: 0, JOD: 0 });
  const [totalBase, setTotalBase] = useState(0);
  const [transactions, setTransactions] = useState(store.getTransactions());
  
  useEffect(() => {
    const l = store.calculateTotals();
    setLedger(l);
    
    // Calculate High Level Totals
    const t = { ILS: 0, USD: 0, JOD: 0 };
    Object.keys(l).forEach(curr => {
        let currTotal = 0;
        // Iterate Categories
        Object.keys(l[curr]).forEach(cat => {
            // Iterate Types
            Object.keys(l[curr][cat]).forEach(typ => {
                // Iterate Classes
                 Object.keys(l[curr][cat][typ]).forEach(cls => {
                    currTotal += l[curr][cat][typ][cls];
                 });
            });
        });
        t[curr as CurrencyCode] = currTotal;
    });
    setTotals(t);

    // Calculate Base
    let base = 0;
    base += store.getTotalInBase(t.ILS, CurrencyCode.ILS);
    base += store.getTotalInBase(t.USD, CurrencyCode.USD);
    base += store.getTotalInBase(t.JOD, CurrencyCode.JOD);
    setTotalBase(base);

  }, []);

  const chartData = [
    { name: 'شيكل', amount: totals.ILS, base: store.getTotalInBase(totals.ILS, CurrencyCode.ILS) },
    { name: 'دولار', amount: totals.USD, base: store.getTotalInBase(totals.USD, CurrencyCode.USD) },
    { name: 'دينار', amount: totals.JOD, base: store.getTotalInBase(totals.JOD, CurrencyCode.JOD) },
  ];

  const StatCard = ({ title, value, subValue, icon: Icon, color }: any) => (
    <div className="bg-white dark:bg-dark-800 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-slate-500 dark:text-slate-400 font-medium">{title}</h3>
        <div className={`p-3 rounded-full ${color} bg-opacity-10 text-opacity-100`}>
          <Icon className={color.replace('bg-', 'text-')} size={24} />
        </div>
      </div>
      <div className="text-3xl font-bold text-slate-800 dark:text-white mb-1">
        {value.toLocaleString()} <span className="text-base font-normal text-slate-400">₪</span>
      </div>
      {subValue && <div className="text-sm text-slate-400">{subValue}</div>}
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
            title="الإجمالي الكلي" 
            value={totalBase} 
            subValue="مجموع كل العملات مقيماً بالشيكل"
            icon={Wallet} 
            color="bg-primary-500" 
        />
        <StatCard 
            title="إجمالي الشيكل" 
            value={totals.ILS} 
            subValue="الرصيد الفعلي"
            icon={IconILS} 
            color="bg-blue-500" 
        />
        <StatCard 
            title="إجمالي الدولار" 
            value={totals.USD} 
            subValue={`يعادل ${store.getTotalInBase(totals.USD, CurrencyCode.USD).toLocaleString()} ₪`}
            icon={DollarSign} 
            color="bg-green-500" 
        />
        <StatCard 
            title="إجمالي الدينار" 
            value={totals.JOD} 
            subValue={`يعادل ${store.getTotalInBase(totals.JOD, CurrencyCode.JOD).toLocaleString()} ₪`}
            icon={IconJOD} 
            color="bg-red-500" 
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chart */}
        <div className="lg:col-span-2 bg-white dark:bg-dark-800 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700">
           <h3 className="text-lg font-bold mb-6 text-slate-800 dark:text-white">توزيع الأصول (بالقيمة الأساسية)</h3>
           <div className="h-80">
             <ResponsiveContainer width="100%" height="100%">
               <BarChart data={chartData}>
                 <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                 <XAxis dataKey="name" axisLine={false} tickLine={false} />
                 <YAxis axisLine={false} tickLine={false} />
                 <Tooltip 
                    cursor={{fill: 'transparent'}}
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                 />
                 <Bar dataKey="base" radius={[8, 8, 0, 0]}>
                    {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={index === 0 ? '#3b82f6' : index === 1 ? '#22c55e' : '#ef4444'} />
                    ))}
                 </Bar>
               </BarChart>
             </ResponsiveContainer>
           </div>
        </div>

        {/* Recent Transactions Summary */}
        <div className="bg-white dark:bg-dark-800 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700">
            <h3 className="text-lg font-bold mb-6 text-slate-800 dark:text-white">ملخص الحركات</h3>
            <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-green-50 dark:bg-green-900/20 rounded-xl">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-green-100 dark:bg-green-800 rounded-lg text-green-600 dark:text-green-300">
                            <TrendingUp size={20} />
                        </div>
                        <div>
                            <p className="font-bold text-slate-700 dark:text-slate-200">الوارد</p>
                            <p className="text-xs text-slate-500">مجموع الحركات</p>
                        </div>
                    </div>
                    <span className="font-bold text-green-600">{transactions.filter(t => t.type === 'INCOME').length}</span>
                </div>

                <div className="flex items-center justify-between p-4 bg-red-50 dark:bg-red-900/20 rounded-xl">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-red-100 dark:bg-red-800 rounded-lg text-red-600 dark:text-red-300">
                            <TrendingDown size={20} />
                        </div>
                        <div>
                            <p className="font-bold text-slate-700 dark:text-slate-200">الصادر</p>
                            <p className="text-xs text-slate-500">مجموع الحركات</p>
                        </div>
                    </div>
                    <span className="font-bold text-red-600">{transactions.filter(t => t.type === 'EXPENSE').length}</span>
                </div>
            </div>
        </div>
      </div>
    </div>
  );
};