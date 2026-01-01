import React, { useContext, useEffect, useState } from 'react';
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { AppContext } from '../App';
import { store } from '../store';
import {
  LayoutDashboard, Coins, ArrowRightLeft, Briefcase,
  FileBarChart, DollarSign, Settings as SettingsIcon,
  LogOut, Sun, Moon, Languages, Menu, X, User
} from 'lucide-react';

export const Layout = () => {
  const { isDark, toggleTheme, lang, toggleLang, logout, user } = useContext(AppContext);
  const [appName, setAppName] = useState('OurMoney');
  const [appIcon, setAppIcon] = useState('💰');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const settings = store.getSettings();
    setAppName(settings.appName);
    setAppIcon(settings.appIcon);
  }, [location]); // Re-fetch on nav in case settings changed

  const navItems = [
    { to: '/', icon: <LayoutDashboard size={20} />, labelAr: 'الرئيسية', labelEn: 'Dashboard' },
    { to: '/currencies', icon: <Coins size={20} />, labelAr: 'العملات', labelEn: 'Currencies' },
    { to: '/transactions', icon: <ArrowRightLeft size={20} />, labelAr: 'الحركات', labelEn: 'Transactions' },
    { to: '/projects', icon: <Briefcase size={20} />, labelAr: 'المشاريع', labelEn: 'Projects' },
    { to: '/reports', icon: <FileBarChart size={20} />, labelAr: 'التقارير', labelEn: 'Reports' },
    { to: '/rates', icon: <DollarSign size={20} />, labelAr: 'أسعار الصرف', labelEn: 'Exchange Rates' },
    { to: '/settings', icon: <SettingsIcon size={20} />, labelAr: 'الإعدادات', labelEn: 'Settings' },
  ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isImage = (str: string) => str.startsWith('data:image') || str.startsWith('http');

  const Sidebar = ({ mobile = false }) => (
    <div className={`${mobile ? 'fixed inset-0 z-50 bg-slate-900/50 flex' : 'hidden md:flex'} md:w-64 flex-col bg-white dark:bg-dark-800 border-r dark:border-slate-700 transition-colors`}>
      {mobile && <div className="absolute top-4 left-4 text-white" onClick={() => setMobileMenuOpen(false)}><X /></div>}

      <div className={`p-6 flex items-center gap-3 ${mobile ? 'bg-white dark:bg-dark-800 w-64 h-full shadow-xl' : 'h-full'}`}>
        <div className="flex flex-col h-full w-full">
          {/* Logo */}
          <div className="flex items-center gap-3 mb-10 px-2">
            <div className="w-10 h-10 flex-shrink-0 flex items-center justify-center">
              {isImage(appIcon) ? (
                <img src={appIcon} alt="Logo" className="w-full h-full object-contain rounded-lg" />
              ) : (
                <span className="text-3xl leading-none">{appIcon}</span>
              )}
            </div>
            <h1 className="text-xl font-bold text-slate-800 dark:text-white truncate" title={appName}>{appName}</h1>
          </div>

          {/* Nav */}
          <nav className="flex-1 space-y-1">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${isActive
                    ? 'bg-primary-500 text-white shadow-lg shadow-primary-500/30'
                    : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'
                  }`
                }
              >
                {item.icon}
                <span className="font-medium">{lang === 'ar' ? item.labelAr : item.labelEn}</span>
              </NavLink>
            ))}
          </nav>

          {/* User Profile */}
          <div className="mt-auto pt-6 border-t dark:border-slate-700">
            <div className="flex items-center gap-3 px-2 mb-4">
              <div className="w-10 h-10 rounded-full bg-slate-200 dark:bg-slate-600 flex items-center justify-center">
                <User size={20} />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-700 dark:text-slate-200">Admin User</p>
                <p className="text-xs text-slate-400">admin@ourmoney.com</p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 w-full px-4 py-2 rounded-lg transition-colors"
            >
              <LogOut size={18} />
              <span>{lang === 'ar' ? 'تسجيل الخروج' : 'Logout'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar Desktop */}
      <div className="hidden md:block w-64 flex-shrink-0">
        <Sidebar />
      </div>

      {/* Mobile Sidebar */}
      {mobileMenuOpen && <Sidebar mobile />}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 bg-slate-50 dark:bg-dark-900 overflow-hidden">
        {/* Header */}
        <header className="h-16 bg-white dark:bg-dark-800 border-b dark:border-slate-700 flex items-center justify-between px-4 md:px-8 shadow-sm z-10">
          <div className="flex items-center gap-4">
            <button className="md:hidden text-slate-500" onClick={() => setMobileMenuOpen(true)}>
              <Menu />
            </button>
            <h2 className="text-lg font-semibold text-slate-700 dark:text-slate-200 hidden md:block">
              {navItems.find(i => i.to === location.pathname)?.labelAr || 'الصفحة الرئيسية'}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button onClick={toggleLang} className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300" title="Change Language">
              <Languages size={20} />
            </button>
            <button onClick={toggleTheme} className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-700 text-primary-500" title="Toggle Theme">
              {isDark ? <Sun size={20} /> : <Moon size={20} />}
            </button>
          </div>
        </header>

        {/* Content Body */}
        <main className="flex-1 overflow-y-auto p-4 md:p-8 relative">
          <Outlet />

          <footer className="mt-8 pt-6 border-t dark:border-slate-700 text-center text-slate-400 text-sm pb-4">
            <p>تم تصميمه بواسطة Eng. Hamza Marzouq</p>
          </footer>
        </main>
      </div>
    </div>
  );
};