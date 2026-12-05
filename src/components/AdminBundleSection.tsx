import React, { useMemo, useState } from 'react';
import {
  Search,
  Plus,
  X,
  PackageCheck,
  Tag,
  ArrowUp,
  ArrowDown,
  PiggyBank,
  Trash2,
} from 'lucide-react';
import {
  BulkDiscountConfig,
  BulkDiscountTier,
  BundleConfig,
  Language,
  Product,
} from '../types/ecommerce';
import {
  buildBulkSavingsPreviewCards,
  calculateBundlePricing,
  DEFAULT_BULK_DISCOUNT_CONFIG,
  DEFAULT_BUNDLE_CONFIG,
} from '../utils/bundlePricing';
import { handleProductImageError } from '../utils/localization';

interface AdminBundleSectionProps {
  productId?: string;
  productType: 'simple' | 'bundle';
  setProductType: (t: 'simple' | 'bundle') => void;
  bundleConfig: BundleConfig;
  setBundleConfig: React.Dispatch<React.SetStateAction<BundleConfig>>;
  bulkDiscountConfig: BulkDiscountConfig;
  setBulkDiscountConfig: React.Dispatch<React.SetStateAction<BulkDiscountConfig>>;
  basePrice: number;
  allProducts: Product[];
  isBundleSystemEnabled?: boolean;
  isBulkSystemEnabled?: boolean;
  lang: Language;
  t: (bn: string, en: string) => string;
}

export const AdminBundleSection: React.FC<AdminBundleSectionProps> = ({
  productId,
  productType,
  setProductType,
  bundleConfig,
  setBundleConfig,
  bulkDiscountConfig,
  setBulkDiscountConfig,
  basePrice,
  allProducts,
  isBundleSystemEnabled = true,
  isBulkSystemEnabled = true,
  lang,
  t,
}) => {
  const [searchTerm, setSearchTerm] = useState('');

  // Available catalog candidates (exclude self and already-added products)
  const searchCandidates = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const existingIds = new Set(bundleConfig.items.map(i => String(i.productId)));
    return allProducts
      .filter(prod => {
        if (prod.isDeleted) return false;
        if (productId && String(prod.id) === String(productId)) return false;
        if (existingIds.has(String(prod.id))) return false;
        if (!q) return true;
        return (
          prod.name.en.toLowerCase().includes(q) ||
          prod.name.bn.toLowerCase().includes(q) ||
          (prod.sku || '').toLowerCase().includes(q) ||
          String(prod.id).toLowerCase().includes(q)
        );
      })
      .slice(0, 8);
  }, [allProducts, productId, bundleConfig.items, searchTerm]);

  const bundleSummary = useMemo(
    () =>
      calculateBundlePricing({
        bundleConfig,
        catalogProducts: allProducts,
        fallbackPrice: basePrice,
      }),
    [bundleConfig, allProducts, basePrice]
  );

  const effectiveBaseForBulk =
    productType === 'bundle' && bundleConfig.items.length > 0
      ? bundleSummary.finalPrice
      : Math.max(0, Number(basePrice) || 0);

  const bulkPreviewCards = useMemo(
    () =>
      buildBulkSavingsPreviewCards({
        bulkConfig: bulkDiscountConfig,
        baseUnitPrice: effectiveBaseForBulk,
        currentQuantity: bulkDiscountConfig.tiers[0]?.minQty || 1,
        lang,
        isBulkSystemEnabled: true,
      }),
    [bulkDiscountConfig, effectiveBaseForBulk, lang]
  );

  const handleAddBundleItem = (prod: Product) => {
    setBundleConfig(prev => ({
      ...DEFAULT_BUNDLE_CONFIG,
      ...prev,
      enabled: true,
      items: [
        ...prev.items,
        {
          productId: String(prod.id),
          defaultQty: 1,
        },
      ],
    }));
    setSearchTerm('');
  };

  const handleMoveItem = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= bundleConfig.items.length) return;
    setBundleConfig(prev => {
      const next = [...prev.items];
      const [moved] = next.splice(idx, 1);
      next.splice(target, 0, moved);
      return { ...prev, items: next };
    });
  };

  const handleAddPresetBulkTiers = () => {
    const p1 = Math.max(100, effectiveBaseForBulk || 1000);
    const p2 = Math.max(50, Math.round(p1 * 0.94));
    const p3 = Math.max(50, Math.round(p1 * 0.88));
    setBulkDiscountConfig({
      enabled: true,
      titleBn: bulkDiscountConfig.titleBn || DEFAULT_BULK_DISCOUNT_CONFIG.titleBn,
      titleEn: bulkDiscountConfig.titleEn || DEFAULT_BULK_DISCOUNT_CONFIG.titleEn,
      tiers: [
        { id: `tier-${Date.now()}-1`, minQty: 1, discountType: 'fixed_price', value: p1, labelEn: 'BUY 1', labelBn: '১টি কিনুন' },
        { id: `tier-${Date.now()}-2`, minQty: 2, discountType: 'fixed_price', value: p2, labelEn: 'BUY 2', labelBn: '২টি কিনুন' },
        { id: `tier-${Date.now()}-3`, minQty: 3, discountType: 'fixed_price', value: p3, labelEn: 'BUY 3 or more', labelBn: '৩ বা তার বেশি' },
      ],
    });
  };

  const handleAddBulkTier = () => {
    const nextMin =
      bulkDiscountConfig.tiers.length > 0
        ? Math.max(...bulkDiscountConfig.tiers.map(t => t.minQty)) + 1
        : 2;
    setBulkDiscountConfig(prev => ({
      ...DEFAULT_BULK_DISCOUNT_CONFIG,
      ...prev,
      enabled: true,
      tiers: [
        ...prev.tiers,
        {
          id: `tier-${Date.now()}`,
          minQty: nextMin,
          discountType: 'fixed_price',
          value: Math.max(0, Math.round((effectiveBaseForBulk || 500) * 0.9)),
        },
      ],
    }));
  };

  const updateTier = (id: string, patch: Partial<BulkDiscountTier>) => {
    setBulkDiscountConfig(prev => ({
      ...prev,
      tiers: prev.tiers.map(tier => (tier.id === id ? { ...tier, ...patch } : tier)),
    }));
  };

  return (
    <div className="space-y-5">
      {/* Top Product Data Selector Bar (Matches reference screenshot #1) */}
      <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 flex-wrap">
          <span className="font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
            <PackageCheck className="w-4 h-4 text-emerald-600" />
            <span>{t('Product data —', 'Product data —')}</span>
          </span>
          <select
            data-testid="select-product-type"
            value={productType}
            onChange={e => {
              const nextType = e.target.value === 'bundle' ? 'bundle' : 'simple';
              setProductType(nextType);
              setBundleConfig(prev => ({
                ...DEFAULT_BUNDLE_CONFIG,
                ...prev,
                enabled: nextType === 'bundle',
              }));
            }}
            className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border-2 border-emerald-500 text-slate-900 dark:text-white font-bold text-xs cursor-pointer"
          >
            <option value="simple">{t('সাধারণ পণ্য (Standard Product)', 'Standard product')}</option>
            <option value="bundle">{t('স্মার্ট বান্ডেল (Smart bundle)', 'Smart bundle')}</option>
          </select>
        </div>

        {!isBundleSystemEnabled && productType === 'bundle' && (
          <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400">
            {t('নোট: অ্যাডমিন সেটিংসে বান্ডেল সিস্টেম বর্তমানে OFF রয়েছে', 'Note: Bundle system is currently OFF in Settings')}
          </span>
        )}
      </div>

      {/* SMART BUNDLE SETTINGS (Matches reference screenshot #2) */}
      {productType === 'bundle' && (
        <div
          data-testid="smart-bundle-editor"
          className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden divide-y divide-slate-100 dark:divide-slate-800"
        >
          {/* Search Row */}
          <div className="p-4 grid grid-cols-1 sm:grid-cols-12 gap-3 items-start">
            <div className="sm:col-span-3 pt-2">
              <span className="font-bold text-slate-700 dark:text-slate-200 block">
                {t('পণ্য খুঁজুন (Search)', 'Search')}
              </span>
              <span className="text-[10px] text-slate-400">
                {t('বান্ডেলে যোগ করতে ক্লিক করুন', 'Click to add to bundle')}
              </span>
            </div>

            <div className="sm:col-span-9 space-y-2 relative">
              <div className="relative flex items-center">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3" />
                <input
                  type="text"
                  data-testid="input-bundle-search"
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  placeholder={t('যেকোনো কীওয়ার্ড দিয়ে খুঁজুন...', 'Type any keyword to search')}
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs dark:text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              {(searchTerm.trim().length > 0 || bundleConfig.items.length === 0) && searchCandidates.length > 0 && (
                <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 divide-y divide-slate-100 dark:divide-slate-700 max-h-44 overflow-y-auto shadow-sm">
                  {searchCandidates.map(cand => (
                    <button
                      key={cand.id}
                      type="button"
                      data-testid={`bundle-candidate-${cand.id}`}
                      onClick={() => handleAddBundleItem(cand)}
                      className="w-full px-3 py-2 flex items-center justify-between gap-2 text-left hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={cand.image}
                          alt={cand.name[lang]}
                          onError={handleProductImageError}
                          className="w-8 h-8 rounded object-cover shrink-0 border border-slate-200 dark:border-slate-700"
                        />
                        <div className="min-w-0">
                          <span className="font-bold text-slate-800 dark:text-slate-100 block truncate">
                            {cand.name[lang]}
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono">
                            #{cand.id} · ৳{cand.price.toLocaleString()} · {t(`স্টক ${cand.stock}`, `Stock ${cand.stock}`)}
                          </span>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-emerald-600 text-white text-[10px] font-bold shrink-0">
                        <Plus className="w-3 h-3" />
                        <span>{t('যোগ', 'Add')}</span>
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Selected Bundled Products List */}
          <div className="p-4 grid grid-cols-1 sm:grid-cols-12 gap-3 items-start">
            <div className="sm:col-span-3 pt-1">
              <span className="font-bold text-slate-700 dark:text-slate-200 block">
                {t('নির্বাচিত পণ্যসমূহ (Selected)', 'Selected')} ({bundleConfig.items.length})
              </span>
            </div>

            <div className="sm:col-span-9 space-y-2">
              {bundleConfig.items.length === 0 ? (
                <div className="p-3 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 text-slate-400 text-center">
                  {t('উপরের সার্চ বক্স থেকে বান্ডেলে পণ্য যুক্ত করুন।', 'Search and add products above to compose this Smart Bundle.')}
                </div>
              ) : (
                bundleConfig.items.map((entry, idx) => {
                  const comp = allProducts.find(p => String(p.id) === String(entry.productId));
                  return (
                    <div
                      key={`${entry.productId}-${idx}`}
                      data-testid={`bundle-selected-item-${entry.productId}`}
                      className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 flex flex-wrap items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <div className="flex flex-col">
                          <button
                            type="button"
                            onClick={() => handleMoveItem(idx, -1)}
                            disabled={idx === 0}
                            aria-label="Move bundle item up"
                            className="text-slate-400 hover:text-slate-700 disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveItem(idx, 1)}
                            disabled={idx === bundleConfig.items.length - 1}
                            aria-label="Move bundle item down"
                            className="text-slate-400 hover:text-slate-700 disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                        </div>

                        <input
                          type="number"
                          min={1}
                          aria-label={`Default quantity for ${comp?.name[lang] || entry.productId}`}
                          value={entry.defaultQty}
                          onChange={e => {
                            const val = Math.max(1, Math.round(Number(e.target.value) || 1));
                            setBundleConfig(prev => ({
                              ...prev,
                              items: prev.items.map((it, i) => (i === idx ? { ...it, defaultQty: val } : it)),
                            }));
                          }}
                          className="w-14 px-2 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-mono font-bold text-center dark:text-white"
                        />

                        <div className="min-w-0 flex-1">
                          <span className="font-bold text-slate-800 dark:text-slate-100 truncate block">
                            {comp ? comp.name[lang] : `Product #${entry.productId}`}
                          </span>
                          <div className="flex items-center gap-1.5 text-[11px] tabular-nums">
                            {comp?.compareAtPrice && (
                              <span className="text-slate-400 line-through">৳{comp.compareAtPrice.toLocaleString()}</span>
                            )}
                            <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                              ৳{(comp?.price ?? 0).toLocaleString()}
                            </span>
                            <span className="text-slate-400 font-mono">
                              · {comp?.productType === 'bundle' ? 'bundle' : 'simple'} #{entry.productId}
                            </span>
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          setBundleConfig(prev => ({
                            ...prev,
                            items: prev.items.filter((_, i) => i !== idx),
                          }))
                        }
                        aria-label={`Remove ${comp?.name[lang] || entry.productId}`}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Regular Price */}
          <div className="p-4 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
            <span className="sm:col-span-3 font-bold text-slate-700 dark:text-slate-200">
              {t('রেগুলার মূল্য (৳)', 'Regular price (৳)')}
            </span>
            <div className="sm:col-span-9 flex items-center justify-between flex-wrap gap-2">
              <span data-testid="bundle-regular-price" className="text-sm font-black text-slate-900 dark:text-white tabular-nums">
                ৳{bundleSummary.regularPrice.toLocaleString()}
              </span>
              <span className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">
                {t('বান্ডেল ফাইনাল মূল্য:', 'Calculated Bundle Price:')} ৳{bundleSummary.finalPrice.toLocaleString()}
                {bundleSummary.savingsAmount > 0 && ` (-৳${bundleSummary.savingsAmount.toLocaleString()} / ${bundleSummary.savingsPercent}%)`}
              </span>
            </div>
          </div>

          {/* Fixed Price Override */}
          <div className="p-4 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
            <span className="sm:col-span-3 font-bold text-slate-700 dark:text-slate-200">
              {t('ফিক্সড প্রাইস', 'Fixed price')}
            </span>
            <div className="sm:col-span-9 flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-2 text-slate-600 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={bundleConfig.fixedPrice}
                  onChange={e =>
                    setBundleConfig(prev => ({
                      ...prev,
                      fixedPrice: e.target.checked,
                      manualPrice: e.target.checked ? (prev.manualPrice || bundleSummary.regularPrice) : prev.manualPrice,
                    }))
                  }
                  className="rounded accent-emerald-600"
                />
                <span>
                  {t(
                    'অটো মূল্য হিসাব বন্ধ করে ম্যানুয়ালি বান্ডেল মূল্য দিন।',
                    'Disable auto calculate price. If checked, set manual price.'
                  )}
                </span>
              </label>

              {bundleConfig.fixedPrice && (
                <input
                  type="number"
                  min={0}
                  data-testid="input-bundle-manual-price"
                  value={bundleConfig.manualPrice ?? ''}
                  onChange={e =>
                    setBundleConfig(prev => ({
                      ...prev,
                      manualPrice: e.target.value === '' ? undefined : Number(e.target.value),
                    }))
                  }
                  placeholder="Manual ৳"
                  className="w-28 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono font-bold dark:text-white"
                />
              )}
            </div>
          </div>

          {/* Discount (% or amount ৳) */}
          <div className="p-4 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
            <span className="sm:col-span-3 font-bold text-slate-700 dark:text-slate-200">
              {t('বান্ডেল ডিসকাউন্ট', 'Discount')}
            </span>
            <div className="sm:col-span-9 flex flex-wrap items-center gap-2 text-slate-600 dark:text-slate-300">
              <input
                type="number"
                min={0}
                max={100}
                disabled={bundleConfig.fixedPrice}
                data-testid="input-bundle-discount-percent"
                value={bundleConfig.discountPercent ?? ''}
                onChange={e =>
                  setBundleConfig(prev => ({
                    ...prev,
                    discountPercent: e.target.value === '' ? undefined : Number(e.target.value),
                  }))
                }
                placeholder="25"
                className="w-20 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono font-bold dark:text-white disabled:opacity-50"
              />
              <span className="font-semibold">% {t('অথবা পরিমাণ', 'or amount')}</span>
              <input
                type="number"
                min={0}
                disabled={bundleConfig.fixedPrice}
                data-testid="input-bundle-discount-amount"
                value={bundleConfig.discountAmount ?? ''}
                onChange={e =>
                  setBundleConfig(prev => ({
                    ...prev,
                    discountAmount: e.target.value === '' ? undefined : Number(e.target.value),
                  }))
                }
                placeholder="0"
                className="w-24 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono font-bold dark:text-white disabled:opacity-50"
              />
              <span>৳. {t('দুটোই দিলে টাকার পরিমাণ কার্যকর হবে।', 'If you fill both, the amount will be used.')}</span>
            </div>
          </div>

          {/* Custom Quantity */}
          <div className="p-4 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
            <span className="sm:col-span-3 font-bold text-slate-700 dark:text-slate-200">
              {t('কাস্টম পরিমাণ', 'Custom quantity')}
            </span>
            <label className="sm:col-span-9 inline-flex items-center gap-2 text-slate-600 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={bundleConfig.allowCustomQuantity}
                onChange={e => setBundleConfig(prev => ({ ...prev, allowCustomQuantity: e.target.checked }))}
                className="rounded accent-emerald-600"
              />
              <span>
                {t(
                  'গ্রাহক বান্ডেলের প্রতিটি পণ্যের পরিমাণ পরিবর্তন করতে পারবেন।',
                  'Allow the customer can change the quantity of each product.'
                )}
              </span>
            </label>
          </div>

          {/* Each item's quantity limit */}
          <div className="p-4 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
            <span className="sm:col-span-3 font-bold text-slate-700 dark:text-slate-200">
              {t('প্রতি পণ্যের সীমা', "Each item's quantity limit")}
            </span>
            <div className="sm:col-span-9 flex flex-wrap items-center gap-2.5 text-slate-600 dark:text-slate-300">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={bundleConfig.useDefaultMin}
                  onChange={e => setBundleConfig(prev => ({ ...prev, useDefaultMin: e.target.checked }))}
                  className="rounded accent-emerald-600"
                />
                <span>{t('ডিফল্ট পরিমাণ মিনিমাম?', 'Use default quantity as min?')}</span>
              </label>
              <span>{t('অথবা Min', 'or Min')}</span>
              <input
                type="number"
                min={0}
                disabled={bundleConfig.useDefaultMin}
                value={bundleConfig.eachMin ?? ''}
                onChange={e =>
                  setBundleConfig(prev => ({ ...prev, eachMin: e.target.value === '' ? undefined : Number(e.target.value) }))
                }
                className="w-16 px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono dark:text-white disabled:opacity-50"
              />
              <span>Max</span>
              <input
                type="number"
                min={1}
                value={bundleConfig.eachMax ?? ''}
                onChange={e =>
                  setBundleConfig(prev => ({ ...prev, eachMax: e.target.value === '' ? undefined : Number(e.target.value) }))
                }
                className="w-16 px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono dark:text-white"
              />
            </div>
          </div>

          {/* All items' quantity limit */}
          <div className="p-4 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
            <span className="sm:col-span-3 font-bold text-slate-700 dark:text-slate-200">
              {t('সর্বমোট পণ্যের সীমা', "All items' quantity limit")}
            </span>
            <div className="sm:col-span-9 flex flex-wrap items-center gap-2.5 text-slate-600 dark:text-slate-300">
              <span>Min</span>
              <input
                type="number"
                min={1}
                value={bundleConfig.allMin ?? ''}
                onChange={e =>
                  setBundleConfig(prev => ({ ...prev, allMin: e.target.value === '' ? undefined : Number(e.target.value) }))
                }
                className="w-16 px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono dark:text-white"
              />
              <span>Max</span>
              <input
                type="number"
                min={1}
                value={bundleConfig.allMax ?? ''}
                onChange={e =>
                  setBundleConfig(prev => ({ ...prev, allMax: e.target.value === '' ? undefined : Number(e.target.value) }))
                }
                className="w-16 px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono dark:text-white"
              />
            </div>
          </div>

          {/* Shipping fee & Manage stock */}
          <div className="p-4 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
            <span className="sm:col-span-3 font-bold text-slate-700 dark:text-slate-200">
              {t('ডেলিভারি ফি', 'Shipping fee')}
            </span>
            <div className="sm:col-span-9 flex flex-wrap items-center gap-4">
              <select
                value={bundleConfig.shippingFeeMode}
                onChange={e =>
                  setBundleConfig(prev => ({
                    ...prev,
                    shippingFeeMode: e.target.value === 'per_item' ? 'per_item' : 'whole_bundle',
                  }))
                }
                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold dark:text-white"
              >
                <option value="whole_bundle">{t('সম্পূর্ণ বান্ডেলের ওপর প্রযোজ্য', 'Apply to the whole bundle')}</option>
                <option value="per_item">{t('প্রতিটি পণ্যের ওপর আলাদা প্রযোজ্য', 'Apply per bundled item')}</option>
              </select>

              <label className="inline-flex items-center gap-2 text-slate-600 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={bundleConfig.manageStock}
                  onChange={e => setBundleConfig(prev => ({ ...prev, manageStock: e.target.checked }))}
                  className="rounded accent-emerald-600"
                />
                <span>
                  {t(
                    'বান্ডেল লেভেলে স্টক ম্যানেজ করুন (না হলে মূল পণ্যের স্টক থেকে কাটবে)',
                    'Enable stock management at bundle level'
                  )}
                </span>
              </label>
            </div>
          </div>
        </div>
      )}

      {/* BULK DISCOUNT / SAVINGS TIER BUILDER (Matches top half of screenshot) */}
      <div
        data-testid="bulk-discount-editor"
        className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <label className="inline-flex items-center gap-2 font-extrabold text-slate-900 dark:text-white cursor-pointer">
              <input
                type="checkbox"
                data-testid="toggle-product-bulk-discount"
                checked={bulkDiscountConfig.enabled}
                onChange={e =>
                  setBulkDiscountConfig(prev => ({
                    ...DEFAULT_BULK_DISCOUNT_CONFIG,
                    ...prev,
                    enabled: e.target.checked,
                  }))
                }
                className="rounded accent-emerald-600"
              />
              <PiggyBank className="w-4 h-4 text-emerald-600" />
              <span>{t('বাল্ক ডিসকাউন্ট (Bulk Savings — Buy more save more)', 'Bulk Discount (Bulk Savings)')}</span>
            </label>
            {!isBulkSystemEnabled && bulkDiscountConfig.enabled && (
              <span className="text-[10px] font-bold text-amber-600">
                ({t('গ্লোবাল সেটিংসে OFF আছে', 'Global Bulk Savings is OFF')})
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="btn-add-bulk-presets"
              onClick={handleAddPresetBulkTiers}
              className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold cursor-pointer"
            >
              {t('BUY 1 / 2 / 3+ প্রিসেট', 'Preset BUY 1/2/3+')}
            </button>
            <button
              type="button"
              data-testid="btn-add-bulk-tier"
              onClick={handleAddBulkTier}
              className="px-2.5 py-1 rounded-lg bg-slate-900 dark:bg-emerald-600 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3 h-3" />
              <span>{t('স্তর যোগ করুন', 'Add Tier')}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">
              {t('শিরোনাম (বাংলা)', 'Section Heading (BN)')}
            </label>
            <input
              type="text"
              value={bulkDiscountConfig.titleBn || ''}
              onChange={e => setBulkDiscountConfig(prev => ({ ...prev, titleBn: e.target.value }))}
              placeholder="বাল্ক সেভিংস (বেশি কিনলে বেশি সাশ্রয়)"
              className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">
              {t('শিরোনাম (ইংরেজি)', 'Section Heading (EN)')}
            </label>
            <input
              type="text"
              value={bulkDiscountConfig.titleEn || ''}
              onChange={e => setBulkDiscountConfig(prev => ({ ...prev, titleEn: e.target.value }))}
              placeholder="Bulk Savings (Buy more save more)"
              className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 dark:text-white"
            />
          </div>
        </div>

        {bulkDiscountConfig.tiers.length > 0 && (
          <div className="space-y-2">
            {bulkDiscountConfig.tiers.map(tier => (
              <div
                key={tier.id}
                className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 grid grid-cols-2 sm:grid-cols-12 gap-2 items-center"
              >
                <div className="sm:col-span-2">
                  <span className="text-[10px] text-slate-400 block">{t('সর্বনিম্ন সংখ্যা', 'Min Qty')}</span>
                  <input
                    type="number"
                    min={1}
                    value={tier.minQty}
                    onChange={e => updateTier(tier.id, { minQty: Math.max(1, Number(e.target.value) || 1) })}
                    className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-mono font-bold dark:text-white"
                  />
                </div>
                <div className="sm:col-span-3">
                  <span className="text-[10px] text-slate-400 block">{t('মূল্যের ধরন', 'Pricing Rule')}</span>
                  <select
                    value={tier.discountType}
                    onChange={e => updateTier(tier.id, { discountType: e.target.value as any })}
                    className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 dark:text-white"
                  >
                    <option value="fixed_price">{t('একক মূল্য (৳)', 'Unit Price (৳)')}</option>
                    <option value="percent_off">{t('শতাংশ ছাড় (%)', '% Off')}</option>
                    <option value="amount_off">{t('টাকা ছাড় (৳)', '৳ Off/unit')}</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-[10px] text-slate-400 block">{t('মান', 'Value')}</span>
                  <input
                    type="number"
                    min={0}
                    value={tier.value}
                    onChange={e => updateTier(tier.id, { value: Math.max(0, Number(e.target.value) || 0) })}
                    className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-mono font-bold dark:text-white"
                  />
                </div>
                <div className="sm:col-span-2">
                  <span className="text-[10px] text-slate-400 block">{t('লেবেল (EN)', 'Label (EN)')}</span>
                  <input
                    type="text"
                    value={tier.labelEn || ''}
                    onChange={e => updateTier(tier.id, { labelEn: e.target.value })}
                    placeholder={`BUY ${tier.minQty}`}
                    className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 dark:text-white"
                  />
                </div>
                <div className="sm:col-span-2">
                  <span className="text-[10px] text-slate-400 block">{t('লেবেল (BN)', 'Label (BN)')}</span>
                  <input
                    type="text"
                    value={tier.labelBn || ''}
                    onChange={e => updateTier(tier.id, { labelBn: e.target.value })}
                    placeholder={`${tier.minQty}টি কিনুন`}
                    className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 dark:text-white"
                  />
                </div>
                <div className="sm:col-span-1 text-right pt-3">
                  <button
                    type="button"
                    onClick={() =>
                      setBulkDiscountConfig(prev => ({
                        ...prev,
                        tiers: prev.tiers.filter(t => t.id !== tier.id),
                      }))
                    }
                    aria-label={`Remove bulk tier ${tier.minQty}`}
                    className="p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950 rounded cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Storefront Tier Card Preview */}
        {bulkDiscountConfig.enabled && bulkPreviewCards.length > 0 && (
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 space-y-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              {t('স্টোরফ্রন্ট প্রিভিউ (Bulk Savings Preview)', 'Storefront Tier Box Preview')}
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {bulkPreviewCards.map(card => (
                <div
                  key={card.id}
                  className={`p-2.5 rounded-lg border text-center ${
                    card.isActive
                      ? 'border-emerald-600 bg-white dark:bg-slate-900 ring-1 ring-emerald-500/40'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900'
                  }`}
                >
                  <div className="text-[11px] font-extrabold text-slate-800 dark:text-slate-100">{card.title}</div>
                  <div className="text-xs font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
                    ৳{card.unitPrice.toLocaleString()} {t('প্রতি পিস', 'each')}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
