import React, { useState, useEffect, useRef } from 'react';
import { useStore } from '../context/StoreContext';
import { PredictiveSearchBar } from './PredictiveSearchBar';
import { resolveStorefrontContainerClass } from '../utils/localization';
import {
  ShoppingCart,
  Heart,
  Moon,
  Sun,
  LayoutDashboard,
  Globe,
  SlidersHorizontal,
  ChevronDown,
  PackageCheck,
  Shield,
  LogOut,
  User as UserIcon,
  Gift
} from 'lucide-react';

export const Header: React.FC = () => {
  const {
    lang,
    setLang,
    t,
    theme,
    toggleThemeMode,
    cartCount,
    wishlist,
    user,
    logout,
    currentView,
    setCurrentView,
    categories,
    selectedCategory,
    setSelectedCategory,
    setIsAuthModalOpen,
    setAuthModalMode,
    storeSettings,
    activeOfferPopup,
    setIsOfferPopupOpen
  } = useStore();

  const [isCategoryMenuOpen, setIsCategoryMenuOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const categoryMenuRef = useRef<HTMLDivElement | null>(null);
  const userMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (categoryMenuRef.current && !categoryMenuRef.current.contains(target)) {
        setIsCategoryMenuOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(target)) {
        setIsUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const containerWidthClass = resolveStorefrontContainerClass(theme.layoutMode);

  return (
    <>
    <header className="min-[992px]:sticky min-[992px]:top-0 z-40 bg-white dark:bg-slate-900 min-[992px]:border-b border-slate-200 dark:border-slate-800 transition-colors">
      {/* Top micro bar for quick announcements & trust */}
      <div className="bg-slate-900 dark:bg-slate-950 text-slate-300 text-xs py-1.5 px-3 sm:px-6">
        <div className={`${containerWidthClass} mx-auto flex items-center justify-between gap-2 transition-all duration-200`}>
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <span className="text-emerald-400 font-medium truncate">
              {lang === 'bn' 
                ? (storeSettings?.topBarNoticeBn || '⚡ সারা বাংলাদেশে ফ্রি ডেলিভারি (৳২৫০০+ অর্ডারে)') 
                : (storeSettings?.topBarNoticeEn || '⚡ Free Delivery Nationwide over ৳2,500')}
            </span>
            <span className="hidden lg:inline text-slate-500 shrink-0">|</span>
            <span className="hidden lg:inline text-slate-400 truncate">
              {lang === 'bn'
                ? (storeSettings?.topBarSubNoticeBn || 'bKash, Nagad, Rocket, Upay, Bangla QR ও SSLCommerz সাপোর্টেড')
                : (storeSettings?.topBarSubNoticeEn || 'bKash, Nagad, Rocket, Upay, Bangla QR & SSLCommerz Supported')}
            </span>
          </div>

          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
            {/* Language Switcher */}
            <button
              onClick={() => setLang(lang === 'bn' ? 'en' : 'bn')}
              className="flex items-center gap-1.5 hover:text-white transition-colors cursor-pointer"
              title="Toggle Language"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{lang === 'bn' ? 'English' : 'বাংলা'}</span>
            </button>

            {/* Dark/Light Mode Switcher */}
            <button
              onClick={toggleThemeMode}
              className="flex items-center gap-1.5 hover:text-white transition-colors cursor-pointer"
              title="Toggle Day/Night Mode"
            >
              {theme.mode === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-400" />
                  <span className="hidden sm:inline">{t('ডে মোড', 'Day Mode')}</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-slate-300" />
                  <span className="hidden sm:inline">{t('নাইট মোড', 'Night Mode')}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Main Top Bar Contract: Brand — Search & Nav Links — Primary Actions */}
      <div className={`${containerWidthClass} mx-auto px-3 sm:px-6 py-3 flex items-center justify-between gap-2 sm:gap-4 lg:gap-6 transition-all duration-200`}>
        {/* Brand Zone */}
        <div className="flex items-center gap-2 sm:gap-3 lg:gap-4 shrink-0">
          <button
            onClick={() => {
              setCurrentView('store');
              setSelectedCategory(null);
            }}
            className="flex items-center gap-2 sm:gap-2.5 text-left cursor-pointer group"
          >
            {storeSettings?.logoUrl ? (
              <img
                src={storeSettings.logoUrl}
                alt="Logo"
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl object-cover shadow-sm group-hover:scale-105 transition-transform border border-slate-200 dark:border-slate-700"
              />
            ) : (
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold text-base sm:text-lg shadow-sm group-hover:scale-105 transition-transform">
                {lang === 'bn' ? 'আ' : 'A'}
              </div>
            )}
            <div>
              <span className="storefront-header-heading text-base sm:text-xl font-extrabold tracking-tight text-slate-900 dark:text-white block leading-none">
                {lang === 'bn' 
                  ? (storeSettings?.storeNameBn || 'আমারদোকান') 
                  : (storeSettings?.storeNameEn || 'AmarDokan')}
              </span>
              <span className="hidden sm:block text-[10px] text-slate-500 dark:text-slate-400 font-medium tracking-wider uppercase mt-0.5">
                {lang === 'bn' 
                  ? (storeSettings?.storeSloganBn || 'নেক্সট-জেন ই-কমার্স') 
                  : (storeSettings?.storeSloganEn || 'Next-Gen E-Commerce')}
              </span>
            </div>
          </button>

          {/* Category Dropdown Button */}
          <div ref={categoryMenuRef} className="relative hidden md:block">
            <button
              onClick={() => setIsCategoryMenuOpen(!isCategoryMenuOpen)}
              className="flex items-center gap-1.5 px-2.5 lg:px-3 py-2 text-xs font-semibold rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              <span>{t('ক্যাটাগরি', 'Categories')}</span>
              <ChevronDown className="w-3.5 h-3.5" />
            </button>

            {isCategoryMenuOpen && (
              <div className="absolute top-full left-0 mt-2 w-56 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-200 dark:border-slate-700 py-2 z-50">
                <button
                  onClick={() => {
                    setSelectedCategory(null);
                    setIsCategoryMenuOpen(false);
                  }}
                  className={`w-full text-left px-4 py-2 text-xs font-medium hover:bg-emerald-50 dark:hover:bg-slate-700 cursor-pointer ${
                    selectedCategory === null ? 'text-emerald-600 font-bold bg-emerald-50/50' : 'text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {t('সকল ক্যাটাগরি', 'All Categories')}
                </button>
                {categories.map(cat => (
                  <button
                    key={cat.id}
                    onClick={() => {
                      setSelectedCategory(cat.id);
                      setIsCategoryMenuOpen(false);
                      setCurrentView('store');
                    }}
                    className={`w-full text-left px-4 py-2 text-xs font-medium hover:bg-emerald-50 dark:hover:bg-slate-700 cursor-pointer flex justify-between items-center ${
                      selectedCategory === cat.id ? 'text-emerald-600 font-bold bg-emerald-50/50' : 'text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    <span>{cat.name[lang]}</span>
                    <span className="text-[10px] text-slate-400">{cat.itemCount}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Central Predictive Search Bar (Desktop >= 992px) */}
        <div className="flex-1 max-w-xl mx-auto relative hidden min-[992px]:block">
          <PredictiveSearchBar variant="desktop" />
        </div>

        {/* Right Zone: Primary Nav Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 lg:gap-3 shrink-0">
          {/* User Account / Profile Dropdown */}
          {user ? (
            <div ref={userMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                aria-expanded={isUserMenuOpen}
                aria-label="User Profile Menu"
                className="flex items-center gap-1.5 p-1 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                title="User Profile Menu"
              >
                <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold text-xs shadow-xs">
                  {user.displayName ? user.displayName.charAt(0).toUpperCase() : 'U'}
                </div>
                <div className="hidden md:flex flex-col text-left">
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 leading-tight truncate max-w-[120px]">
                    {user.displayName}
                  </span>
                  {user.role === 'admin' && (
                    <span className="text-[10px] font-bold uppercase leading-none text-emerald-600 dark:text-emerald-400">
                      Admin
                    </span>
                  )}
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
              </button>

              {isUserMenuOpen && (
                <div className="absolute right-0 top-full mt-2 w-64 bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 py-3 z-50 animate-in fade-in zoom-in-95 duration-150">
                  <div className="px-4 pb-3 border-b border-slate-100 dark:border-slate-700/80">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {user.displayName}
                      </span>
                      {user.role === 'admin' && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                          Admin
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
                    {user.phone && <p className="text-[11px] text-slate-400 mt-0.5">📞 {user.phone}</p>}
                  </div>

                  <div className="py-1">
                    <button
                      type="button"
                      onClick={() => {
                        setCurrentView('orders');
                        setIsUserMenuOpen(false);
                      }}
                      className="w-full text-left px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/60 flex items-center gap-2.5 cursor-pointer"
                    >
                      <PackageCheck className="w-4 h-4 text-emerald-600" />
                      <span>{t('আমার অর্ডারসমূহ', 'My Orders')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setCurrentView('wishlist');
                        setIsUserMenuOpen(false);
                      }}
                      className="w-full text-left px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/60 flex items-center justify-between cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5">
                        <Heart className={`w-4 h-4 ${wishlist.length > 0 ? 'fill-rose-500 text-rose-500' : 'text-rose-500'}`} />
                        <span>{t('পছন্দের তালিকা', 'Wishlist')}</span>
                      </span>
                      {wishlist.length > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950/70 text-rose-600 dark:text-rose-300 text-[10px] font-bold">
                          {wishlist.length}
                        </span>
                      )}
                    </button>

                    {user.role === 'admin' && (
                      <button
                        type="button"
                        onClick={() => {
                          setCurrentView('admin');
                          setIsUserMenuOpen(false);
                        }}
                        className="w-full text-left px-4 py-2 text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-slate-700/60 flex items-center gap-2.5 cursor-pointer font-bold"
                      >
                        <Shield className="w-4 h-4 text-emerald-600" />
                        <span>{t('অ্যাডমিন ড্যাশবোর্ড', 'Admin Dashboard')}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        logout();
                        setIsUserMenuOpen(false);
                      }}
                      className="w-full text-left px-4 py-2 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-slate-700/60 flex items-center gap-2.5 cursor-pointer"
                    >
                      <LogOut className="w-4 h-4 text-rose-500" />
                      <span>{t('লগআউট', 'Sign Out')}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                setAuthModalMode('login');
                setIsAuthModalOpen(true);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900 transition-colors cursor-pointer"
              title="Sign in or Register"
            >
              <UserIcon className="w-3.5 h-3.5 text-emerald-600" />
              <span>{t('লগইন / সাইন আপ', 'Sign In')}</span>
            </button>
          )}

          {/* Wishlist (Desktop > 1024px only; tablet <= 1024px and mobile move into User Profile sub-menu) */}
          <button
            type="button"
            onClick={() => setCurrentView(currentView === 'wishlist' ? 'store' : 'wishlist')}
            className={`hidden min-[1025px]:inline-flex relative p-2 transition-colors cursor-pointer rounded-lg ${
              currentView === 'wishlist'
                ? 'text-rose-500 bg-rose-50 dark:bg-rose-950/40'
                : 'text-slate-600 dark:text-slate-300 hover:text-rose-500'
            }`}
            title="Wishlist"
            aria-label="Wishlist"
          >
            <Heart className={`w-5 h-5 ${wishlist.length > 0 ? 'fill-rose-500 text-rose-500' : ''}`} />
            {wishlist.length > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                {wishlist.length}
              </span>
            )}
          </button>

          {/* Active Promotional Offer Quick Re-open */}
          {activeOfferPopup && (
            <button
              type="button"
              data-testid="header-offer-btn"
              onClick={() => setIsOfferPopupOpen(true)}
              className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-300/80 dark:border-amber-700 text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/60 text-xs font-bold transition-colors cursor-pointer"
              title={t('চলমান অফার দেখুন', 'View Active Offer')}
            >
              <Gift className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span className="hidden lg:inline">{t('অফার', 'Offers')}</span>
            </button>
          )}

          {/* Cart Trigger */}
          <button
            onClick={() => setCurrentView('cart')}
            className="storefront-btn-primary flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-sm transition-all cursor-pointer hover:shadow-emerald-600/20"
          >
            <div className="relative">
              <ShoppingCart className="w-4 h-4" />
              {cartCount > 0 && (
                <span className="absolute -top-2 -right-2.5 bg-amber-400 text-slate-950 text-[10px] font-extrabold w-4 h-4 rounded-full flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </div>
            <span className="hidden sm:inline whitespace-nowrap">{t('কার্ট', 'Cart')}</span>
          </button>
        </div>
      </div>
    </header>

    {/* Mobile & Tablet (<= 991px) Separate Sticky Predictive Search Section */}
    <div
      data-testid="sticky-search-bar"
      className="min-[992px]:hidden sticky top-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-3 sm:px-6 py-2.5 shadow-xs transition-colors"
    >
      <div className={`${containerWidthClass} mx-auto transition-all duration-200`}>
        <PredictiveSearchBar variant="mobile" />
      </div>
    </div>
    </>
  );
};
