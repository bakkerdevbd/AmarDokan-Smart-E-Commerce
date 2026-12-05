import React, { useState, useEffect, useRef } from 'react';
import { useStore } from '../context/StoreContext';
import {
  Home,
  LayoutGrid,
  Heart,
  ShoppingBag,
  PackageCheck,
  User,
  LogIn,
  Shield,
  LogOut,
  ChevronUp,
  Check
} from 'lucide-react';

export const MobileBottomNav: React.FC = () => {
  const {
    currentView,
    setCurrentView,
    cartCount,
    wishlist,
    user,
    logout,
    categories,
    selectedCategory,
    setSelectedCategory,
    setSearchQuery,
    setIsAuthModalOpen,
    setAuthModalMode,
    lang,
    t
  } = useStore();

  const [isCategoryMenuOpen, setIsCategoryMenuOpen] = useState(false);
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false);
  const footerNavRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (footerNavRef.current && !footerNavRef.current.contains(e.target as Node)) {
        setIsCategoryMenuOpen(false);
        setIsAccountMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleAccountClick = () => {
    setIsCategoryMenuOpen(false);
    if (!user) {
      setAuthModalMode('login');
      setIsAuthModalOpen(true);
    } else {
      setIsAccountMenuOpen(prev => !prev);
    }
  };

  const handleSelectCategory = (catId: string | null) => {
    setSelectedCategory(catId);
    setSearchQuery('');
    setCurrentView('store');
    setIsCategoryMenuOpen(false);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <nav
      ref={footerNavRef}
      aria-label={t('নিচের নেভিগেশন', 'Footer navigation')}
      className="min-[992px]:hidden fixed bottom-0 inset-x-0 z-50 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 px-2 py-1 shadow-2xl safe-area-bottom"
    >
      {/* Categories Sub-Menu Popover for <= 991px */}
      {isCategoryMenuOpen && (
        <div
          data-testid="footer-categories-submenu"
          className="absolute bottom-full left-3 right-3 sm:left-1/2 sm:-translate-x-1/2 sm:right-auto sm:w-72 mb-2 bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 py-2.5 z-50 max-h-72 overflow-y-auto"
        >
          <div className="px-4 pb-2 border-b border-slate-100 dark:border-slate-700/80 flex items-center justify-between">
            <span className="text-xs font-extrabold text-slate-900 dark:text-white">
              {t('সকল ক্যাটাগরি', 'All Categories')}
            </span>
            <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
              {categories.length} {t('টি ক্যাটাগরি', 'categories')}
            </span>
          </div>

          <div className="py-1">
            <button
              type="button"
              onClick={() => handleSelectCategory(null)}
              className={`w-full text-left px-4 py-2 text-xs flex items-center justify-between cursor-pointer hover:bg-emerald-50 dark:hover:bg-slate-700/60 ${
                selectedCategory === null && currentView === 'store'
                  ? 'text-emerald-600 dark:text-emerald-400 font-bold bg-emerald-50/60 dark:bg-emerald-950/30'
                  : 'text-slate-700 dark:text-slate-200 font-medium'
              }`}
            >
              <span>{t('সকল ক্যাটাগরি (সব পণ্য)', 'All Categories')}</span>
              {selectedCategory === null && currentView === 'store' && (
                <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              )}
            </button>

            {categories.map(cat => {
              const isSelected = selectedCategory === cat.id && currentView === 'store';
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleSelectCategory(cat.id)}
                  className={`w-full text-left px-4 py-2 text-xs flex items-center justify-between cursor-pointer hover:bg-emerald-50 dark:hover:bg-slate-700/60 ${
                    isSelected
                      ? 'text-emerald-600 dark:text-emerald-400 font-bold bg-emerald-50/60 dark:bg-emerald-950/30'
                      : 'text-slate-700 dark:text-slate-200 font-medium'
                  }`}
                >
                  <span className="truncate pr-2">{cat.name[lang]}</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-300 font-semibold shrink-0 tabular-nums">
                    {cat.itemCount}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Account Sub-Menu Popover for <= 991px (My Orders & Wishlist inside Account) */}
      {user && isAccountMenuOpen && (
        <div
          data-testid="footer-account-submenu"
          className="absolute bottom-full right-3 mb-2 w-60 bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 py-2.5 z-50"
        >
          <div className="px-4 pb-2.5 border-b border-slate-100 dark:border-slate-700/80">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                {user.displayName}
              </span>
              {user.role === 'admin' && (
                <span className="text-[10px] px-2 py-0.5 rounded-full font-bold uppercase bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 shrink-0">
                  Admin
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
          </div>

          <div className="py-1">
            <button
              type="button"
              onClick={() => {
                setCurrentView('orders');
                setIsAccountMenuOpen(false);
              }}
              className={`w-full text-left px-4 py-2 text-xs font-medium flex items-center gap-2.5 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700/60 ${
                currentView === 'orders'
                  ? 'text-emerald-600 dark:text-emerald-400 font-bold'
                  : 'text-slate-700 dark:text-slate-200'
              }`}
            >
              <PackageCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{t('আমার অর্ডারসমূহ', 'My Orders')}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setCurrentView('wishlist');
                setIsAccountMenuOpen(false);
              }}
              className={`w-full text-left px-4 py-2 text-xs font-medium flex items-center justify-between cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700/60 ${
                currentView === 'wishlist'
                  ? 'text-rose-600 dark:text-rose-400 font-bold'
                  : 'text-slate-700 dark:text-slate-200'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Heart className={`w-4 h-4 shrink-0 ${wishlist.length > 0 ? 'fill-rose-500 text-rose-500' : 'text-rose-500'}`} />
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
                  setIsAccountMenuOpen(false);
                }}
                className="w-full text-left px-4 py-2 text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-slate-700/60 flex items-center gap-2.5 cursor-pointer"
              >
                <Shield className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{t('অ্যাডমিন ড্যাশবোর্ড', 'Admin Dashboard')}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                logout();
                setIsAccountMenuOpen(false);
              }}
              className="w-full text-left px-4 py-2 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-slate-700/60 flex items-center gap-2.5 cursor-pointer"
            >
              <LogOut className="w-4 h-4 text-rose-500 shrink-0" />
              <span>{t('লগআউট', 'Sign Out')}</span>
            </button>
          </div>
        </div>
      )}

      {/* Exact Tab Order: 1. Home, 2. Categories, 3. Account, 4. Cart */}
      <div className="grid grid-cols-4 items-center max-w-lg mx-auto">
        {/* 1. Home */}
        <button
          type="button"
          onClick={() => {
            setSelectedCategory(null);
            setCurrentView('store');
            setIsCategoryMenuOpen(false);
            setIsAccountMenuOpen(false);
          }}
          className={`flex flex-col items-center justify-center py-1.5 transition-colors cursor-pointer ${
            currentView === 'store' && selectedCategory === null && !isCategoryMenuOpen
              ? 'text-emerald-600 dark:text-emerald-400 font-bold'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Home className="w-5 h-5 mb-0.5" />
          <span className="text-[10px] leading-tight">{t('হোম', 'Home')}</span>
        </button>

        {/* 2. Categories (All Categories menu & filtered catalog view) */}
        <button
          type="button"
          onClick={() => {
            setIsAccountMenuOpen(false);
            setIsCategoryMenuOpen(prev => !prev);
          }}
          aria-expanded={isCategoryMenuOpen}
          aria-label={t('ক্যাটাগরি', 'Categories')}
          className={`flex flex-col items-center justify-center py-1.5 transition-colors cursor-pointer ${
            isCategoryMenuOpen || (currentView === 'store' && selectedCategory !== null)
              ? 'text-emerald-600 dark:text-emerald-400 font-bold'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <LayoutGrid className="w-5 h-5 mb-0.5" />
          <span className="text-[10px] leading-tight flex items-center gap-0.5">
            <span>{t('ক্যাটাগরি', 'Categories')}</span>
            <ChevronUp className={`w-3 h-3 transition-transform ${isCategoryMenuOpen ? 'rotate-180' : ''}`} />
          </span>
        </button>

        {/* 3. Account / Login (holds My Orders & Wishlist sub-menu) */}
        <button
          type="button"
          onClick={handleAccountClick}
          aria-expanded={user ? isAccountMenuOpen : undefined}
          aria-label={user ? t('অ্যাকাউন্ট', 'Account') : t('লগইন', 'Account')}
          className={`flex flex-col items-center justify-center py-1.5 transition-colors cursor-pointer ${
            currentView === 'orders' || currentView === 'wishlist' || isAccountMenuOpen
              ? 'text-emerald-600 dark:text-emerald-400 font-bold'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <div className="relative flex items-center justify-center">
            {user ? (
              user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName}
                  className="w-5 h-5 rounded-full object-cover mb-0.5 border border-emerald-500"
                />
              ) : (
                <User className="w-5 h-5 mb-0.5 text-emerald-600" />
              )
            ) : (
              <LogIn className="w-5 h-5 mb-0.5 text-slate-400" />
            )}
            {user && wishlist.length > 0 && (
              <span className="absolute -top-1 -right-2 bg-rose-500 text-white text-[8px] font-black w-3.5 h-3.5 rounded-full flex items-center justify-center">
                {wishlist.length}
              </span>
            )}
          </div>
          <span className="text-[10px] leading-tight truncate max-w-[68px] flex items-center gap-0.5">
            <span>{user ? t('অ্যাকাউন্ট', 'Account') : t('লগইন', 'Login')}</span>
            {user && <ChevronUp className={`w-3 h-3 transition-transform ${isAccountMenuOpen ? 'rotate-180' : ''}`} />}
          </span>
        </button>

        {/* 4. Cart */}
        <button
          type="button"
          onClick={() => {
            setCurrentView('cart');
            setIsCategoryMenuOpen(false);
            setIsAccountMenuOpen(false);
          }}
          className={`flex flex-col items-center justify-center py-1.5 relative transition-colors cursor-pointer ${
            currentView === 'cart'
              ? 'text-emerald-600 dark:text-emerald-400 font-bold'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <div className="relative">
            <ShoppingBag className="w-5 h-5 mb-0.5" />
            {cartCount > 0 && (
              <span className="absolute -top-1.5 -right-2 bg-emerald-600 text-white text-[9px] font-black w-4 h-4 rounded-full flex items-center justify-center animate-pulse">
                {cartCount}
              </span>
            )}
          </div>
          <span className="text-[10px] leading-tight">{t('কার্ট', 'Cart')}</span>
        </button>
      </div>
    </nav>
  );
};
