import React, { useState, useEffect, useCallback, useContext } from 'react';
import { store } from '../store';
import { AppContext } from '../App';
import { Transaction, TransactionType, CurrencyCode, MoneyDetail } from '../types';
import { CURRENCY_DEFINITIONS } from '../constants';
import { Plus, Trash2, Paperclip, X, ChevronDown, ChevronUp, Edit3, History, ArrowLeft, FileText, Eye, ChevronRight, ChevronLeft, Image as ImageIcon, File } from 'lucide-react';

export const Transactions = () => {
    const { showToast, confirmAction } = useContext(AppContext);
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [projects] = useState(store.getProjects());
    const [settings] = useState(store.getSettings());
    const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());

    // Filter States
    const [filterType, setFilterType] = useState('ALL');
    const [filterSource, setFilterSource] = useState(''); // General source
    const [filterCategory, setFilterCategory] = useState({ income: '', expense: '', recipient: '' }); // Specific filters

    // Viewer State
    const [viewerOpen, setViewerOpen] = useState(false);
    const [viewerFiles, setViewerFiles] = useState<string[]>([]);
    const [viewerIndex, setViewerIndex] = useState(0);

    // Form State
    const initialFormState: Partial<Transaction> = {
        type: TransactionType.INCOME,
        date: new Date().toISOString().split('T')[0],
        details: [],
        notes: '',
        attachments: [],
        sourceId: '',
        recipientId: '',
        projectId: ''
    };
    const [formData, setFormData] = useState(initialFormState);
    const [editingId, setEditingId] = useState<string | null>(null);

    // Current Line Item State (for adding money details)
    const [currentLine, setCurrentLine] = useState<Partial<MoneyDetail>>({ currency: CurrencyCode.ILS });

    const refreshTransactions = () => {
        setTransactions(store.getTransactions().sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
    };

    useEffect(() => {
        refreshTransactions();
    }, []);

    // Keyboard navigation for viewer
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (!viewerOpen) return;
            if (e.key === 'Escape') setViewerOpen(false);
            if (e.key === 'ArrowRight') setViewerIndex(prev => (prev + 1) % viewerFiles.length);
            if (e.key === 'ArrowLeft') setViewerIndex(prev => (prev - 1 + viewerFiles.length) % viewerFiles.length);
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [viewerOpen, viewerFiles]);

    const toggleRow = (id: string) => {
        const next = new Set(expandedRows);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        setExpandedRows(next);
    };

    const openViewer = (files: string[], index = 0) => {
        if (!files || files.length === 0) return;
        setViewerFiles(files);
        setViewerIndex(index);
        setViewerOpen(true);
    };

    const handleEdit = (t: Transaction) => {
        setFormData({
            type: t.type,
            date: t.date,
            details: [...t.details],
            notes: t.notes || '',
            projectId: t.projectId || '',
            sourceId: t.sourceId || '',
            recipientId: t.recipientId || '',
            attachments: t.attachments || []
        });
        setEditingId(t.id);
        setIsModalOpen(true);
    };

    const handleDelete = (id: string) => {
        confirmAction('هل أنت متأكد من حذف هذه الحركة؟', () => {
            store.deleteTransaction(id);
            refreshTransactions();
            showToast('تم حذف الحركة بنجاح', 'success');
        });
    };

    const handleSave = () => {
        if (formData.details?.length === 0) return showToast('الرجاء إضافة مبالغ', 'error');

        // Validation for Source/Recipient based on type
        if (formData.type === TransactionType.INCOME && !formData.sourceId) return showToast('الرجاء اختيار مصدر الدخل', 'error');
        if (formData.type === TransactionType.EXPENSE && (!formData.sourceId || !formData.recipientId)) return showToast('الرجاء اختيار مصدر الصرف وجهة الاستلام', 'error');

        const newTransaction: Transaction = {
            id: editingId || crypto.randomUUID(),
            type: formData.type || TransactionType.INCOME,
            date: formData.date || new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            details: formData.details || [],
            totalBaseAmount: 0,
            projectId: formData.projectId || undefined,
            sourceId: formData.sourceId,
            recipientId: formData.recipientId,
            notes: formData.notes,
            attachments: formData.attachments || []
        };

        store.saveTransaction(newTransaction);
        refreshTransactions();
        showToast('تم حفظ الحركة بنجاح', 'success');

        // Reset
        setIsModalOpen(false);
        setFormData(initialFormState);
        setEditingId(null);
        setCurrentLine({ currency: CurrencyCode.ILS });
    };

    const addLineItem = () => {
        if (!currentLine.currency || !currentLine.categoryId || !currentLine.amount) return;
        setFormData({
            ...formData,
            details: [...(formData.details || []), currentLine as MoneyDetail]
        });
        // Keep currency, reset others
        setCurrentLine({ currency: currentLine.currency, categoryId: '', typeId: '', classificationId: '', amount: 0 });
    };

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            const file = e.target.files[0];
            try {
                const filename = await store.uploadFile(file);

                setFormData({
                    ...formData,
                    attachments: [...(formData.attachments || []), filename]
                });
                showToast('تم رفع الملف بنجاح', 'success');
            } catch (error) {
                console.error(error);
                showToast('فشل رفع الملف', 'error');
            }
        }
    };

    const removeAttachment = (index: number) => {
        const newAttachments = [...(formData.attachments || [])];
        newAttachments.splice(index, 1);
        setFormData({ ...formData, attachments: newAttachments });
    };

    // Render Helpers
    const selectedCurrencyDef = currentLine.currency ? CURRENCY_DEFINITIONS[currentLine.currency as CurrencyCode] : null;
    const selectedCategory = selectedCurrencyDef?.categories.find(c => c.id === currentLine.categoryId);
    const selectedType = selectedCategory?.types?.find(t => t.id === currentLine.typeId);

    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold text-slate-800 dark:text-white">الحركات المالية</h1>
                <button
                    onClick={() => { setEditingId(null); setFormData(initialFormState); setIsModalOpen(true); }}
                    className="bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-lg flex items-center gap-2"
                >
                    <Plus size={18} />
                    <span>حركة جديدة</span>
                </button>
            </div>

            <div className="bg-white dark:bg-dark-800 p-4 rounded-xl shadow-sm mb-6 flex flex-wrap gap-4 items-center">
                <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-500">تصفية حسب:</span>
                    <select
                        className="bg-slate-50 dark:bg-dark-900 border-none rounded-lg px-4 py-2 text-sm"
                        value={filterType}
                        onChange={(e) => {
                            setFilterType(e.target.value);
                            // Reset sub-filters when type changes to avoid confusion?
                            // setFilterCategory({ income: '', expense: '', recipient: '' }); 
                            // User might want to keep them if switching All -> Income
                        }}
                    >
                        <option value="ALL">كل الأنواع</option>
                        <option value={TransactionType.INCOME}>وارد</option>
                        <option value={TransactionType.EXPENSE}>صادر</option>
                    </select>
                </div>

                {/* Income Source Filter */}
                {(filterType === 'ALL' || filterType === TransactionType.INCOME) && (
                    <select
                        className="bg-slate-50 dark:bg-dark-900 border-none rounded-lg px-4 py-2 text-sm"
                        value={filterCategory.income}
                        onChange={(e) => setFilterCategory({ ...filterCategory, income: e.target.value })}
                    >
                        <option value="">كل مصادر الدخل</option>
                        {settings.incomeSources.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                )}

                {/* Expense Source Filter */}
                {(filterType === 'ALL' || filterType === TransactionType.EXPENSE) && (
                    <select
                        className="bg-slate-50 dark:bg-dark-900 border-none rounded-lg px-4 py-2 text-sm"
                        value={filterCategory.expense}
                        onChange={(e) => setFilterCategory({ ...filterCategory, expense: e.target.value })}
                    >
                        <option value="">كل مصادر الصرف</option>
                        {settings.expenseSources.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                )}

                {/* Recipient Filter */}
                {(filterType === 'ALL' || filterType === TransactionType.EXPENSE) && (
                    <select
                        className="bg-slate-50 dark:bg-dark-900 border-none rounded-lg px-4 py-2 text-sm"
                        value={filterCategory.recipient}
                        onChange={(e) => setFilterCategory({ ...filterCategory, recipient: e.target.value })}
                    >
                        <option value="">كل جهات الاستلام</option>
                        {settings.recipients.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                )}

                {(filterCategory.income || filterCategory.expense || filterCategory.recipient || filterType !== 'ALL') && (
                    <button
                        onClick={() => { setFilterType('ALL'); setFilterCategory({ income: '', expense: '', recipient: '' }); }}
                        className="text-red-500 text-sm hover:underline px-2"
                    >
                        إلغاء التصفية
                    </button>
                )}
            </div>

            <div className="bg-white dark:bg-dark-800 rounded-xl shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-right">
                        <thead className="bg-slate-50 dark:bg-slate-700/50 text-slate-500">
                            <tr>
                                <th className="px-6 py-4 font-medium w-10"></th>
                                <th className="px-6 py-4 font-medium">التاريخ</th>
                                <th className="px-6 py-4 font-medium">النوع</th>
                                <th className="px-6 py-4 font-medium">تفاصيل الجهة</th>
                                <th className="px-6 py-4 font-medium">المشروع</th>
                                <th className="px-6 py-4 font-medium">الإجمالي (شيكل)</th>
                                <th className="px-6 py-4 font-medium">سعر الصرف</th>
                                <th className="px-6 py-4 font-medium">مرفقات</th>
                                <th className="px-6 py-4 font-medium">الإجراءات</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                            {transactions.filter(t => {
                                if (filterType !== 'ALL' && t.type !== filterType) return false;

                                // Source Filters
                                if (filterCategory.income && t.type === TransactionType.INCOME && t.sourceId !== filterCategory.income) return false;
                                if (filterCategory.expense && t.type === TransactionType.EXPENSE && t.sourceId !== filterCategory.expense) return false;
                                if (filterCategory.recipient && t.type === TransactionType.EXPENSE && t.recipientId !== filterCategory.recipient) return false;

                                // Cross Filter Safety: If user selects Income Source X, but Current Type is ALL, 
                                // we should probably filter out Expenses entirely? Or just show Incomes matching X + All Expenses?
                                // "I want all movements related to Income Source A" -> Implies only Incomes from A.
                                if (filterCategory.income && t.type !== TransactionType.INCOME) return false;
                                if ((filterCategory.expense || filterCategory.recipient) && t.type !== TransactionType.EXPENSE) return false;

                                return true;
                            }).map((t) => {
                                const calculatedTotal = store.getTransactionBaseTotal(t);
                                const isExpanded = expandedRows.has(t.id);
                                const foreignCurrencies = Array.from(new Set(t.details.filter(d => d.currency !== CurrencyCode.ILS).map(d => d.currency)));

                                return (
                                    <React.Fragment key={t.id}>
                                        <tr className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                                            <td className="px-6 py-4">
                                                <button onClick={() => toggleRow(t.id)} className="text-slate-400 hover:text-primary-500">
                                                    {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                                                </button>
                                            </td>
                                            <td className="px-6 py-4 text-slate-700 dark:text-slate-300 whitespace-nowrap">{t.date}</td>
                                            <td className="px-6 py-4">
                                                <span className={`px-3 py-1 rounded-full text-xs font-bold ${t.type === TransactionType.INCOME
                                                    ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                                                    : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                                                    }`}>
                                                    {t.type === TransactionType.INCOME ? 'وارد' : 'صادر'}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-slate-600 dark:text-slate-400">
                                                {t.type === TransactionType.INCOME ? (
                                                    <div className="flex flex-col">
                                                        <span className="text-xs text-slate-400">من مصدر:</span>
                                                        <span className="font-medium text-slate-800 dark:text-slate-200">{t.sourceId}</span>
                                                    </div>
                                                ) : (
                                                    <div className="flex flex-col gap-1">
                                                        <div className="flex items-center gap-1">
                                                            <span className="text-xs text-slate-400">إلى:</span>
                                                            <span className="font-bold text-red-600 dark:text-red-400">{t.sourceId}</span>
                                                        </div>
                                                        <div className="flex items-center gap-1">
                                                            <span className="text-xs text-slate-400">عبر:</span>
                                                            <span className="text-xs text-slate-500 dark:text-slate-400">{t.recipientId}</span>
                                                        </div>
                                                    </div>
                                                )}
                                            </td>
                                            <td className="px-6 py-4 text-slate-600 dark:text-slate-400">
                                                {projects.find(p => p.id === t.projectId)?.name || '-'}
                                            </td>
                                            <td className="px-6 py-4 font-bold text-slate-800 dark:text-white whitespace-nowrap">
                                                {calculatedTotal.toLocaleString()} ₪
                                            </td>
                                            <td className="px-6 py-4">
                                                {foreignCurrencies.length > 0 ? (
                                                    t.type === TransactionType.INCOME ? (
                                                        <div className="flex items-center gap-1 text-xs text-blue-600 bg-blue-50 dark:bg-blue-900/20 dark:text-blue-300 px-2 py-1 rounded w-fit whitespace-nowrap">
                                                            <History size={12} />
                                                            <span>سعر متغير (حالي)</span>
                                                        </div>
                                                    ) : (
                                                        <div className="flex flex-col gap-1">
                                                            <div className="flex items-center gap-1 text-xs text-slate-600 bg-slate-100 dark:bg-slate-700 dark:text-slate-300 px-2 py-1 rounded w-fit whitespace-nowrap">
                                                                <History size={12} />
                                                                <span>سعر ثابت</span>
                                                            </div>
                                                            <div className="text-[10px] text-slate-500 space-y-0.5">
                                                                {foreignCurrencies.map(curr => {
                                                                    const rate = t.exchangeRatesSnapshot?.[curr as CurrencyCode] || 0;
                                                                    return <span key={curr} className="block whitespace-nowrap">1 {curr} = {rate} ₪</span>
                                                                })}
                                                            </div>
                                                        </div>
                                                    )
                                                ) : (
                                                    <span className="text-slate-400 text-xs">-</span>
                                                )}
                                            </td>
                                            <td className="px-6 py-4">
                                                {t.attachments && t.attachments.length > 0 && (
                                                    <div className="flex items-center gap-2">
                                                        <span className="flex items-center gap-1 text-slate-400" title={t.attachments.join(', ')}>
                                                            <Paperclip size={16} />
                                                            <span className="text-xs">({t.attachments.length})</span>
                                                        </span>
                                                        <button
                                                            onClick={() => openViewer(t.attachments || [])}
                                                            className="text-primary-500 hover:text-primary-700 p-1 hover:bg-primary-50 dark:hover:bg-primary-900/20 rounded transition-colors"
                                                            title="معاينة المرفقات"
                                                        >
                                                            <Eye size={16} />
                                                        </button>
                                                    </div>
                                                )}
                                            </td>
                                            <td className="px-6 py-4 flex items-center gap-2">
                                                <button onClick={() => handleEdit(t)} className="text-slate-400 hover:text-primary-500 p-1 bg-slate-100 dark:bg-slate-700 rounded"><Edit3 size={16} /></button>
                                                <button onClick={() => handleDelete(t.id)} className="text-slate-400 hover:text-red-500 p-1 bg-slate-100 dark:bg-slate-700 rounded"><Trash2 size={16} /></button>
                                            </td>
                                        </tr>
                                        {/* Expanded Details Row */}
                                        {isExpanded && (
                                            <tr className="bg-slate-50 dark:bg-slate-900/50">
                                                <td colSpan={9} className="px-6 py-4">
                                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                                                        {t.details.map((detail, idx) => {
                                                            const def = CURRENCY_DEFINITIONS[detail.currency as CurrencyCode];
                                                            const cat = def.categories.find(c => c.id === detail.categoryId);
                                                            const typ = cat?.types?.find(ty => ty.id === detail.typeId);
                                                            const cls = typ?.classifications?.find(c => c.id === detail.classificationId);

                                                            return (
                                                                <div key={idx} className="bg-white dark:bg-dark-800 p-3 rounded-lg border dark:border-slate-700 shadow-sm text-sm flex items-center justify-between">
                                                                    <div>
                                                                        <span className="font-bold text-primary-600 block">{def.nameAr}</span>
                                                                        <span className="text-slate-500 text-xs">
                                                                            {cat?.nameAr} {typ ? ` / ${typ.nameAr}` : ''} {cls ? ` / ${cls.nameAr}` : ''}
                                                                        </span>
                                                                    </div>
                                                                    <span className="font-bold text-lg">{detail.amount.toLocaleString()}</span>
                                                                </div>
                                                            )
                                                        })}

                                                        {t.notes && (
                                                            <div className="col-span-full bg-yellow-50 dark:bg-yellow-900/10 p-3 rounded-lg border border-yellow-100 dark:border-yellow-900/30 text-sm text-yellow-800 dark:text-yellow-200">
                                                                <strong>ملاحظات:</strong> {t.notes}
                                                            </div>
                                                        )}

                                                        {t.attachments && t.attachments.length > 0 && (
                                                            <div className="col-span-full bg-slate-100 dark:bg-slate-800 p-3 rounded-lg text-sm">
                                                                <strong>المرفقات:</strong>
                                                                <div className="flex flex-wrap gap-2 mt-2">
                                                                    {t.attachments.map((file, i) => (
                                                                        <button
                                                                            key={i}
                                                                            onClick={() => openViewer(t.attachments || [], i)}
                                                                            className="flex items-center gap-1 bg-white dark:bg-slate-700 px-3 py-1.5 rounded border dark:border-slate-600 hover:border-primary-500 dark:hover:border-primary-500 transition-colors"
                                                                        >
                                                                            <FileText size={14} className="text-blue-500" />
                                                                            <span className="underline decoration-dotted">{file}</span>
                                                                        </button>
                                                                    ))}
                                                                </div>
                                                            </div>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        )}
                                    </React.Fragment>
                                );
                            })}
                            {transactions.length === 0 && (
                                <tr>
                                    <td colSpan={9} className="px-6 py-8 text-center text-slate-400">لا توجد حركات</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Attachment Gallery Viewer */}
            {viewerOpen && viewerFiles.length > 0 && (
                <div className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-sm flex items-center justify-center animate-in fade-in duration-200">
                    {/* Close Button */}
                    <button
                        onClick={() => setViewerOpen(false)}
                        className="absolute top-6 right-6 text-white/70 hover:text-white bg-white/10 hover:bg-white/20 p-2 rounded-full transition-all"
                    >
                        <X size={24} />
                    </button>

                    {/* Navigation Left */}
                    <button
                        onClick={() => setViewerIndex(prev => (prev - 1 + viewerFiles.length) % viewerFiles.length)}
                        className="absolute left-4 md:left-8 text-white/50 hover:text-white hover:bg-white/10 p-4 rounded-full transition-all disabled:opacity-30"
                        disabled={viewerFiles.length <= 1}
                    >
                        <ChevronLeft size={48} />
                    </button>

                    {/* Content Area */}
                    <div className="flex flex-col items-center justify-center max-w-4xl w-full p-4">
                        <div className="bg-slate-800 p-8 rounded-3xl border border-slate-700 shadow-2xl flex flex-col items-center gap-6 transform transition-all scale-100 max-h-[80vh] overflow-y-auto">
                            {(() => {
                                const fileName = viewerFiles[viewerIndex];
                                // Use a State or Effect to load blob url would be better, but we can do a self-contained component or hack it for now.
                                // Given the constraints, let's use a small inline component for the content to handle the async load
                                return <AsyncFileViewer fileName={fileName} />;
                            })()}

                            <div className="text-center">
                                <h3 className="text-xl font-bold text-white mb-2 break-all">{viewerFiles[viewerIndex]}</h3>
                                <p className="text-slate-400 text-sm">مرفق {viewerIndex + 1} من {viewerFiles.length}</p>
                            </div>

                            <AsyncFileDownloadLink fileName={viewerFiles[viewerIndex]} />
                        </div>
                    </div>

                    {/* Navigation Right */}
                    <button
                        onClick={() => setViewerIndex(prev => (prev + 1) % viewerFiles.length)}
                        className="absolute right-4 md:right-8 text-white/50 hover:text-white hover:bg-white/10 p-4 rounded-full transition-all disabled:opacity-30"
                        disabled={viewerFiles.length <= 1}
                    >
                        <ChevronRight size={48} />
                    </button>

                    {/* Thumbs / Indicators */}
                    <div className="absolute bottom-8 left-0 right-0 flex justify-center gap-2">
                        {viewerFiles.map((_, i) => (
                            <div
                                key={i}
                                className={`w-2 h-2 rounded-full transition-all ${i === viewerIndex ? 'bg-white w-6' : 'bg-white/30'}`}
                            />
                        ))}
                    </div>
                </div>
            )}

            {/* Add/Edit Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="bg-white dark:bg-dark-800 rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto shadow-2xl">
                        <div className="p-6 border-b dark:border-slate-700 flex justify-between items-center sticky top-0 bg-white dark:bg-dark-800 z-10">
                            <h2 className="text-xl font-bold">{editingId ? 'تعديل حركة' : 'إضافة حركة جديدة'}</h2>
                            <button onClick={() => setIsModalOpen(false)}><X className="text-slate-400" /></button>
                        </div>

                        <div className="p-6 space-y-6">
                            {/* Header Info */}
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-slate-500 mb-1">نوع الحركة</label>
                                    <select
                                        className="w-full p-2 rounded-lg border dark:bg-dark-900 dark:border-slate-700"
                                        value={formData.type}
                                        onChange={e => {
                                            setFormData({ ...formData, type: e.target.value as TransactionType, sourceId: '', recipientId: '' });
                                        }}
                                    >
                                        <option value={TransactionType.INCOME}>وارد (قبض)</option>
                                        <option value={TransactionType.EXPENSE}>صادر (صرف)</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-500 mb-1">التاريخ</label>
                                    <input
                                        type="date"
                                        className="w-full p-2 rounded-lg border dark:bg-dark-900 dark:border-slate-700"
                                        value={formData.date}
                                        onChange={e => setFormData({ ...formData, date: e.target.value })}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-500 mb-1">المشروع</label>
                                    <select
                                        className="w-full p-2 rounded-lg border dark:bg-dark-900 dark:border-slate-700"
                                        value={formData.projectId || ''}
                                        onChange={e => setFormData({ ...formData, projectId: e.target.value })}
                                    >
                                        <option value="">بدون مشروع</option>
                                        {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                                    </select>
                                </div>
                            </div>

                            {/* Dynamic Source/Recipient Inputs */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {formData.type === TransactionType.INCOME ? (
                                    <div className="md:col-span-2">
                                        <label className="block text-sm font-medium text-slate-500 mb-1">مصدر الدخل</label>
                                        <select
                                            className="w-full p-2 rounded-lg border dark:bg-dark-900 dark:border-slate-700"
                                            value={formData.sourceId || ''}
                                            onChange={e => setFormData({ ...formData, sourceId: e.target.value })}
                                        >
                                            <option value="">اختر المصدر</option>
                                            {settings.incomeSources.map(s => <option key={s} value={s}>{s}</option>)}
                                        </select>
                                    </div>
                                ) : (
                                    <>
                                        <div>
                                            <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1">مصدر الصرف (الوجهة النهائية)</label>
                                            <p className="text-xs text-slate-400 mb-2">إلى أين ستذهب الأموال؟ (مثل: كهرباء، مورد، إيجار)</p>
                                            <select
                                                className="w-full p-2 rounded-lg border dark:bg-dark-900 dark:border-slate-700"
                                                value={formData.sourceId || ''}
                                                onChange={e => setFormData({ ...formData, sourceId: e.target.value })}
                                            >
                                                <option value="">اختر مصدر الصرف</option>
                                                {settings.expenseSources.map(s => <option key={s} value={s}>{s}</option>)}
                                            </select>
                                        </div>
                                        <div>
                                            <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1">جهة الاستلام (الوسيط)</label>
                                            <p className="text-xs text-slate-400 mb-2">من سيقوم بتسليم الأموال؟ (مثل: السائق، المندوب، البنك)</p>
                                            <select
                                                className="w-full p-2 rounded-lg border dark:bg-dark-900 dark:border-slate-700"
                                                value={formData.recipientId || ''}
                                                onChange={e => setFormData({ ...formData, recipientId: e.target.value })}
                                            >
                                                <option value="">اختر الوسيط / المستلم</option>
                                                {settings.recipients.map(s => <option key={s} value={s}>{s}</option>)}
                                            </select>
                                        </div>
                                    </>
                                )}
                            </div>

                            {/* Money Breakdown Builder */}
                            <div className="bg-slate-50 dark:bg-slate-900/50 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
                                <h3 className="font-bold mb-4 text-sm uppercase tracking-wider text-slate-500">تفاصيل المبلغ</h3>
                                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-6 gap-2 items-end">
                                    <div className="col-span-1">
                                        <label className="text-xs text-slate-400">العملة</label>
                                        <select
                                            className="w-full p-2 text-sm rounded border dark:bg-dark-800 dark:border-slate-600"
                                            value={currentLine.currency}
                                            onChange={e => setCurrentLine({ currency: e.target.value as CurrencyCode })}
                                        >
                                            {Object.values(CURRENCY_DEFINITIONS).map(c => (
                                                <option key={c.code} value={c.code}>{c.nameAr}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="col-span-1">
                                        <label className="text-xs text-slate-400">الفئة</label>
                                        <select
                                            className="w-full p-2 text-sm rounded border dark:bg-dark-800 dark:border-slate-600"
                                            value={currentLine.categoryId || ''}
                                            onChange={e => setCurrentLine({ ...currentLine, categoryId: e.target.value, typeId: undefined, classificationId: undefined })}
                                        >
                                            <option value="">اختر</option>
                                            {selectedCurrencyDef?.categories.map(c => (
                                                <option key={c.id} value={c.id}>{c.nameAr}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="col-span-1">
                                        <label className="text-xs text-slate-400">النوع</label>
                                        <select
                                            className="w-full p-2 text-sm rounded border dark:bg-dark-800 dark:border-slate-600 disabled:opacity-50"
                                            disabled={!selectedCategory || selectedCategory.isSpecial}
                                            value={currentLine.typeId || ''}
                                            onChange={e => setCurrentLine({ ...currentLine, typeId: e.target.value, classificationId: undefined })}
                                        >
                                            <option value="">-</option>
                                            {selectedCategory?.types?.map(t => (
                                                <option key={t.id} value={t.id}>{t.nameAr}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="col-span-1">
                                        <label className="text-xs text-slate-400">التصنيف</label>
                                        <select
                                            className="w-full p-2 text-sm rounded border dark:bg-dark-800 dark:border-slate-600 disabled:opacity-50"
                                            disabled={!selectedType}
                                            value={currentLine.classificationId || ''}
                                            onChange={e => setCurrentLine({ ...currentLine, classificationId: e.target.value })}
                                        >
                                            <option value="">-</option>
                                            {selectedType?.classifications?.map(c => (
                                                <option key={c.id} value={c.id}>{c.nameAr}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="col-span-1">
                                        <label className="text-xs text-slate-400">المبلغ</label>
                                        <input
                                            type="number"
                                            className="w-full p-2 text-sm rounded border dark:bg-dark-800 dark:border-slate-600"
                                            placeholder="0.00"
                                            value={currentLine.amount || ''}
                                            onChange={e => setCurrentLine({ ...currentLine, amount: parseFloat(e.target.value) })}
                                        />
                                    </div>
                                    <div className="col-span-1">
                                        <button
                                            className="w-full bg-slate-800 hover:bg-slate-700 text-white p-2 rounded text-sm"
                                            onClick={addLineItem}
                                        >
                                            إضافة
                                        </button>
                                    </div>
                                </div>

                                {/* Added Items List */}
                                <div className="mt-4 space-y-2 max-h-40 overflow-y-auto">
                                    {formData.details?.map((detail, idx) => {
                                        const def = CURRENCY_DEFINITIONS[detail.currency as CurrencyCode];
                                        const cat = def.categories.find(c => c.id === detail.categoryId);
                                        const typ = cat?.types?.find(t => t.id === detail.typeId);
                                        const cls = typ?.classifications?.find(c => c.id === detail.classificationId);

                                        return (
                                            <div key={idx} className="flex justify-between items-center bg-white dark:bg-dark-800 p-3 rounded border dark:border-slate-700 text-sm">
                                                <div className="flex gap-2 text-slate-600 dark:text-slate-300">
                                                    <span className="font-bold text-primary-600">{def.nameAr}</span>
                                                    <span>| {cat?.nameAr}</span>
                                                    {typ && <span>| {typ.nameAr}</span>}
                                                    {cls && <span>| {cls.nameAr}</span>}
                                                </div>
                                                <div className="flex items-center gap-4">
                                                    <span className="font-bold">{detail.amount.toLocaleString()}</span>
                                                    <button
                                                        className="text-red-500 hover:bg-red-50 p-1 rounded"
                                                        onClick={() => {
                                                            const newDetails = [...(formData.details || [])];
                                                            newDetails.splice(idx, 1);
                                                            setFormData({ ...formData, details: newDetails });
                                                        }}
                                                    >
                                                        <Trash2 size={16} />
                                                    </button>
                                                </div>
                                            </div>
                                        )
                                    })}
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div>
                                    <label className="block text-sm font-medium text-slate-500 mb-1">ملاحظات</label>
                                    <textarea
                                        className="w-full p-2 rounded-lg border dark:bg-dark-900 dark:border-slate-700 h-24"
                                        value={formData.notes}
                                        onChange={e => setFormData({ ...formData, notes: e.target.value })}
                                    ></textarea>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-500 mb-1">المرفقات</label>
                                    <div className="border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-lg p-4 text-center">
                                        <input
                                            type="file"
                                            id="file-upload"
                                            className="hidden"
                                            onChange={handleFileChange}
                                        />
                                        <label htmlFor="file-upload" className="cursor-pointer flex flex-col items-center gap-2 text-slate-500 hover:text-primary-500">
                                            <Paperclip size={24} />
                                            <span>اضغط لإرفاق ملف</span>
                                        </label>
                                    </div>
                                    {formData.attachments && formData.attachments.length > 0 && (
                                        <div className="mt-3 space-y-2">
                                            {formData.attachments.map((file, idx) => (
                                                <div key={idx} className="flex justify-between items-center bg-slate-100 dark:bg-slate-800 p-2 rounded text-sm">
                                                    <span className="truncate max-w-[200px]">{file}</span>
                                                    <button onClick={() => removeAttachment(idx)} className="text-red-500"><X size={16} /></button>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>

                        </div>

                        <div className="p-6 border-t dark:border-slate-700 flex justify-end gap-3 sticky bottom-0 bg-white dark:bg-dark-800 z-10">
                            <button
                                onClick={() => setIsModalOpen(false)}
                                className="px-4 py-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700 rounded-lg"
                            >
                                إلغاء
                            </button>
                            <button
                                onClick={handleSave}
                                className="px-6 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-bold"
                            >
                                {editingId ? 'حفظ التعديلات' : 'حفظ الحركة'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

// Helper Components for Async Blob Loading
const AsyncFileViewer = ({ fileName }: { fileName: string }) => {
    const [url, setUrl] = useState<string>('');
    useEffect(() => {
        let active = true;
        store.getFileBlob(fileName).then(blob => {
            if (active && blob) setUrl(URL.createObjectURL(blob));
        });
        return () => { active = false; if (url) URL.revokeObjectURL(url); };
    }, [fileName]);

    if (!url) return <div className="text-white">جاري التحميل...</div>;

    const isImage = /\.(jpg|jpeg|png|gif|webp)$/i.test(fileName);
    if (isImage) return <img src={url} alt={fileName} className="max-w-full max-h-[50vh] rounded-lg object-contain" />;

    return (
        <a href={url} download={fileName} className="w-48 h-48 bg-slate-700 rounded-2xl flex items-center justify-center text-slate-500 hover:text-white hover:bg-slate-600 transition-colors cursor-pointer">
            <File size={64} />
        </a>
    );
};

const AsyncFileDownloadLink = ({ fileName }: { fileName: string }) => {
    const [url, setUrl] = useState<string>('');
    useEffect(() => {
        let active = true;
        store.getFileBlob(fileName).then(blob => {
            if (active && blob) setUrl(URL.createObjectURL(blob));
        });
        return () => { active = false; if (url) URL.revokeObjectURL(url); };
    }, [fileName]);

    if (!url) return null;
    return (
        <a href={url} download={fileName} className="text-primary-400 hover:text-primary-300 text-sm underline mt-2">
            تنزيل الملف
        </a>
    );
};