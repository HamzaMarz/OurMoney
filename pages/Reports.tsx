import React, { useContext, useState, useMemo } from 'react';
import { FileDown, Filter, Calendar, Briefcase, ArrowRightLeft, Printer } from 'lucide-react';
import { AppContext } from '../App';
import { store } from '../store';
import { TransactionType, CurrencyCode } from '../types';
import { CURRENCY_DEFINITIONS } from '../constants';
import ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

export const Reports = () => {
    const { showToast } = useContext(AppContext);
    const [projects] = useState(store.getProjects());
    const settings = store.getSettings();

    // Filter State
    const [filters, setFilters] = useState({
        from: '',
        to: '',
        type: 'ALL',
        projectId: '',
        incomeSource: '',
        expenseSource: '',
        recipient: ''
    });

    // Calculate matching transactions to show preview count
    const filteredTransactions = useMemo(() => {
        let txs = store.getTransactions();

        if (filters.from) {
            txs = txs.filter(t => t.date >= filters.from);
        }
        if (filters.to) {
            txs = txs.filter(t => t.date <= filters.to);
        }
        if (filters.type !== 'ALL') {
            txs = txs.filter(t => t.type === filters.type);
        }
        if (filters.projectId) {
            txs = txs.filter(t => t.projectId === filters.projectId);
        }

        // Source/Recipient Filters
        if (filters.incomeSource && filters.type === TransactionType.INCOME) {
            txs = txs.filter(t => t.type === TransactionType.INCOME && t.sourceId === filters.incomeSource);
        }
        if (filters.expenseSource && filters.type === TransactionType.EXPENSE) {
            txs = txs.filter(t => t.type === TransactionType.EXPENSE && t.sourceId === filters.expenseSource);
        }
        if (filters.recipient && filters.type === TransactionType.EXPENSE) {
            txs = txs.filter(t => t.type === TransactionType.EXPENSE && t.recipientId === filters.recipient);
        }

        return txs;
        return txs;
    }, [filters]);

    const saveReport = async (buffer: ExcelJS.Buffer, filename: string) => {
        const platform = Capacitor.getPlatform();

        if (platform === 'android' || platform === 'ios') {
            try {


                const blob = new Blob([buffer]);
                const reader = new FileReader();
                reader.readAsDataURL(blob);
                reader.onloadend = async () => {
                    try {
                        const base64data = (reader.result as string).split(',')[1];

                        // Save to organized folder: Documents/إدارة مالية/تقارير/
                        const folderPath = 'إدارة مالية/تقارير';
                        const fullPath = `${folderPath}/${filename}`;

                        // Create folders if they don't exist
                        try {
                            await Filesystem.mkdir({
                                path: 'إدارة مالية',
                                directory: Directory.Documents,
                                recursive: false
                            });
                        } catch (e) {
                            // Folder might already exist, ignore error
                        }

                        try {
                            await Filesystem.mkdir({
                                path: folderPath,
                                directory: Directory.Documents,
                                recursive: false
                            });
                        } catch (e) {
                            // Folder might already exist, ignore error
                        }

                        const result = await Filesystem.writeFile({
                            path: fullPath,
                            data: base64data,
                            directory: Directory.Documents
                        });

                        alert(`تم حفظ التقرير بنجاح في:\nالمستندات/${folderPath}/\n${filename}`);

                    } catch (e: any) {
                        alert(`خطأ في الحفظ:\n${e?.message || 'خطأ غير معروف'}`);
                    }
                };
            } catch (e) {
                console.error(e);
                showToast('فشل التصدير', 'error');
            }
        } else {
            saveAs(new Blob([buffer]), filename);
            showToast('تم تصدير التقرير بنجاح', 'success');
        }
    };

    const generateInventoryReport = async () => {
        try {
            const workbook = new ExcelJS.Workbook();
            const worksheet = workbook.addWorksheet('جرد العملات');
            worksheet.views = [{ rightToLeft: true }];

            // Columns
            worksheet.columns = [
                { header: 'العملة', key: 'currency', width: 15 },
                { header: 'الفئة', key: 'category', width: 20 },
                { header: 'النوع', key: 'type', width: 20 },
                { header: 'التصنيف', key: 'classification', width: 20 },
                { header: 'المبلغ', key: 'amount', width: 20, style: { numFmt: '#,##0.00' } },
                { header: 'المعادل (شيكل)', key: 'baseAmount', width: 20, style: { numFmt: '#,##0.00' } },
            ];

            // Styling Header
            const headerRow = worksheet.getRow(1);
            headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 12 };
            headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2563EB' } };
            headerRow.alignment = { horizontal: 'center', vertical: 'middle' };
            headerRow.height = 30;

            const ledger = store.calculateTotals();
            const rates = store.getRates();
            let totalBase = 0;

            // Traverse Ledger
            for (const currency in ledger) {
                for (const categoryId in ledger[currency]) {
                    for (const typeId in ledger[currency][categoryId]) {
                        for (const classId in ledger[currency][categoryId][typeId]) {
                            const amount = ledger[currency][categoryId][typeId][classId];
                            if (amount === 0) continue;

                            const def = CURRENCY_DEFINITIONS[currency as CurrencyCode];
                            const cat = def.categories.find(c => c.id === categoryId);
                            const typ = cat?.types?.find(t => t.id === typeId);
                            const cls = typ?.classifications?.find(c => c.id === classId);
                            const rate = rates[currency as CurrencyCode] || 1;
                            const baseVal = amount * rate;
                            totalBase += baseVal;

                            worksheet.addRow({
                                currency: def.nameAr,
                                category: cat?.nameAr || '-',
                                type: typ?.nameAr || '-',
                                classification: cls?.nameAr || '-',
                                amount: amount,
                                baseAmount: baseVal
                            });
                        }
                    }
                }
            }

            // Add Total Row
            worksheet.addRow({});
            const totalRow = worksheet.addRow({
                currency: 'الإجمالي الكلي (شيكل)',
                baseAmount: totalBase
            });
            totalRow.font = { bold: true, size: 14 };
            totalRow.getCell('currency').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEEEEEE' } };
            totalRow.getCell('baseAmount').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEEEEEE' } };

            // Borders
            worksheet.eachRow((row) => {
                row.eachCell((cell) => {
                    cell.border = {
                        top: { style: 'thin' },
                        left: { style: 'thin' },
                        bottom: { style: 'thin' },
                        right: { style: 'thin' }
                    };
                    cell.alignment = { horizontal: 'center', vertical: 'middle' };
                });
            });

            // Generate Buffer
            const buffer = await workbook.xlsx.writeBuffer();
            await saveReport(buffer, `Currency_Inventory_${new Date().toISOString().split('T')[0]}.xlsx`);
        } catch (error) {
            console.error(error);
            showToast('حدث خطأ أثناء تصدير التقرير', 'error');
        }
    };

    const generateTransactionsReport = async () => {
        try {
            const workbook = new ExcelJS.Workbook();
            const worksheet = workbook.addWorksheet('سجل الحركات');
            worksheet.views = [{ rightToLeft: true }];

            // Columns
            worksheet.columns = [
                { header: 'التاريخ', key: 'date', width: 15 },
                { header: 'نوع الحركة', key: 'type', width: 15 },
                { header: 'المصدر / الوجهة', key: 'source', width: 25 },
                { header: 'المشروع', key: 'project', width: 20 },
                { header: 'العملة', key: 'currency', width: 10 },
                { header: 'الفئة', key: 'category', width: 15 },
                { header: 'النوع', key: 'itemType', width: 15 },
                { header: 'التصنيف', key: 'classification', width: 15 },
                { header: 'المبلغ', key: 'amount', width: 15, style: { numFmt: '#,##0.00' } },
                { header: 'سعر الصرف', key: 'rate', width: 12 },
                { header: 'المعادل (شيكل)', key: 'baseTotal', width: 15, style: { numFmt: '#,##0.00' } },
                { header: 'ملاحظات', key: 'notes', width: 30 },
            ];

            // Styling Header
            const headerRow = worksheet.getRow(1);
            headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 12 };
            headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF10B981' } }; // Green for transactions
            headerRow.alignment = { horizontal: 'center', vertical: 'middle' };
            headerRow.height = 30;

            // Data
            filteredTransactions.forEach(t => {
                const projName = projects.find(p => p.id === t.projectId)?.name || '-';
                const sourceInfo = t.type === TransactionType.INCOME
                    ? `من: ${t.sourceId}`
                    : `إلى: ${t.sourceId} (عبر: ${t.recipientId})`;

                t.details.forEach(d => {
                    const def = CURRENCY_DEFINITIONS[d.currency as CurrencyCode];
                    const cat = def.categories.find(c => c.id === d.categoryId);
                    const typ = cat?.types?.find(ty => ty.id === d.typeId);
                    const cls = typ?.classifications?.find(c => c.id === d.classificationId);

                    let rate = 1;
                    if (t.type === TransactionType.EXPENSE && t.exchangeRatesSnapshot) {
                        rate = t.exchangeRatesSnapshot[d.currency];
                    } else {
                        rate = store.getRates()[d.currency];
                    }

                    worksheet.addRow({
                        date: t.date,
                        type: t.type === TransactionType.INCOME ? 'وارد' : 'صادر',
                        source: sourceInfo,
                        project: projName,
                        currency: def.nameAr,
                        category: cat?.nameAr || '-',
                        itemType: typ?.nameAr || '-',
                        classification: cls?.nameAr || '-',
                        amount: d.amount,
                        rate: rate,
                        baseTotal: d.amount * rate,
                        notes: t.notes || '-'
                    });
                });
            });

            // Borders
            worksheet.eachRow((row) => {
                row.eachCell((cell) => {
                    cell.border = {
                        top: { style: 'thin' },
                        left: { style: 'thin' },
                        bottom: { style: 'thin' },
                        right: { style: 'thin' }
                    };
                    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
                });
            });

            const buffer = await workbook.xlsx.writeBuffer();
            await saveReport(buffer, `Transactions_Report_${new Date().toISOString().split('T')[0]}.xlsx`);
        } catch (error) {
            console.error(error);
            showToast('حدث خطأ أثناء تصدير التقرير', 'error');
        }
    };

    // --- Print Generation Helpers ---
    const printContent = (title: string, content: string) => {
        const printWindow = window.open('', '_blank');
        if (!printWindow) {
            showToast('يرجى السماح بالنوافذ المنبثقة للطباعة', 'error');
            return;
        }

        const styles = `
            <style>
                @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700&display=swap');
                body { font-family: 'Cairo', sans-serif; direction: rtl; padding: 20px; }
                table { width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 12px; }
                th, td { border: 1px solid #ddd; padding: 8px; text-align: center; }
                th { background-color: #f3f4f6; font-weight: bold; }
                .header { text-align: center; margin-bottom: 30px; border-bottom: 2px solid #eee; padding-bottom: 20px; }
                .header h1 { margin: 0; font-size: 24px; color: #1e293b; }
                .header p { margin: 5px 0 0; color: #64748b; }
                .total-row { background-color: #f8fafc; font-weight: bold; font-size: 14px; }
                .badge { padding: 2px 6px; border-radius: 4px; font-size: 10px; font-weight: bold; }
                .income { background-color: #dcfce7; color: #166534; }
                .expense { background-color: #fee2e2; color: #991b1b; }
                @media print {
                    @page { size: A4 landscape; margin: 10mm; }
                    body { -webkit-print-color-adjust: exact; }
                }
            </style>
        `;

        printWindow.document.write(`
            <!DOCTYPE html>
            <html dir="rtl" lang="ar">
            <head>
                <title>${title}</title>
                ${styles}
            </head>
            <body>
                <div class="header">
                    <h1>${settings.appName || 'مؤسسة الخزنة'}</h1>
                    <p>تقرير: ${title}</p>
                    <p>تاريخ الطباعة: ${new Date().toLocaleDateString('ar-EG')}</p>
                </div>
                ${content}
                
                <div style="margin-top: 40px; text-align: center; font-size: 10px; color: #94a3b8;">
                    تم استخراج هذا التقرير آلياً من نظام الخزنة برو | تصميم وبرمجة: م. أبو عمر
                </div>
                <script>
                    window.onload = () => { window.print(); window.close(); }
                </script>
            </body>
            </html>
        `);
        printWindow.document.close();
    };

    const printInventory = () => {
        const ledger = store.calculateTotals();
        const rates = store.getRates();
        let totalBase = 0;
        let rows = '';

        for (const currency in ledger) {
            for (const categoryId in ledger[currency]) {
                for (const typeId in ledger[currency][categoryId]) {
                    for (const classId in ledger[currency][categoryId][typeId]) {
                        const amount = ledger[currency][categoryId][typeId][classId];
                        if (amount === 0) continue;

                        const def = CURRENCY_DEFINITIONS[currency as CurrencyCode];
                        const cat = def.categories.find(c => c.id === categoryId);
                        const typ = cat?.types?.find(t => t.id === typeId);
                        const cls = typ?.classifications?.find(c => c.id === classId);
                        const rate = rates[currency as CurrencyCode] || 1;
                        const baseVal = amount * rate;
                        totalBase += baseVal;

                        rows += `
                            <tr>
                                <td>${def.nameAr}</td>
                                <td>${cat?.nameAr || '-'}</td>
                                <td>${typ?.nameAr || '-'}</td>
                                <td>${cls?.nameAr || '-'}</td>
                                <td>${amount.toLocaleString()}</td>
                                <td>${baseVal.toLocaleString()}</td>
                            </tr>
                        `;
                    }
                }
            }
        }

        const table = `
            <table>
                <thead>
                    <tr>
                        <th>العملة</th>
                        <th>الفئة</th>
                        <th>النوع</th>
                        <th>التصنيف</th>
                        <th>المبلغ</th>
                        <th>المعادل (شيكل)</th>
                    </tr>
                </thead>
                <tbody>
                    ${rows}
                    <tr class="total-row">
                        <td colspan="5">الإجمالي الكلي (شيكل)</td>
                        <td>${totalBase.toLocaleString()}</td>
                    </tr>
                </tbody>
            </table>
        `;

        printContent('تقرير جرد العملات', table);
    };

    const printTransactions = () => {
        let rows = '';
        filteredTransactions.forEach(t => {
            const projName = projects.find(p => p.id === t.projectId)?.name || '-';
            const sourceInfo = t.type === TransactionType.INCOME
                ? `من: ${t.sourceId}`
                : `إلى: ${t.sourceId} (عبر: ${t.recipientId})`;

            t.details.forEach(d => {
                const def = CURRENCY_DEFINITIONS[d.currency as CurrencyCode];
                let rate = 1;
                if (t.type === TransactionType.EXPENSE && t.exchangeRatesSnapshot) {
                    rate = t.exchangeRatesSnapshot[d.currency];
                } else {
                    rate = store.getRates()[d.currency];
                }

                rows += `
                    <tr>
                        <td>${t.date}</td>
                        <td><span class="badge ${t.type === TransactionType.INCOME ? 'income' : 'expense'}">${t.type === TransactionType.INCOME ? 'وارد' : 'صادر'}</span></td>
                        <td>${sourceInfo}</td>
                        <td>${projName}</td>
                        <td>${def.nameAr}</td>
                        <td>${d.amount.toLocaleString()}</td>
                        <td>${rate}</td>
                        <td>${(d.amount * rate).toLocaleString()}</td>
                    </tr>
                `;
            });
        });

        const table = `
            <table>
                <thead>
                    <tr>
                        <th>التاريخ</th>
                        <th>النوع</th>
                        <th>المصدر / الوجهة</th>
                        <th>المشروع</th>
                        <th>العملة</th>
                        <th>المبلغ</th>
                        <th>الصرف</th>
                        <th>المعادل</th>
                    </tr>
                </thead>
                <tbody>
                    ${rows}
                </tbody>
            </table>
        `;

        printContent('سجل الحركات المالية', table);
    };

    return (
        <div className="max-w-5xl mx-auto space-y-8">
            <div>
                <h1 className="text-3xl font-bold text-slate-800 dark:text-white mb-2">التقارير والإحصائيات</h1>
                <p className="text-slate-500">قم بتصدير بياناتك المالية للتحليل والأرشفة.</p>
            </div>

            {/* Snapshot Report (Currency Balances) */}
            <div className="bg-white dark:bg-dark-800 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 flex flex-col md:flex-row items-center justify-between gap-6">
                <div className="flex items-center gap-4">
                    <div className="w-14 h-14 bg-blue-50 dark:bg-blue-900/20 text-blue-600 rounded-full flex items-center justify-center">
                        <FileDown size={28} />
                    </div>
                    <div>
                        <h3 className="text-xl font-bold text-slate-800 dark:text-white">تقرير الجرد الشامل</h3>
                        <p className="text-slate-500 text-sm mt-1">تصدير ملف يحتوي على أرصدة جميع العملات والفئات الحالية.</p>
                    </div>
                </div>
                <button
                    onClick={printInventory}
                    className="whitespace-nowrap bg-slate-100 hover:bg-slate-200 text-slate-700 px-6 py-3 rounded-xl font-bold transition-colors w-full md:w-auto flex items-center justify-center gap-2"
                >
                    <Printer size={20} />
                    طباعة PDF
                </button>
                <button
                    onClick={generateInventoryReport}
                    className="whitespace-nowrap bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl font-bold transition-colors w-full md:w-auto flex items-center justify-center gap-2"
                >
                    <FileDown size={20} />
                    تصدير Excel
                </button>
            </div>

            {/* Filtered Transactions Report */}
            <div className="bg-white dark:bg-dark-800 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 overflow-hidden">
                <div className="p-6 border-b dark:border-slate-700 bg-slate-50 dark:bg-dark-900/50">
                    <div className="flex items-center gap-3 mb-2">
                        <Filter className="text-primary-600" size={24} />
                        <h3 className="text-xl font-bold text-slate-800 dark:text-white">سجل الحركات المخصص</h3>
                    </div>
                    <p className="text-slate-500 text-sm">حدد المعايير أدناه لتصدير تقرير حركات مخصص.</p>
                </div>

                <div className="p-6 space-y-6">
                    {/* Filter Controls */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">

                        {/* Date From */}
                        <div className="space-y-1">
                            <label className="text-sm font-medium text-slate-600 dark:text-slate-400 flex items-center gap-2">
                                <Calendar size={14} /> من تاريخ
                            </label>
                            <input
                                type="date"
                                className="w-full p-2.5 rounded-xl border bg-white dark:bg-dark-900 dark:border-slate-700 focus:ring-2 focus:ring-primary-500 outline-none"
                                value={filters.from}
                                onChange={e => setFilters({ ...filters, from: e.target.value })}
                            />
                        </div>

                        {/* Date To */}
                        <div className="space-y-1">
                            <label className="text-sm font-medium text-slate-600 dark:text-slate-400 flex items-center gap-2">
                                <Calendar size={14} /> إلى تاريخ
                            </label>
                            <input
                                type="date"
                                className="w-full p-2.5 rounded-xl border bg-white dark:bg-dark-900 dark:border-slate-700 focus:ring-2 focus:ring-primary-500 outline-none"
                                value={filters.to}
                                onChange={e => setFilters({ ...filters, to: e.target.value })}
                            />
                        </div>

                        {/* Transaction Type */}
                        <div className="space-y-1">
                            <label className="text-sm font-medium text-slate-600 dark:text-slate-400 flex items-center gap-2">
                                <ArrowRightLeft size={14} /> نوع الحركة
                            </label>
                            <select
                                className="w-full p-2.5 rounded-xl border bg-white dark:bg-dark-900 dark:border-slate-700 focus:ring-2 focus:ring-primary-500 outline-none"
                                value={filters.type}
                                onChange={e => setFilters({ ...filters, type: e.target.value })}
                            >
                                <option value="ALL">الكل</option>
                                <option value={TransactionType.INCOME}>وارد فقط</option>
                                <option value={TransactionType.EXPENSE}>صادر فقط</option>
                            </select>
                        </div>

                        {/* Project */}
                        <div className="space-y-1">
                            <label className="text-sm font-medium text-slate-600 dark:text-slate-400 flex items-center gap-2">
                                <Briefcase size={14} /> المشروع
                            </label>
                            <select
                                className="w-full p-2.5 rounded-xl border bg-white dark:bg-dark-900 dark:border-slate-700 focus:ring-2 focus:ring-primary-500 outline-none"
                                value={filters.projectId}
                                onChange={e => setFilters({ ...filters, projectId: e.target.value })}
                            >
                                <option value="">جميع المشاريع</option>
                                {projects.map(p => (
                                    <option key={p.id} value={p.id}>{p.name}</option>
                                ))}
                            </select>
                        </div>

                        {/* Income Source (Only if Type is INCOME or ALL) */}
                        {(filters.type === 'ALL' || filters.type === TransactionType.INCOME) && (
                            <div className="space-y-1">
                                <label className="text-sm font-medium text-slate-600 dark:text-slate-400">مصدر الدخل</label>
                                <select
                                    className="w-full p-2.5 rounded-xl border bg-white dark:bg-dark-900 dark:border-slate-700 outline-none"
                                    value={filters.incomeSource}
                                    onChange={e => setFilters({ ...filters, incomeSource: e.target.value })}
                                >
                                    <option value="">الكل</option>
                                    {settings.incomeSources.map(s => <option key={s} value={s}>{s}</option>)}
                                </select>
                            </div>
                        )}

                        {/* Expense Source (Only if Type is EXPENSE or ALL) */}
                        {(filters.type === 'ALL' || filters.type === TransactionType.EXPENSE) && (
                            <div className="space-y-1">
                                <label className="text-sm font-medium text-slate-600 dark:text-slate-400">مصدر الصرف</label>
                                <select
                                    className="w-full p-2.5 rounded-xl border bg-white dark:bg-dark-900 dark:border-slate-700 outline-none"
                                    value={filters.expenseSource}
                                    onChange={e => setFilters({ ...filters, expenseSource: e.target.value })}
                                >
                                    <option value="">الكل</option>
                                    {settings.expenseSources.map(s => <option key={s} value={s}>{s}</option>)}
                                </select>
                            </div>
                        )}

                        {/* Recipient (Only if Type is EXPENSE or ALL) */}
                        {(filters.type === 'ALL' || filters.type === TransactionType.EXPENSE) && (
                            <div className="space-y-1">
                                <label className="text-sm font-medium text-slate-600 dark:text-slate-400">جهة الاستلام</label>
                                <select
                                    className="w-full p-2.5 rounded-xl border bg-white dark:bg-dark-900 dark:border-slate-700 outline-none"
                                    value={filters.recipient}
                                    onChange={e => setFilters({ ...filters, recipient: e.target.value })}
                                >
                                    <option value="">الكل</option>
                                    {settings.recipients.map(s => <option key={s} value={s}>{s}</option>)}
                                </select>
                            </div>
                        )}
                    </div>

                    {/* Action Area */}
                    <div className="pt-6 border-t dark:border-slate-700 flex flex-col md:flex-row justify-between items-center gap-4">
                        <div className="text-sm text-slate-500">
                            تم العثور على <span className="font-bold text-slate-800 dark:text-white mx-1">{filteredTransactions.length}</span> حركة مطابقة للبحث
                        </div>

                        <div className="flex gap-3 w-full md:w-auto">
                            <button
                                onClick={() => setFilters({ from: '', to: '', type: 'ALL', projectId: '', incomeSource: '', expenseSource: '', recipient: '' })}
                                className="px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                            >
                                إعادة تعيين
                            </button>
                            <button
                                onClick={generateTransactionsReport}
                                disabled={filteredTransactions.length === 0}
                                className="flex-1 md:flex-none bg-green-600 hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed text-white px-8 py-3 rounded-xl font-bold transition-colors flex items-center justify-center gap-2"
                            >
                                <FileDown size={20} />
                                تصدير Excel
                            </button>
                            <button
                                onClick={printTransactions}
                                disabled={filteredTransactions.length === 0}
                                className="flex-1 md:flex-none bg-slate-800 hover:bg-slate-900 disabled:opacity-50 disabled:cursor-not-allowed text-white px-8 py-3 rounded-xl font-bold transition-colors flex items-center justify-center gap-2"
                            >
                                <Printer size={20} />
                                طباعة PDF
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};