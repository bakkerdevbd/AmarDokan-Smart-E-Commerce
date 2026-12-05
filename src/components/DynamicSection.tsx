import React from 'react';
import { useStore } from '../context/StoreContext';
import { HomepageSectionConfig, Product } from '../types/ecommerce';
import { ProductCard } from './ProductCard';
import { ArrowRight, ChevronRight, LayoutGrid, List } from 'lucide-react';

interface DynamicSectionProps {
  section: HomepageSectionConfig;
}

export const DynamicSection: React.FC<DynamicSectionProps> = ({ section }) => {
  const { lang, t, activeProducts, updateSection, setSelectedCategory, setCurrentView } = useStore();

  if (!section.enabled) return null;

  // Filter products for this section (only active, non-deleted)
  let filteredProducts: Product[] = [];
  if (section.type === 'just_for_you') {
    filteredProducts = activeProducts.filter(p => p.isJustForYou);
  } else if (section.type === 'top_selling') {
    filteredProducts = activeProducts.filter(p => p.isTopSelling);
  } else if (section.type === 'new_arrivals') {
    filteredProducts = activeProducts.filter(p => p.isNewArrival);
  } else if (section.type === 'category_products' && section.categoryId) {
    filteredProducts = activeProducts.filter(p => p.category === section.categoryId);
  } else {
    filteredProducts = activeProducts;
  }

  // Slice to limit
  const displayProducts = filteredProducts.slice(0, section.limit);

  // Column class mapping for 5, 6, 7, 8 columns
  const getGridColumnClass = (cols: 5 | 6 | 7 | 8) => {
    switch (cols) {
      case 5:
        return 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5 sm:gap-3.5';
      case 6:
        return 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2.5 sm:gap-3';
      case 7:
        return 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7 gap-2.5 sm:gap-3';
      case 8:
        return 'grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8 gap-2 sm:gap-2.5';
      default:
        return 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5 sm:gap-3';
    }
  };

  return (
    <section className="py-2.5 sm:py-3.5 lg:py-4 last:pb-1 sm:last:pb-1.5 border-b border-slate-100 dark:border-slate-800/80 last:border-b-0">
      {/* Section Header with live inline controls for Grid/List and 5/6/7/8 cols */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3 mb-2.5 sm:mb-3">
        <div>
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <h2 className="text-base sm:text-lg md:text-xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              {section.title[lang]}
            </h2>

            {/* Mobile & Tablet Grid/List toggle */}
            <div className="flex lg:hidden items-center gap-1 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              <button
                type="button"
                onClick={() => updateSection(section.id, { displayMode: 'grid' })}
                className={`p-1 rounded transition-colors cursor-pointer ${
                  section.displayMode === 'grid'
                    ? 'bg-emerald-600 text-white'
                    : 'hover:text-slate-900 dark:hover:text-white'
                }`}
                aria-label={t('গ্রিড ভিউ', 'Grid View')}
                title={t('গ্রিড ভিউ', 'Grid View')}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => updateSection(section.id, { displayMode: 'list' })}
                className={`p-1 rounded transition-colors cursor-pointer ${
                  section.displayMode === 'list'
                    ? 'bg-emerald-600 text-white'
                    : 'hover:text-slate-900 dark:hover:text-white'
                }`}
                aria-label={t('তালিকা ভিউ', 'List View')}
                title={t('তালিকা ভিউ', 'List View')}
              >
                <List className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Desktop 5/6/7/8 column & List mode switcher */}
            <div className="hidden lg:flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              <span className="px-1.5 text-slate-400">{t('কলাম:', 'Cols:')}</span>
              {([5, 6, 7, 8] as const).map(c => (
                <button
                  key={c}
                  onClick={() => updateSection(section.id, { columns: c, displayMode: 'grid' })}
                  className={`px-1.5 py-0.5 rounded transition-colors cursor-pointer ${
                    section.columns === c && section.displayMode === 'grid'
                      ? 'bg-emerald-600 text-white font-bold'
                      : 'hover:text-slate-900 dark:hover:text-white'
                  }`}
                  title={t(`${c} কলামে দেখুন`, `View in ${c} columns`)}
                >
                  {c}
                </button>
              ))}

              <span className="text-slate-300 dark:text-slate-700">|</span>

              <button
                onClick={() => updateSection(section.id, { displayMode: 'list' })}
                className={`p-1 rounded transition-colors cursor-pointer ${
                  section.displayMode === 'list'
                    ? 'bg-emerald-600 text-white'
                    : 'hover:text-slate-900 dark:hover:text-white'
                }`}
                title={t('তালিকা ভিউ', 'List View')}
              >
                <List className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {section.showSubtitle !== false && section.subtitle && (
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {section.subtitle[lang]}
            </p>
          )}
        </div>

        {/* View All Button */}
        {section.showViewAll && (
          <button
            onClick={() => {
              if (section.categoryId) {
                setSelectedCategory(section.categoryId);
              }
              setCurrentView('store');
            }}
            className="self-start sm:self-auto flex items-center gap-1 text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 transition-colors cursor-pointer"
          >
            <span>{t('সবগুলো দেখুন', 'View All')}</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Render Products (or Category spotlight if showProducts is false) */}
      {section.showProducts === false ? (
        <div className="p-6 rounded-2xl bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-slate-800 dark:to-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {section.title[lang]}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {t('এই ক্যাটাগরির সকল কালেকশন ব্রাউজ করতে ভিউ অল চাপুন।', 'Click below to explore all items in this curated category.')}
            </p>
          </div>
          <button
            onClick={() => {
              if (section.categoryId) setSelectedCategory(section.categoryId);
              setCurrentView('store');
            }}
            className="storefront-btn-primary px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl cursor-pointer shadow-sm"
          >
            {t('কালেকশন দেখুন', 'Explore Collection')}
          </button>
        </div>
      ) : displayProducts.length === 0 ? (
        <div className="py-8 text-center text-xs text-slate-400 bg-slate-50 dark:bg-slate-800/50 rounded-xl">
          {t('এই সেকশনে আপাতত কোনো পণ্য নেই', 'No products currently available in this section')}
        </div>
      ) : section.displayMode === 'list' ? (
        <div className="flex flex-col gap-3">
          {displayProducts.map(product => (
            <ProductCard key={product.id} product={product} displayMode="list" />
          ))}
        </div>
      ) : (
        <div className={getGridColumnClass(section.columns)}>
          {displayProducts.map(product => (
            <ProductCard key={product.id} product={product} displayMode="grid" />
          ))}
        </div>
      )}
    </section>
  );
};
