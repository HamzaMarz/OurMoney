import React, { useState, useEffect, createContext, useContext, useCallback } from 'react';
import { HashRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Dashboard } from './pages/Dashboard';
import { Currencies } from './pages/Currencies';
import { Transactions } from './pages/Transactions';
import { Projects } from './pages/Projects';
import { Reports } from './pages/Reports';
import { ExchangeRatesPage } from './pages/ExchangeRates';
import { Settings } from './pages/Settings';
import { Login } from './pages/Login';
import { store } from './store';
import { X, CheckCircle, AlertCircle, Info, AlertTriangle, Loader2 } from 'lucide-react';

// --- Types ---
type ToastType = 'success' | 'error' | 'info';
interface Toast {
  id: string;
  message: string;
  type: ToastType;
}

interface ConfirmModalState {
  isOpen: boolean;
  message: string;
  onConfirm: () => void;
}

// --- Contexts ---
export const AppContext = createContext({
  isDark: false,
  toggleTheme: () => {},
  lang: 'ar',
  toggleLang: () => {},
  isAuthenticated: false,
  login: (u: any) => {},
  logout: () => {},
  user: null as any,
  showToast: (message: string, type?: ToastType) => {},
  confirmAction: (message: string, onConfirm: () => void) => {}
});

// --- Auth Guard ---
const ProtectedRoute = ({ children }: React.PropsWithChildren) => {
  const { isAuthenticated } = useContext(AppContext);
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  return <>{children}</>;
};

export default function App() {
  const [isDark, setIsDark] = useState(localStorage.getItem('ak_theme') === 'dark');
  const [lang, setLang] = useState(localStorage.getItem('ak_lang') || 'ar');
  const [user, setUser] = useState<any>(localStorage.getItem('ak_user') ? JSON.parse(localStorage.getItem('ak_user')!) : null);
  const [isAuthenticated, setIsAuthenticated] = useState(!!localStorage.getItem('ak_user'));
  const [isLoading, setIsLoading] = useState(true);
  const [isServerOffline, setIsServerOffline] = useState(false);
  
  // Toast State
  const [toasts, setToasts] = useState<Toast[]>([]);
  
  // Confirm Modal State
  const [confirmModal, setConfirmModal] = useState<ConfirmModalState>({
    isOpen: false,
    message: '',
    onConfirm: () => {}
  });

  // Initialize Data from Backend
  useEffect(() => {
    const initData = async () => {
      const success = await store.init();
      if (!success) {
        setIsServerOffline(true);
        showToast('تعذر الاتصال بالخادم، يرجى التأكد من تشغيل backend', 'error');
      }
      setIsLoading(false);
    };
    initData();
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
      localStorage.setItem('ak_theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('ak_theme', 'light');
    }
  }, [isDark]);

  useEffect(() => {
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
    localStorage.setItem('ak_lang', lang);
  }, [lang]);

  const toggleTheme = () => setIsDark(!isDark);
  const toggleLang = () => setLang(lang === 'ar' ? 'en' : 'ar');
  
  const login = (userData: any) => {
    localStorage.setItem('ak_user', JSON.stringify(userData));
    setUser(userData);
    setIsAuthenticated(true);
  };
  
  const logout = () => {
    localStorage.removeItem('ak_user');
    setUser(null);
    setIsAuthenticated(false);
  };

  // --- Notification Logic ---
  const showToast = useCallback((message: string, type: ToastType = 'info') => {
    const id = crypto.randomUUID();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  }, []);

  const removeToast = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  const confirmAction = useCallback((message: string, onConfirm: () => void) => {
    setConfirmModal({
      isOpen: true,
      message,
      onConfirm: () => {
        onConfirm();
        setConfirmModal(prev => ({ ...prev, isOpen: false }));
      }
    });
  }, []);

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-dark-900 text-slate-600 dark:text-slate-300 gap-4">
        <Loader2 className="animate-spin text-primary-500" size={48} />
        <p className="text-lg font-medium">جاري الاتصال بالخادم...</p>
      </div>
    );
  }

  if (isServerOffline && isAuthenticated) {
    // Optional: Allow usage anyway or show blocking error. 
    // Here we show a warning toast in the main app, but if it failed completely we might want to block.
    // For now, we proceed to render the app, but data might be empty.
  }

  return (
    <AppContext.Provider value={{ isDark, toggleTheme, lang, toggleLang, isAuthenticated, login, logout, user, showToast, confirmAction }}>
      <HashRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          
          <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
            <Route index element={<Dashboard />} />
            <Route path="currencies" element={<Currencies />} />
            <Route path="transactions" element={<Transactions />} />
            <Route path="projects" element={<Projects />} />
            <Route path="reports" element={<Reports />} />
            <Route path="rates" element={<ExchangeRatesPage />} />
            <Route path="settings" element={<Settings />} />
          </Route>
        </Routes>
      </HashRouter>

      {/* --- Toast Container --- */}
      <div className="fixed bottom-4 left-4 z-[9999] flex flex-col gap-2 pointer-events-none">
        {toasts.map(toast => (
          <div 
            key={toast.id} 
            className={`
              pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-xl shadow-lg border animate-in slide-in-from-bottom-5 fade-in duration-300
              ${toast.type === 'success' ? 'bg-white dark:bg-dark-800 border-green-500 text-green-700 dark:text-green-400' : ''}
              ${toast.type === 'error' ? 'bg-white dark:bg-dark-800 border-red-500 text-red-700 dark:text-red-400' : ''}
              ${toast.type === 'info' ? 'bg-white dark:bg-dark-800 border-blue-500 text-blue-700 dark:text-blue-400' : ''}
            `}
          >
            {toast.type === 'success' && <CheckCircle size={20} />}
            {toast.type === 'error' && <AlertCircle size={20} />}
            {toast.type === 'info' && <Info size={20} />}
            <span className="font-medium text-sm text-slate-800 dark:text-white">{toast.message}</span>
            <button onClick={() => removeToast(toast.id)} className="opacity-50 hover:opacity-100">
              <X size={16} />
            </button>
          </div>
        ))}
      </div>

      {/* --- Custom Confirm Modal --- */}
      {confirmModal.isOpen && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-dark-800 p-6 rounded-2xl shadow-2xl max-w-sm w-full border border-slate-100 dark:border-slate-700 scale-100 animate-in zoom-in-95 duration-200">
            <div className="flex flex-col items-center text-center mb-6">
              <div className="w-16 h-16 bg-yellow-50 dark:bg-yellow-900/20 text-yellow-600 rounded-full flex items-center justify-center mb-4">
                <AlertTriangle size={32} />
              </div>
              <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-2">تأكيد الإجراء</h3>
              <p className="text-slate-500 dark:text-slate-400">{confirmModal.message}</p>
            </div>
            <div className="flex gap-3">
              <button 
                onClick={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
                className="flex-1 px-4 py-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
              >
                إلغاء
              </button>
              <button 
                onClick={confirmModal.onConfirm}
                className="flex-1 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold shadow-lg shadow-red-500/30 transition-colors"
              >
                تأكيد
              </button>
            </div>
          </div>
        </div>
      )}
    </AppContext.Provider>
  );
}