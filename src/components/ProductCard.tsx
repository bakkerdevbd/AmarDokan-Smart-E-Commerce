import React from 'react';
import { useStore } from '../context/StoreContext';
import { Product } from '../types/ecommerce';
import { ShoppingBag, Star, Heart, Eye, Layers, Sparkles } from 'lucide-react';
import { handleProductImageError } from '../utils/localization';
import { calculateBundleAvailableStock, calculateBundlePricing } from '../utils/bundlePricing';
import { isProductCustomizationActive } from '../utils/customization';

interface ProductCardProps {
  product: Product;
  displayMode?: 'grid' | 'list';
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, displayMode = 'grid' }) => {
  const { lang, t, addToCart, wishlist, toggleWishlist, setSelectedProduct, setCurrentView, products, storeSettings } = useStore();
  const isWishlisted = wishlist.includes(product.id);

  const isSmartBundle =
    product.productType === 'bundle' &&
    storeSettings?.isBundleEnabled !== false &&
    Boolean(product.bundleConfig?.enabled && product.bundleConfig.items.length > 0);

  const hasBulkSavings =
    storeSettings?.isBulkSavingsEnabled !== false &&
    Boolean(product.bulkDiscountConfig?.enabled && product.bulkDiscountConfig.tiers.length > 0);

  const bundleSummary = isSmartBundle
    ? calculateBundlePricing({
        bundleConfig: product.bundleConfig,
        catalogProducts: products,
        fallbackPrice: product.price,
      })
    : null;

  const displayPrice = bundleSummary ? bundleSummary.finalPrice : product.price;
  const displayCompareAtPrice =
    bundleSummary && bundleSummary.regularPrice > bundleSummary.finalPrice
      ? bundleSummary.regularPrice
      : product.compareAtPrice;

  const effectiveStock = isSmartBundle
    ? calculateBundleAvailableStock({ product, catalogProducts: products })
    : Math.max(0, Number(product.stock ?? 0));

  const isCustomizationActive = isProductCustomizationActive(
    product.customizationConfig,
    storeSettings?.isCustomizationEnabled !== false
  );
  const requiresCustomizationInput =
    isCustomizationActive &&
    Boolean(
      (product.customizationConfig?.allowMainImage && product.customizationConfig.mainImageRequired) ||
        (product.customizationConfig?.allowExtraImages && product.customizationConfig.extraImagesRequired) ||
        (product.customizationConfig?.allowTextNote && product.customizationConfig.textNoteRequired)
    );

  const handleQuickAdd = () => {
    if (effectiveStock <= 0) return;
    if (requiresCustomizationInput) {
      setSelectedProduct(product);
      setCurrentView('product-detail');
      return;
    }
    if (isSmartBundle && bundleSummary) {
      const bundleSelections = bundleSummary.resolvedItems.map(it => ({
        productId: it.productId,
        titleBn: it.product?.name.bn || '',
        titleEn: it.product?.name.en || '',
        nameBn: it.product?.name.bn || '',
        nameEn: it.product?.name.en || '',
        sku: it.product?.sku,
        qty: it.qty,
        unitPrice: it.unitPrice,
        image: it.product?.image,
      }));
      addToCart(product, 1, undefined, undefined, undefined, {
        bundleSelections,
        customUnitPrice: bundleSummary.finalPrice,
      });
    } else {
      addToCart(product);
    }
  };

  const handleCardClick = () => {
    setSelectedProduct(product);
    setCurrentView('product-detail');
  };

  if (displayMode === 'list') {
    return (
      <div className="group flex flex-col sm:flex-row items-center gap-4 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:shadow-md transition-all">
        {/* Product Image */}
        <div
          data-testid="product-card-image"
          onClick={handleCardClick}
          className="relative w-full sm:w-44 h-44 shrink-0 overflow-hidden rounded-lg bg-slate-100 dark:bg-slate-800 cursor-pointer"
        >
          <img
            src={product.image}
            alt={product.name[lang]}
            referrerPolicy="no-referrer"
            onError={handleProductImageError}
            className="w-full h-full object-cover"
          />
          {product.badge && (
            <div className="storefront-product-tag absolute top-2 left-2 bg-emerald-600 text-white text-[10px] font-bold px-2 py-0.5 rounded shadow-sm">
              {product.badge[lang]}
            </div>
          )}
          {isSmartBundle && (
            <div className="absolute bottom-2 left-2 bg-indigo-600/90 text-white text-[10px] font-bold px-2 py-0.5 rounded shadow-sm flex items-center gap-1">
              <Layers className="w-3 h-3" />
              <span>{t('বান্ডেল', 'Bundle')}</span>
            </div>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0 flex flex-col justify-between py-1">
          <div>
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1">
              <span>{product.categoryName[lang]}</span>
              <span className="flex items-center gap-1.5 text-amber-500 font-semibold">
                <span className="flex items-center gap-0.5">
                  <Star className="w-3.5 h-3.5 fill-amber-400" />
                  <span className="tabular-nums">{Number(product.rating || 0).toFixed(1)}</span>
                </span>
                <span className="text-slate-400">({product.reviewCount || 0})</span>
                <span className="text-emerald-600 dark:text-emerald-400 font-medium text-[11px] tabular-nums">
                  · {Number(product.salesCount || 0).toLocaleString()} {t('বিক্রি', 'sold')}
                </span>
                {product.showSeenStats !== false && (
                  <span
                    data-testid="card-seen-stats"
                    className="inline-flex items-center gap-1 text-slate-400 font-normal text-[11px] tabular-nums"
                  >
                    <span>·</span>
                    <Eye className="w-3 h-3" />
                    <span>
                      {Number(product.totalSeen || 0).toLocaleString()} {t('ভিউ', 'seen')} · {Number(product.todaySeen || 0).toLocaleString()} {t('আজ', 'today')}
                    </span>
                  </span>
                )}
              </span>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <h3
                onClick={handleCardClick}
                className="text-base font-bold text-slate-900 dark:text-white hover:text-emerald-600 dark:hover:text-emerald-400 cursor-pointer transition-colors line-clamp-1"
              >
                {product.name[lang]}
              </h3>
              {hasBulkSavings && (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                  <Sparkles className="w-2.5 h-2.5" />
                  {t('বাল্ক ছাড়', 'Bulk Save')}
                </span>
              )}
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 mt-1">
              {product.description[lang]}
            </p>
          </div>

          <div className="flex items-center justify-between mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 gap-2">
            <div className="flex flex-wrap items-baseline gap-2">
              <span className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">
                ৳{displayPrice.toLocaleString()}
              </span>
              {displayCompareAtPrice && (
                <span className="text-xs text-slate-400 line-through tabular-nums">
                  ৳{displayCompareAtPrice.toLocaleString()}
                </span>
              )}
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded tabular-nums ${
                  effectiveStock <= 0
                    ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                    : effectiveStock <= 5
                      ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {effectiveStock > 0 ? t(`স্টক: ${effectiveStock}`, `Stock: ${effectiveStock}`) : t('স্টক আউট', 'Out of Stock')}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => toggleWishlist(product.id)}
                className={`p-2 rounded-lg border transition-colors cursor-pointer ${
                  isWishlisted
                    ? 'border-rose-300 bg-rose-50 text-rose-500 dark:bg-rose-950/40'
                    : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:text-rose-500'
                }`}
                title="Wishlist"
              >
                <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-rose-500' : ''}`} />
              </button>

              <button
                disabled={effectiveStock <= 0}
                onClick={handleQuickAdd}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
                  effectiveStock <= 0
                    ? 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                    : 'storefront-btn-primary bg-slate-900 hover:bg-emerald-600 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-emerald-500 text-white cursor-pointer'
                }`}
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>{effectiveStock <= 0 ? t('স্টক শেষ', 'Out of Stock') : t('কার্টে যোগ করুন', 'Add to Cart')}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Grid Mode (Optimized for 5, 6, 7, 8 columns on high-res)
  return (
    <div className="group relative flex flex-col justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden hover:shadow-lg transition-all duration-200">
      {/* Product Image Area */}
      <div
        data-testid="product-card-image"
        onClick={handleCardClick}
        className="relative w-full aspect-square bg-slate-100 dark:bg-slate-800 overflow-hidden cursor-pointer"
      >
        <img
          src={product.image}
          alt={product.name[lang]}
          referrerPolicy="no-referrer"
          onError={handleProductImageError}
          className="w-full h-full object-cover"
        />

        {/* Badge */}
        {product.badge && (
          <div className="storefront-product-tag absolute top-2 left-2 bg-emerald-600/90 backdrop-blur-xs text-white text-[10px] font-bold px-2 py-0.5 rounded shadow-sm">
            {product.badge[lang]}
          </div>
        )}

        {/* Smart Bundle / Bulk Save indicator */}
        {(isSmartBundle || hasBulkSavings) && (
          <div className="absolute bottom-2 left-2 flex items-center gap-1">
            {isSmartBundle && (
              <span className="inline-flex items-center gap-1 bg-indigo-600/90 backdrop-blur-xs text-white text-[9px] font-bold px-1.5 py-0.5 rounded shadow-sm">
                <Layers className="w-2.5 h-2.5" />
                {t('বান্ডেল', 'Bundle')}
              </span>
            )}
            {hasBulkSavings && (
              <span className="inline-flex items-center gap-0.5 bg-amber-500/95 backdrop-blur-xs text-slate-950 text-[9px] font-extrabold px-1.5 py-0.5 rounded shadow-sm">
                {t('বাল্ক ছাড়', 'Bulk Save')}
              </span>
            )}
          </div>
        )}

        {/* Wishlist Floating Button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            toggleWishlist(product.id);
          }}
          className={`absolute top-2 right-2 p-1.5 rounded-full backdrop-blur-xs shadow-sm transition-transform cursor-pointer ${
            isWishlisted
              ? 'bg-white text-rose-500'
              : 'bg-white/80 dark:bg-slate-900/80 text-slate-500 hover:text-rose-500 hover:scale-110'
          }`}
          title="Wishlist"
        >
          <Heart className={`w-3.5 h-3.5 ${isWishlisted ? 'fill-rose-500' : ''}`} />
        </button>
      </div>

      {/* Info Area */}
      <div className="p-3 flex-1 flex flex-col justify-between">
        <div>
          {/* Category & Dynamic Rating + Reviews */}
          <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1 gap-1">
            <span className="truncate max-w-[100px]">{product.categoryName[lang]}</span>
            <div className="flex items-center gap-1 text-amber-500 font-medium shrink-0">
              <Star className="w-3 h-3 fill-amber-400" />
              <span className="tabular-nums">{Number(product.rating || 0).toFixed(1)}</span>
              <span className="text-[10px] text-slate-400 tabular-nums">({product.reviewCount || 0})</span>
            </div>
          </div>

          {/* Title */}
          <h3
            onClick={handleCardClick}
            className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 hover:text-emerald-600 dark:hover:text-emerald-400 cursor-pointer transition-colors line-clamp-2 leading-snug"
          >
            {product.name[lang]}
          </h3>
          <div className="flex items-center justify-between gap-1 mt-1 text-[10px] font-medium tabular-nums">
            <span className="text-emerald-600 dark:text-emerald-400">
              {Number(product.salesCount || 0).toLocaleString()} {t('বিক্রি', 'sold')}
            </span>
            <span
              className={
                effectiveStock <= 0
                  ? 'text-rose-600 dark:text-rose-400 font-bold'
                  : effectiveStock <= 5
                    ? 'text-amber-600 dark:text-amber-400 font-bold'
                    : 'text-slate-400'
              }
            >
              {effectiveStock > 0 ? t(`স্টক ${effectiveStock}`, `${effectiveStock} left`) : t('স্টক শেষ', 'Sold out')}
            </span>
          </div>
          {product.showSeenStats !== false && (
            <div
              data-testid="card-seen-stats"
              className="flex items-center gap-1 mt-1 text-[10px] text-slate-400 tabular-nums"
            >
              <Eye className="w-3 h-3 shrink-0" />
              <span className="truncate">
                {Number(product.totalSeen || 0).toLocaleString()} {t('ভিউ', 'seen')} · {Number(product.todaySeen || 0).toLocaleString()} {t('আজ', 'today')}
              </span>
            </div>
          )}
        </div>

        {/* Price & Action */}
        <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex flex-col">
            <span className="text-sm font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">
              ৳{displayPrice.toLocaleString()}
            </span>
            {displayCompareAtPrice && (
              <span className="text-[10px] text-slate-400 line-through tabular-nums">
                ৳{displayCompareAtPrice.toLocaleString()}
              </span>
            )}
          </div>

          <button
            disabled={effectiveStock <= 0}
            onClick={handleQuickAdd}
            className={`p-2 rounded-lg transition-colors shadow-sm ${
              effectiveStock <= 0
                ? 'bg-slate-200 text-slate-400 dark:bg-slate-800 cursor-not-allowed'
                : 'storefront-btn-primary bg-slate-900 text-white hover:bg-emerald-600 dark:bg-slate-800 dark:hover:bg-emerald-500 cursor-pointer'
            }`}
            title={effectiveStock <= 0 ? t('স্টক শেষ', 'Out of Stock') : t('কার্টে যোগ করুন', 'Add to Cart')}
            aria-label={effectiveStock <= 0 ? t('স্টক শেষ', 'Out of Stock') : t('কার্টে যোগ করুন', 'Add to Cart')}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
