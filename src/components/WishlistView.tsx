import React from 'react';
import { useStore } from '../context/StoreContext';
import { ProductCard } from './ProductCard';
import {
  Heart,
  ArrowLeft,
  ShoppingBag,
  Trash2,
  LogIn,
  UserCheck,
  ShieldCheck,
  Sparkles
} from 'lucide-react';

export const WishlistView: React.FC = () => {
  const {
    wishlist,
    products,
    user,
    setIsAuthModalOpen,
    setAuthModalMode,
    setCurrentView,
    addToCart,
    toggleWishlist,
    lang,
    t
  } = useStore();

  const wishlistedProducts = products.filter(p => wishlist.includes(p.id));

  return (
    <div className="py-6 max-w-5xl mx-auto space-y-6">
      {/* Top Breadcrumb & Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <button
            onClick={() => setCurrentView('store')}
            className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white mb-2 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t('শপিংয়ে ফিরুন', 'Back to Store')}</span>
          </button>
          <div className="flex items-center gap-2">
            <Heart className="w-6 h-6 text-rose-500 fill-rose-500" />
            <h1 className="text-2xl font-black text-slate-900 dark:text-white">
              {t('আমার পছন্দের তালিকা (Wishlist)', 'My Saved Wishlist')}
            </h1>
            <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400">
              {wishlistedProducts.length} {t('টি পণ্য', 'items')}
            </span>
          </div>
        </div>

        {/* User Status / Login Banner */}
        <div className="flex items-center gap-3">
          {user ? (
            <div className="flex items-center gap-2 px-3 py-1.5 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg text-xs">
              <UserCheck className="w-4 h-4 text-emerald-600" />
              <div className="text-left">
                <span className="font-bold text-emerald-800 dark:text-emerald-300 block leading-tight">
                  {user.displayName}
                </span>
                <span className="text-[10px] text-emerald-600 dark:text-emerald-400">
                  {t('ক্লাউড পোস্টগ্রেস ডেটাবেসে সিঙ্ক হচ্ছে', 'Synced to Cloud PostgreSQL')}
                </span>
              </div>
            </div>
          ) : (
            <button
              onClick={() => {
                setAuthModalMode('login');
                setIsAuthModalOpen(true);
              }}
              className="flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-emerald-600 text-white rounded-lg text-xs font-bold transition-all cursor-pointer shadow-sm"
            >
              <LogIn className="w-4 h-4" />
              <span>{t('লগইন করে স্থায়ী সংরক্ষণ করুন', 'Sign In to Save Permanently')}</span>
            </button>
          )}
        </div>
      </div>

      {/* Guest Notice */}
      {!user && wishlistedProducts.length > 0 && (
        <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 flex items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-2 text-amber-900 dark:text-amber-200">
            <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              {t(
                'আপনি বর্তমানে গেস্ট হিসেবে পণ্য সেভ করেছেন। যেকোনো ডিভাইস থেকে ভবিষ্যতে অ্যাক্সেস করতে লগইন করুন।',
                'You are currently saving items as a guest. Log in to persist them to your permanent profile across all devices.'
              )}
            </span>
          </div>
          <button
            onClick={() => {
              setAuthModalMode('login');
              setIsAuthModalOpen(true);
            }}
            className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-bold text-xs shrink-0 cursor-pointer"
          >
            {t('লগইন', 'Login')}
          </button>
        </div>
      )}

      {/* Empty State */}
      {wishlistedProducts.length === 0 ? (
        <div className="py-20 text-center rounded-2xl border border-dashed border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 max-w-md mx-auto">
          <div className="w-16 h-16 rounded-full bg-rose-50 dark:bg-rose-950/50 text-rose-500 mx-auto flex items-center justify-center mb-4">
            <Heart className="w-8 h-8" />
          </div>
          <h3 className="text-base font-bold text-slate-800 dark:text-white">
            {t('আপনার পছন্দের তালিকা খালি রয়েছে', 'Your Wishlist is Empty')}
          </h3>
          <p className="text-xs text-slate-500 mt-1 mb-6">
            {t(
              'ব্রাউজ করার সময় পণ্যের ওপর থাকা হার্ট (Heart) আইকনে ক্লিক করে পছন্দের পণ্য এখানে জমা রাখুন।',
              'Explore our store and tap the heart icon on any product to save it for future purchase.'
            )}
          </p>
          <button
            onClick={() => setCurrentView('store')}
            className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold cursor-pointer shadow-sm"
          >
            {t('কালেকশন এক্সপ্লোর করুন', 'Explore Products')}
          </button>
        </div>
      ) : (
        /* Products Grid */
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>
              {t(
                'এখানে সংরক্ষিত পণ্যগুলো ভবিষ্যতে যেকোনো সময় এক ক্লিকে কার্টে যোগ করতে পারেন।',
                'Products saved here can be moved to your cart at any time for instant checkout.'
              )}
            </span>

            <button
              onClick={() => {
                wishlistedProducts.forEach(p => addToCart(p));
                setCurrentView('cart');
              }}
              className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-bold hover:underline cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>{t('সব পণ্য কার্টে যোগ করুন', 'Add All to Cart')}</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5">
            {wishlistedProducts.map(prod => (
              <ProductCard key={prod.id} product={prod} displayMode="grid" />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
