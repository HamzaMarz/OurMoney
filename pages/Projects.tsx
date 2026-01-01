import React, { useState, useContext, useEffect } from 'react';
import { store } from '../store';
import { AppContext } from '../App';
import {
    Plus, Trash2, ArrowLeft, Eye, Paperclip, FileText,
    ChevronDown, ChevronUp, History, X, ChevronLeft, ChevronRight,
    Image as ImageIcon, Wallet, TrendingUp, TrendingDown, File
} from 'lucide-react';
import { Project, Transaction, TransactionType, CurrencyCode } from '../types';
import { CURRENCY_DEFINITIONS } from '../constants';

export const Projects = () => {
    const { showToast } = useContext(AppContext);
    const [projects, setProjects] = useState<Project[]>(store.getProjects());
    const [newProject, setNewProject] = useState('');

    // --- View State ---
    const [viewedProject, setViewedProject] = useState<Project | null>(null);
    const [projectTransactions, setProjectTransactions] = useState<Transaction[]>([]);

    // --- Table Interaction State ---
    const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());

    // --- Viewer State ---
    const [viewerOpen, setViewerOpen] = useState(false);
    const [viewerFiles, setViewerFiles] = useState<string[]>([]);
    const [viewerIndex, setViewerIndex] = useState(0);

    useEffect(() => {
        const clearAndRefetch = async () => {
            const initialProjects = store.getProjects();
            if (initialProjects.length > 0) {
                try {
                    await store.clearProjects();
                    setProjects([]); // Immediately clear from view
                    showToast('تم حذف المشاريع الموجودة بنجاح', 'success');
                } catch (error) {
                    console.error('Failed to clear projects:', error);
                    showToast('حدث خطأ أثناء حذف المشاريع', 'error');
                }
            }
        };
        clearAndRefetch();
    }, [showToast]);

    useEffect(() => {
        if (viewedProject) {
            const txs = store.getTransactions()
                .filter(t => t.projectId === viewedProject.id)
                .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
            setProjectTransactions(txs);
        }
    }, [viewedProject]);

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

    const handleAdd = () => {
        if (!newProject.trim()) {
            showToast('الرجاء إدخال اسم المشروع', 'error');
            return;
        }

        try {
            const id = typeof crypto !== 'undefined' && crypto.randomUUID
                ? crypto.randomUUID()
                : Date.now().toString(36) + Math.random().toString(36).substring(2);

            const p = { id, name: newProject, createdAt: new Date().toISOString() };
            store.saveProject(p);

            setProjects(store.getProjects());
            setNewProject('');
            showToast('تم إضافة المشروع بنجاح', 'success');
        } catch (error) {
            console.error(error);
            showToast('حدث خطأ أثناء إضافة المشروع', 'error');
        }
    };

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

    // --- Statistics Helpers ---
    const getProjectStats = () => {
        let income = 0;
        let expense = 0;
        projectTransactions.forEach(t => {
            const baseTotal = store.getTransactionBaseTotal(t);
            if (t.type === TransactionType.INCOME) income += baseTotal;
            else expense += baseTotal;
        });
        return { income, expense, net: income - expense };
    };

    // --- Render: Attachment Viewer Modal ---
    const renderViewer = () => (
        viewerOpen && viewerFiles.length > 0 && (
            <div className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-sm flex items-center justify-center animate-in fade-in duration-200">
                <button
                    onClick={() => setViewerOpen(false)}
                    className="absolute top-6 right-6 text-white/70 hover:text-white bg-white/10 hover:bg-white/20 p-2 rounded-full transition-all"
                >
                    <X size={24} />
                </button>
                <button
                    onClick={() => setViewerIndex(prev => (prev - 1 + viewerFiles.length) % viewerFiles.length)}
                    className="absolute left-4 md:left-8 text-white/50 hover:text-white hover:bg-white/10 p-4 rounded-full transition-all disabled:opacity-30"
                    disabled={viewerFiles.length <= 1}
                >
                    <ChevronLeft size={48} />
                </button>
                <div className="flex flex-col items-center justify-center max-w-4xl w-full p-4">
                    <div className="bg-slate-800 p-8 rounded-3xl border border-slate-700 shadow-2xl flex flex-col items-center gap-6 transform transition-all scale-100 max-h-[80vh] overflow-y-auto">
                        {(() => {
                            const fileName = viewerFiles[viewerIndex];
                            return <AsyncFileViewer fileName={fileName} />;
                        })()}
                        <div className="text-center">
                            <h3 className="text-xl font-bold text-white mb-2 break-all">{viewerFiles[viewerIndex]}</h3>
                            <p className="text-slate-400 text-sm">مرفق {viewerIndex + 1} من {viewerFiles.length}</p>
                        </div>
                        <AsyncFileDownloadLink fileName={viewerFiles[viewerIndex]} />
                    </div>
                </div>
                <button
                    onClick={() => setViewerIndex(prev => (prev + 1) % viewerFiles.length)}
                    className="absolute right-4 md:right-8 text-white/50 hover:text-white hover:bg-white/10 p-4 rounded-full transition-all disabled:opacity-30"
                    disabled={viewerFiles.length <= 1}
                >
                    <ChevronRight size={48} />
                </button>
            </div>
        )
    );

    // --- Render: Detail View ---
    if (viewedProject) {
        const stats = getProjectStats();
        return (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-300">
                {/* Header */}
                <div className="flex items-center gap-4 mb-6">
                    <button
                        onClick={() => setViewedProject(null)}
                        className="p-2 bg-white dark:bg-dark-800 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-full border dark:border-slate-700 transition-colors"
                    >
                        <ArrowLeft size={20} />
                    </button>
                    <div>
                        <h1 className="text-2xl font-bold text-slate-800 dark:text-white">{viewedProject.name}</h1>
                        <p className="text-slate-500 text-sm">تفاصيل المشروع والحركات المالية</p>
                    </div>
                </div>

                {/* Stats Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                    <div className="bg-white dark:bg-dark-800 p-5 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700">
                        <div className="flex items-center gap-3 mb-2">
                            <div className="p-2 bg-green-100 dark:bg-green-900/30 text-green-600 rounded-lg"><TrendingUp size={20} /></div>
                            <span className="text-slate-500 font-medium">إجمالي الوارد</span>
                        </div>
                        <div className="text-2xl font-bold text-slate-800 dark:text-white">{stats.income.toLocaleString()} ₪</div>
                    </div>
                    <div className="bg-white dark:bg-dark-800 p-5 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700">
                        <div className="flex items-center gap-3 mb-2">
                            <div className="p-2 bg-red-100 dark:bg-red-900/30 text-red-600 rounded-lg"><TrendingDown size={20} /></div>
                            <span className="text-slate-500 font-medium">إجمالي الصادر</span>
                        </div>
                        <div className="text-2xl font-bold text-slate-800 dark:text-white">{stats.expense.toLocaleString()} ₪</div>
                    </div>
                    <div className="bg-white dark:bg-dark-800 p-5 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700">
                        <div className="flex items-center gap-3 mb-2">
                            <div className="p-2 bg-blue-100 dark:bg-blue-900/30 text-blue-600 rounded-lg"><Wallet size={20} /></div>
                            <span className="text-slate-500 font-medium">صافي الرصيد</span>
                        </div>
                        <div className={`text-2xl font-bold ${stats.net >= 0 ? 'text-blue-600 dark:text-blue-400' : 'text-red-500'}`}>
                            {stats.net.toLocaleString()} ₪
                        </div>
                    </div>
                </div>

                {/* Transactions Table */}
                <div className="bg-white dark:bg-dark-800 rounded-xl shadow-sm overflow-hidden border border-slate-100 dark:border-slate-700">
                    <div className="overflow-x-auto">
                        <table className="w-full text-right">
                            <thead className="bg-slate-50 dark:bg-slate-700/50 text-slate-500">
                                <tr>
                                    <th className="px-6 py-4 font-medium w-10"></th>
                                    <th className="px-6 py-4 font-medium">التاريخ</th>
                                    <th className="px-6 py-4 font-medium">النوع</th>
                                    <th className="px-6 py-4 font-medium">تفاصيل الجهة</th>
                                    <th className="px-6 py-4 font-medium">الإجمالي (شيكل)</th>
                                    <th className="px-6 py-4 font-medium">سعر الصرف</th>
                                    <th className="px-6 py-4 font-medium">مرفقات</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                                {projectTransactions.length === 0 && (
                                    <tr>
                                        <td colSpan={7} className="px-6 py-12 text-center text-slate-400">
                                            لا توجد حركات مالية مسجلة لهذا المشروع
                                        </td>
                                    </tr>
                                )}
                                {projectTransactions.map((t) => {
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
                                                            <span className="text-xs text-slate-400">من:</span>
                                                            <span className="font-medium">{t.sourceId}</span>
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
                                                <td className="px-6 py-4 font-bold text-slate-800 dark:text-white whitespace-nowrap">
                                                    {calculatedTotal.toLocaleString()} ₪
                                                </td>
                                                <td className="px-6 py-4">
                                                    {foreignCurrencies.length > 0 ? (
                                                        t.type === TransactionType.INCOME ? (
                                                            <div className="flex items-center gap-1 text-xs text-blue-600 bg-blue-50 dark:bg-blue-900/20 dark:text-blue-300 px-2 py-1 rounded w-fit whitespace-nowrap">
                                                                <History size={12} />
                                                                <span>متغير</span>
                                                            </div>
                                                        ) : (
                                                            <div className="flex flex-col gap-1">
                                                                <div className="flex items-center gap-1 text-xs text-slate-600 bg-slate-100 dark:bg-slate-700 dark:text-slate-300 px-2 py-1 rounded w-fit whitespace-nowrap">
                                                                    <History size={12} />
                                                                    <span>ثابت</span>
                                                                </div>
                                                                <div className="text-[10px] text-slate-500 space-y-0.5">
                                                                    {foreignCurrencies.map(curr => {
                                                                        const rate = t.exchangeRatesSnapshot?.[curr as CurrencyCode] || 0;
                                                                        return <span key={curr} className="block whitespace-nowrap">1 {curr} = {rate} ₪</span>
                                                                    })}
                                                                </div>
                                                            </div>
                                                        )
                                                    ) : <span className="text-slate-400 text-xs">-</span>}
                                                </td>
                                                <td className="px-6 py-4">
                                                    {t.attachments && t.attachments.length > 0 && (
                                                        <div className="flex items-center gap-2">
                                                            <span className="flex items-center gap-1 text-slate-400">
                                                                <Paperclip size={16} />
                                                                <span className="text-xs">({t.attachments.length})</span>
                                                            </span>
                                                            <button
                                                                onClick={() => openViewer(t.attachments || [])}
                                                                className="text-primary-500 hover:text-primary-700 p-1 hover:bg-primary-50 dark:hover:bg-primary-900/20 rounded transition-colors"
                                                            >
                                                                <Eye size={16} />
                                                            </button>
                                                        </div>
                                                    )}
                                                </td>
                                            </tr>
                                            {/* Expanded Details */}
                                            {isExpanded && (
                                                <tr className="bg-slate-50 dark:bg-slate-900/50">
                                                    <td colSpan={7} className="px-6 py-4">
                                                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                                                            {t.details.map((detail, idx) => {
                                                                const def = CURRENCY_DEFINITIONS[detail.currency];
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
                            </tbody>
                        </table>
                    </div>
                </div>
                {renderViewer()}
            </div>
        );
    }

    // --- Render: Main List View ---
    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold text-slate-800 dark:text-white">المشاريع</h1>
                <div className="flex gap-2">
                    <input
                        className="border p-2 rounded-lg dark:bg-dark-800 dark:border-slate-700 w-64 focus:ring-2 focus:ring-primary-500 outline-none transition-all"
                        placeholder="اسم المشروع الجديد"
                        value={newProject}
                        onChange={e => setNewProject(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
                    />
                    <button
                        onClick={handleAdd}
                        className="bg-primary-600 hover:bg-primary-700 active:scale-95 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-all font-bold"
                    >
                        <Plus size={18} /> إضافة
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {projects.length === 0 && (
                    <div className="col-span-full py-12 text-center text-slate-400 bg-slate-50 dark:bg-slate-800/50 rounded-xl border-dashed border-2 border-slate-200 dark:border-slate-700">
                        لا توجد مشاريع حالياً. قم بإضافة مشروع جديد للبدء.
                    </div>
                )}
                {projects.map(p => {
                    const txCount = store.getTransactions().filter(t => t.projectId === p.id).length;
                    return (
                        <div key={p.id} className="bg-white dark:bg-dark-800 p-6 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700 hover:shadow-md transition-shadow flex flex-col">
                            <div className="flex justify-between items-start mb-2">
                                <h3 className="font-bold text-lg text-slate-800 dark:text-white">{p.name}</h3>
                            </div>
                            <p className="text-sm text-slate-500 mb-4 flex items-center gap-1">
                                <span className="opacity-70">تاريخ الإنشاء:</span>
                                <span dir="ltr">{new Date(p.createdAt).toLocaleDateString('ar-EG')}</span>
                            </p>
                            <div className="mt-auto flex justify-between items-center text-sm pt-4 border-t dark:border-slate-700">
                                <div className="flex items-center gap-2">
                                    <span className="text-slate-400">الحركات:</span>
                                    <span className="font-bold bg-slate-100 dark:bg-slate-700 px-2 py-0.5 rounded text-slate-600 dark:text-slate-300">{txCount}</span>
                                </div>
                                <button
                                    onClick={() => setViewedProject(p)}
                                    className="flex items-center gap-1 text-primary-600 hover:text-primary-700 font-medium hover:underline"
                                >
                                    <Eye size={16} /> عرض التفاصيل
                                </button>
                            </div>
                        </div>
                    )
                })}
            </div>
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