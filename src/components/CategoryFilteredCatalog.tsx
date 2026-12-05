import React, { useState, useEffect, useRef } from 'react';
import { useStore } from '../context/StoreContext';
import { Product, Category } from '../types/ecommerce';
import { ProductCard } from './ProductCard';
import { Loader2, ArrowLeft, X, Sparkles, CheckCircle2 } from 'lucide-react';

interface CategoryFilteredCatalogProps {
  category?: Category;
  searchQuery?: string;
  filteredProducts: Product[];
  onClear: () => void;
}

const ITEMS_PER_PAGE = 8;

export const CategoryFilteredCatalog: React.FC<CategoryFilteredCatalogProps> = ({
  category,
  searchQuery,
  filteredProducts,
  onClear,
}) => {
  const { lang, t } = useStore();
  const [visibleCount, setVisibleCount] = useState(ITEMS_PER_PAGE);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  // Reset pagination when category or search changes
  useEffect(() => {
    setVisibleCount(ITEMS_PER_PAGE);
    setIsLoadingMore(false);
  }, [category?.id, searchQuery]);

  // Infinite Scroll Observer on Sentinel
  useEffect(() => {
    const observer = new IntersectionObserver(
      entries => {
        const first = entries[0];
        if (first.isIntersecting && visibleCount < filteredProducts.length && !isLoadingMore) {
          setIsLoadingMore(true);
          setTimeout(() => {
            setVisibleCount(prev => Math.min(prev + ITEMS_PER_PAGE, filteredProducts.length));
            setIsLoadingMore(false);
          }, 350);
        }
      },
      { rootMargin: '200px' }
    );

    const currentSentinel = sentinelRef.current;
    if (currentSentinel) {
      observer.observe(currentSentinel);
    }

    return () => {
      if (currentSentinel) {
        observer.unobserve(currentSentinel);
      }
    };
  }, [visibleCount, filteredProducts.length, isLoadingMore]);

  const visibleProducts = filteredProducts.slice(0, visibleCount);
  const hasMore = visibleCount < filteredProducts.length;

  const title = searchQuery
    ? `${t('সার্চ ফলাফল:', 'Search Results for:')} "${searchQuery}"`
    : category
    ? category.name[lang]
    : t('ক্যাটাগরি পণ্যসমূহ', 'Category Products');

  return (
    <div className="py-6 space-y-6">
      {/* Category Header Banner with Dynamic Count */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-emerald-900/40 via-slate-900 to-slate-900 border border-emerald-800/40 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-lg">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-400 uppercase tracking-wider mb-1">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{t('ক্যাটাগরি কালেকশন', 'Category Collection')}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
            {title}
          </h1>
          <p className="text-xs text-slate-300 mt-1">
            {filteredProducts.length} {t('টি পণ্য সক্রিয় আছে', 'active products available')} • {t('স্ক্রল করলেই স্বয়ংক্রিয়ভাবে লোড হবে', 'Auto-loads on scroll')}
          </p>
        </div>

        <button
          type="button"
          onClick={onClear}
          className="self-start sm:self-auto px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-xs hover:text-white"
        >
          <X className="w-3.5 h-3.5" />
          <span>{t('ফিল্টার ক্লিয়ার করুন', 'Clear Filters')}</span>
        </button>
      </div>

      {/* Progress pill: e.g. "দেখাচ্ছে ৮ / ২৪ টি পণ্য" */}
      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 px-1">
        <div>
          {lang === 'bn' ? (
            <>
              প্রদর্শিত হচ্ছে <strong className="text-slate-900 dark:text-white font-mono">{visibleProducts.length}</strong> / {filteredProducts.length} টি পণ্য
            </>
          ) : (
            <>
              Showing <strong className="text-slate-900 dark:text-white font-mono">{visibleProducts.length}</strong> of {filteredProducts.length} products
            </>
          )}
        </div>
        <div className="w-32 bg-slate-200 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
          <div
            className="bg-emerald-500 h-full rounded-full transition-all duration-300"
            style={{ width: `${filteredProducts.length > 0 ? (visibleProducts.length / filteredProducts.length) * 100 : 0}%` }}
          />
        </div>
      </div>

      {/* Products Grid */}
      {filteredProducts.length === 0 ? (
        <div className="py-20 text-center text-slate-400 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8">
          <p className="text-sm font-semibold mb-2">{t('এই ক্যাটাগরিতে কোনো পণ্য পাওয়া যায়নি', 'No products found in this category')}</p>
          <button
            type="button"
            onClick={onClear}
            className="mt-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
          >
            {t('সব পণ্য দেখুন', 'View All Products')}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5">
          {visibleProducts.map(prod => (
            <ProductCard key={prod.id} product={prod} displayMode="grid" />
          ))}
        </div>
      )}

      {/* Sentinel & On-Scroll Loading Indicator */}
      <div ref={sentinelRef} className="py-6 flex flex-col items-center justify-center min-h-[60px]">
        {isLoadingMore && (
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-2 rounded-full border border-emerald-200 dark:border-emerald-800 animate-pulse">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>{t('আরও পণ্য লোড হচ্ছে...', 'Loading more products...')}</span>
          </div>
        )}

        {!hasMore && filteredProducts.length > 0 && (
          <div className="flex items-center gap-1.5 text-xs text-slate-400 font-medium">
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            <span>{t('এই ক্যাটাগরির সকল পণ্য প্রদর্শিত হয়েছে', 'All products in this category have been loaded')}</span>
          </div>
        )}

        {/* Fallback button if user doesn't scroll */}
        {hasMore && !isLoadingMore && (
          <button
            type="button"
            onClick={() => setVisibleCount(prev => Math.min(prev + ITEMS_PER_PAGE, filteredProducts.length))}
            className="px-5 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold transition-colors cursor-pointer"
          >
            {t('আরও লোড করুন (+৮)', 'Load More (+8)')}
          </button>
        )}
      </div>
    </div>
  );
};
