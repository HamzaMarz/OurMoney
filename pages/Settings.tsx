import React, { useState, useContext, useRef } from 'react';
import { store } from '../store';
import { AppContext } from '../App';
import { Save, Upload, X, Image as ImageIcon, Download } from 'lucide-react';

export const Settings = () => {
    const { showToast } = useContext(AppContext);
    const [settings, setSettings] = useState(store.getSettings());
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleSave = () => {
        store.saveSettings(settings);
        showToast('تم حفظ الإعدادات بنجاح', 'success');
    };

    const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            // Check file size (limit to ~1MB for localStorage safety)
            if (file.size > 1024 * 1024) {
                showToast('حجم الصورة كبير جداً، يرجى اختيار صورة أصغر من 1 ميجابايت', 'error');
                return;
            }

            const reader = new FileReader();
            reader.onloadend = () => {
                setSettings({ ...settings, appIcon: reader.result as string });
            };
            reader.readAsDataURL(file);
        }
    };

    const handleRemoveLogo = () => {
        setSettings({ ...settings, appIcon: '💰' }); // Reset to default emoji
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    const ListEditor = ({ title, list, onChange }: { title: string, list: string[], onChange: (l: string[]) => void }) => {
        const [newItem, setNewItem] = useState('');
        const add = () => { if (newItem) { onChange([...list, newItem]); setNewItem(''); } };
        const remove = (idx: number) => { onChange(list.filter((_, i) => i !== idx)); };

        return (
            <div className="mb-6">
                <label className="block text-sm font-bold mb-2">{title}</label>
                <div className="flex gap-2 mb-2">
                    <input
                        className="flex-1 p-2 border rounded dark:bg-dark-900 dark:border-slate-700"
                        value={newItem}
                        onChange={e => setNewItem(e.target.value)}
                        placeholder="إضافة جديد..."
                    />
                    <button onClick={add} className="bg-slate-200 dark:bg-slate-700 px-4 rounded">إضافة</button>
                </div>
                <div className="flex flex-wrap gap-2">
                    {list.map((item, i) => (
                        <span key={i} className="bg-slate-100 dark:bg-slate-700 px-3 py-1 rounded-full text-sm flex items-center gap-2">
                            {item}
                            <button onClick={() => remove(i)} className="text-red-500 hover:text-red-700">×</button>
                        </span>
                    ))}
                </div>
            </div>
        )
    }

    const isImage = settings.appIcon.startsWith('data:image') || settings.appIcon.startsWith('http');

    return (
        <div className="max-w-2xl mx-auto">
            <h1 className="text-2xl font-bold mb-6 text-slate-800 dark:text-white">إعدادات النظام</h1>

            <div className="bg-white dark:bg-dark-800 p-8 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700">

                <div className="grid grid-cols-1 gap-6 mb-6">
                    <div>
                        <label className="block text-sm font-bold mb-2">اسم الموقع / المؤسسة</label>
                        <input
                            className="w-full p-3 border rounded-xl dark:bg-dark-900 dark:border-slate-700"
                            value={settings.appName}
                            onChange={e => setSettings({ ...settings, appName: e.target.value })}
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-bold mb-2">شعار المؤسسة (Logo)</label>
                        <div className="flex items-start gap-4 p-4 border rounded-xl dark:border-slate-700 bg-slate-50 dark:bg-dark-900/50">
                            <div className="w-20 h-20 bg-white dark:bg-dark-800 rounded-lg shadow-sm border dark:border-slate-700 flex items-center justify-center overflow-hidden">
                                {isImage ? (
                                    <img src={settings.appIcon} alt="Logo" className="w-full h-full object-contain" />
                                ) : (
                                    <span className="text-4xl">{settings.appIcon}</span>
                                )}
                            </div>

                            <div className="flex-1">
                                <input
                                    type="file"
                                    ref={fileInputRef}
                                    accept="image/*"
                                    className="hidden"
                                    onChange={handleLogoUpload}
                                />
                                <div className="flex gap-2">
                                    <button
                                        onClick={() => fileInputRef.current?.click()}
                                        className="flex items-center gap-2 bg-white dark:bg-dark-800 border dark:border-slate-600 px-4 py-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors text-sm font-medium"
                                    >
                                        <Upload size={16} />
                                        <span>رفع شعار جديد</span>
                                    </button>
                                    {isImage && (
                                        <button
                                            onClick={handleRemoveLogo}
                                            className="flex items-center gap-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 px-4 py-2 rounded-lg transition-colors text-sm"
                                        >
                                            <X size={16} />
                                            <span>إزالة</span>
                                        </button>
                                    )}
                                </div>
                                <p className="text-xs text-slate-400 mt-2">يفضل استخدام صور مربعة أو شفافة (PNG) بحجم صغير.</p>
                            </div>
                        </div>
                    </div>
                </div>

                <ListEditor
                    title="مصادر الدخل"
                    list={settings.incomeSources}
                    onChange={l => setSettings({ ...settings, incomeSources: l })}
                />

                <ListEditor
                    title="مصادر الصرف"
                    list={settings.expenseSources}
                    onChange={l => setSettings({ ...settings, expenseSources: l })}
                />

                <ListEditor
                    title="جهات الاستلام"
                    list={settings.recipients}
                    onChange={l => setSettings({ ...settings, recipients: l })}
                />

                <button
                    onClick={handleSave}
                    className="mt-4 w-full bg-primary-600 hover:bg-primary-700 text-white py-3 rounded-xl font-bold flex justify-center items-center gap-2"
                >
                    <Save size={20} />
                    حفظ الإعدادات
                </button>
            </div>

            {/* Backup & Restore */}
            <div className="bg-white dark:bg-dark-800 p-8 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 mt-8">
                <h3 className="font-bold text-lg mb-4 text-slate-800 dark:text-white">النسخ الاحتياطي واستعادة البيانات</h3>
                <p className="text-slate-500 text-sm mb-6">
                    يمكنك تصدير نسخة كاملة من النظام (تشمل البيانات والصور والمرفقات) كملف ZIP واحد، واستعادته في أي وقت (مثلاً عند الانتقال لهاتف آخر أو للكمبيوتر).
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <button
                        onClick={() => {
                            showToast('جاري تحضير النسخة الاحتياطية...', 'info');
                            store.createBackup().then(() => showToast('تم تنزيل النسخة الاحتياطية', 'success')).catch(e => showToast('فشل التصدير', 'error'));
                        }}
                        className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-primary-200 dark:border-primary-900/50 rounded-xl bg-primary-50 dark:bg-primary-900/10 hover:bg-primary-100 dark:hover:bg-primary-900/20 transition-colors text-primary-700 dark:text-primary-300 gap-3"
                    >
                        <Download size={32} />
                        <span className="font-bold">تصدير نسخة كاملة (ZIP)</span>
                    </button>

                    <label className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors cursor-pointer text-slate-600 dark:text-slate-400 gap-3">
                        <Upload size={32} />
                        <span className="font-bold">استعادة نسخة احتياطية</span>
                        <input
                            type="file"
                            accept=".zip"
                            className="hidden"
                            onClick={(e) => (e.currentTarget.value = '')} // Reset value to allow re-uploading same file
                            onChange={async (e) => {
                                if (e.target.files?.[0]) {
                                    if (confirm('سيتم استبدال جميع البيانات الحالية بالبيانات الموجودة في النسخة الاحتياطية. هل أنت متأكد؟')) {
                                        showToast('جاري استعادة البيانات...', 'info');
                                        try {
                                            await store.restoreBackup(e.target.files[0]);
                                            showToast('تمت الاستعادة بنجاح! سيتم تحديث الصفحة...', 'success');
                                            setTimeout(() => window.location.reload(), 1500);
                                        } catch (err) {
                                            console.error(err);
                                            showToast('فشل الاستعادة. تأكد من صحة الملف.', 'error');
                                        }
                                    }
                                }
                            }}
                        />
                    </label>
                </div>
            </div>
        </div>
    );
};