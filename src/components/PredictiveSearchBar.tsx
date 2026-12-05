import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { ArrowRight, FolderOpen, Search, Sparkles, Star, Tag, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { Category, Product } from '../types/ecommerce';
import { handleProductImageError } from '../utils/localization';
import { getPredictiveSearchResults, splitHighlightSegments } from '../utils/predictiveSearch';

interface PredictiveSearchBarProps {
  variant: 'desktop' | 'mobile';
}

const HighlightedText: React.FC<{ text: string; query: string }> = ({ text, query }) => {
  const segments = splitHighlightSegments(text, query);
  return (
    <>
      {segments.map((seg, idx) =>
        seg.matched ? (
          <mark
            key={idx}
            className="bg-emerald-100/90 dark:bg-emerald-900/70 text-emerald-800 dark:text-emerald-200 rounded-[2px] font-bold"
          >
            {seg.text}
          </mark>
        ) : (
          <React.Fragment key={idx}>{seg.text}</React.Fragment>
        )
      )}
    </>
  );
};

export const PredictiveSearchBar: React.FC<PredictiveSearchBarProps> = ({ variant }) => {
  const {
    lang,
    t,
    searchQuery,
    setSearchQuery,
    setSelectedCategory,
    setSelectedProduct,
    setCurrentView,
    categories,
    activeProducts,
  } = useStore();

  const [inputValue, setInputValue] = useState(searchQuery);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listboxId = useId();

  // Keep input synced when searchQuery changes externally (e.g., Clear button)
  useEffect(() => {
    setInputValue(searchQuery);
  }, [searchQuery]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const results = useMemo(
    () =>
      getPredictiveSearchResults({
        query: inputValue,
        products: activeProducts,
        categories,
        lang,
        maxCategories: 4,
        maxProducts: 6,
      }),
    [inputValue, activeProducts, categories, lang]
  );

  const trimmedQuery = inputValue.trim();
  const hasSuggestions = results.categories.length > 0 || results.products.length > 0;
  const showDropdown = isOpen && trimmedQuery.length > 0;

  type NavItem =
    | { kind: 'category'; category: Category }
    | { kind: 'product'; product: Product }
    | { kind: 'view-all' };

  const navigableItems: NavItem[] = useMemo(() => {
    const items: NavItem[] = [];
    for (const c of results.categories) {
      items.push({ kind: 'category', category: c.category });
    }
    for (const p of results.products) {
      items.push({ kind: 'product', product: p.product });
    }
    if (results.totalProductMatches > 0) {
      items.push({ kind: 'view-all' });
    }
    return items;
  }, [results]);

  const handleSelectCategory = (category: Category) => {
    setSearchQuery('');
    setInputValue('');
    setSelectedCategory(category.id);
    setCurrentView('store');
    setIsOpen(false);
    setActiveIndex(-1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectProduct = (product: Product) => {
    setSearchQuery('');
    setInputValue('');
    setSelectedProduct(product);
    setCurrentView('product-detail');
    setIsOpen(false);
    setActiveIndex(-1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleViewAllResults = () => {
    if (!trimmedQuery) return;
    setSelectedCategory(null);
    setSearchQuery(trimmedQuery);
    setCurrentView('store');
    setIsOpen(false);
    setActiveIndex(-1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleClear = () => {
    setInputValue('');
    setSearchQuery('');
    setIsOpen(false);
    setActiveIndex(-1);
    inputRef.current?.focus();
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextVal = e.target.value;
    setInputValue(nextVal);
    setActiveIndex(-1);
    if (nextVal.trim().length > 0) {
      setIsOpen(true);
    } else {
      setIsOpen(false);
      if (searchQuery) {
        setSearchQuery('');
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setIsOpen(false);
      setActiveIndex(-1);
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!isOpen && trimmedQuery.length > 0) {
        setIsOpen(true);
        setActiveIndex(navigableItems.length > 0 ? 0 : -1);
        return;
      }
      if (navigableItems.length > 0) {
        setActiveIndex(prev => (prev + 1) % navigableItems.length);
      }
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (navigableItems.length > 0) {
        setActiveIndex(prev => (prev <= 0 ? navigableItems.length - 1 : prev - 1));
      }
      return;
    }

    if (e.key === 'Enter') {
      if (isOpen && activeIndex >= 0 && activeIndex < navigableItems.length) {
        e.preventDefault();
        const item = navigableItems[activeIndex];
        if (item.kind === 'category') handleSelectCategory(item.category);
        else if (item.kind === 'product') handleSelectProduct(item.product);
        else handleViewAllResults();
        return;
      }
      if (trimmedQuery.length > 0) {
        e.preventDefault();
        handleViewAllResults();
      }
    }
  };

  const activeOptionId =
    activeIndex >= 0 && activeIndex < navigableItems.length
      ? `${listboxId}-opt-${activeIndex}`
      : undefined;

  const isDesktop = variant === 'desktop';

  return (
    <div ref={containerRef} className="relative w-full">
      <div className="relative flex items-center">
        <Search
          className={`w-4 h-4 absolute text-slate-400 pointer-events-none ${
            isDesktop ? 'left-3.5' : 'left-3'
          }`}
        />
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={showDropdown}
          aria-controls={showDropdown ? listboxId : undefined}
          aria-activedescendant={showDropdown ? activeOptionId : undefined}
          aria-label={t('পণ্য, ব্র্যান্ড বা ক্যাটাগরি সার্চ করুন', 'Search products, brands or categories')}
          value={inputValue}
          onChange={handleInputChange}
          onFocus={() => {
            if (trimmedQuery.length > 0) setIsOpen(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder={t(
            'পণ্য, ব্র্যান্ড বা ক্যাটাগরি সার্চ করুন...',
            'Search products, brands or categories...'
          )}
          className={
            isDesktop
              ? 'w-full pl-10 pr-9 py-2 text-xs md:text-sm bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white rounded-lg border border-transparent focus:border-emerald-500 focus:bg-white dark:focus:bg-slate-900 focus:outline-none transition-all placeholder:text-slate-400'
              : 'w-full pl-9 pr-9 py-2 text-xs sm:text-sm bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white rounded-lg border border-transparent focus:border-emerald-500 focus:bg-white dark:focus:bg-slate-900 focus:outline-none transition-all placeholder:text-slate-400'
          }
        />
        {inputValue && (
          <button
            type="button"
            onClick={handleClear}
            aria-label={t('সার্চ ক্লিয়ার', 'Clear search')}
            className={`absolute p-1 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-700/70 transition-colors cursor-pointer ${
              isDesktop ? 'right-2.5' : 'right-2'
            }`}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Predictive Suggestions Dropdown */}
      {showDropdown && (
        <div
          id={listboxId}
          role="listbox"
          aria-label={t('সার্চ সাজেশন', 'Search suggestions')}
          data-testid={`predictive-dropdown-${variant}`}
          className="absolute left-0 right-0 top-full mt-2 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden z-50 max-h-[70vh] overflow-y-auto"
        >
          {hasSuggestions ? (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {/* Category Suggestions */}
              {results.categories.length > 0 && (
                <div className="p-2">
                  <div className="px-2.5 py-1 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    <Tag className="w-3 h-3 text-emerald-500" />
                    <span>{t('মিলে যাওয়া ক্যাটাগরি', 'Matching Categories')}</span>
                  </div>
                  <div className="mt-1 space-y-0.5">
                    {results.categories.map(({ category }, idx) => {
                      const optionIdx = idx;
                      const isActive = activeIndex === optionIdx;
                      return (
                        <button
                          key={category.id}
                          id={`${listboxId}-opt-${optionIdx}`}
                          type="button"
                          role="option"
                          aria-selected={isActive}
                          onMouseDown={e => e.preventDefault()}
                          onMouseEnter={() => setActiveIndex(optionIdx)}
                          onClick={() => handleSelectCategory(category)}
                          className={`w-full flex items-center justify-between gap-3 px-2.5 py-2 rounded-xl text-left transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200'
                              : 'hover:bg-slate-50 dark:hover:bg-slate-800/80 text-slate-800 dark:text-slate-100'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="w-7 h-7 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                              <FolderOpen className="w-3.5 h-3.5" />
                            </span>
                            <div className="min-w-0">
                              <span className="text-xs font-semibold block truncate">
                                <HighlightedText text={category.name[lang]} query={trimmedQuery} />
                              </span>
                              <span className="text-[10px] text-slate-400 block">
                                {t('ক্যাটাগরি ব্রাউজ করুন', 'Browse category')}
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 tabular-nums">
                              {category.itemCount} {t('টি পণ্য', 'items')}
                            </span>
                            <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Product Suggestions */}
              {results.products.length > 0 && (
                <div className="p-2">
                  <div className="px-2.5 py-1 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    <span className="flex items-center gap-1.5">
                      <Sparkles className="w-3 h-3 text-emerald-500" />
                      <span>{t('প্রস্তাবিত পণ্যসমূহ', 'Suggested Products')}</span>
                    </span>
                    <span className="font-mono text-[10px] text-slate-400 tabular-nums">
                      {results.totalProductMatches} {t('টি পাওয়া গেছে', 'found')}
                    </span>
                  </div>
                  <div className="mt-1 space-y-1">
                    {results.products.map(({ product }, idx) => {
                      const optionIdx = results.categories.length + idx;
                      const isActive = activeIndex === optionIdx;
                      return (
                        <button
                          key={product.id}
                          id={`${listboxId}-opt-${optionIdx}`}
                          type="button"
                          role="option"
                          aria-selected={isActive}
                          onMouseDown={e => e.preventDefault()}
                          onMouseEnter={() => setActiveIndex(optionIdx)}
                          onClick={() => handleSelectProduct(product)}
                          className={`w-full flex items-center justify-between gap-3 px-2.5 py-2 rounded-xl text-left transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-emerald-50 dark:bg-emerald-950/60'
                              : 'hover:bg-slate-50 dark:hover:bg-slate-800/80'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <img
                              src={product.image}
                              alt={product.name[lang]}
                              referrerPolicy="no-referrer"
                              onError={handleProductImageError}
                              className="w-11 h-11 rounded-lg object-cover bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700 shrink-0"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                <HighlightedText text={product.name[lang]} query={trimmedQuery} />
                              </div>
                              <div className="flex items-center gap-2 mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                                <span className="truncate">{product.categoryName[lang]}</span>
                                <span className="text-slate-300 dark:text-slate-600">•</span>
                                <span className="inline-flex items-center gap-0.5 text-amber-500 font-semibold shrink-0">
                                  <Star className="w-2.5 h-2.5 fill-amber-400" />
                                  <span className="tabular-nums">{Number(product.rating || 0).toFixed(1)}</span>
                                </span>
                                {product.stock <= 0 && (
                                  <span className="px-1.5 py-0.2 rounded bg-rose-100 dark:bg-rose-950 text-rose-600 dark:text-rose-300 font-bold shrink-0">
                                    {t('স্টক শেষ', 'Out of stock')}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <div className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">
                              ৳{product.price.toLocaleString()}
                            </div>
                            {product.compareAtPrice && product.compareAtPrice > product.price && (
                              <div className="text-[10px] text-slate-400 line-through tabular-nums">
                                ৳{product.compareAtPrice.toLocaleString()}
                              </div>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Footer: View all matching results */}
              {results.totalProductMatches > 0 && (() => {
                const viewAllIdx = results.categories.length + results.products.length;
                const isActive = activeIndex === viewAllIdx;
                return (
                  <div className="p-2 bg-slate-50/80 dark:bg-slate-800/40">
                    <button
                      id={`${listboxId}-opt-${viewAllIdx}`}
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      onMouseDown={e => e.preventDefault()}
                      onMouseEnter={() => setActiveIndex(viewAllIdx)}
                      onClick={handleViewAllResults}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-emerald-600 text-white'
                          : 'text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100/70 dark:hover:bg-emerald-950/60'
                      }`}
                    >
                      <span className="truncate">
                        {t(
                          `"${trimmedQuery}"-এর সব ফলাফল দেখুন (${results.totalProductMatches})`,
                          `View all ${results.totalProductMatches} ${results.totalProductMatches === 1 ? 'result' : 'results'} for "${trimmedQuery}"`
                        )}
                      </span>
                      <ArrowRight className="w-4 h-4 shrink-0" />
                    </button>
                  </div>
                );
              })()}
            </div>
          ) : (
            /* Empty / No-Match State */
            <div className="p-5 text-center space-y-2">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                {t(
                  `"${trimmedQuery}"-এর সাথে মিলে এমন কোনো পণ্য বা ক্যাটাগরি পাওয়া যায়নি`,
                  `No products or categories found matching "${trimmedQuery}"`
                )}
              </p>
              <div className="flex items-center justify-center gap-2 pt-1">
                <button
                  type="button"
                  onMouseDown={e => e.preventDefault()}
                  onClick={handleClear}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                >
                  {t('সার্চ মুছুন', 'Clear Search')}
                </button>
                <button
                  type="button"
                  onMouseDown={e => e.preventDefault()}
                  onClick={() => {
                    setSearchQuery('');
                    setInputValue('');
                    setSelectedCategory(null);
                    setCurrentView('store');
                    setIsOpen(false);
                  }}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 transition-colors cursor-pointer"
                >
                  {t('সব পণ্য দেখুন', 'Browse Store')}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
