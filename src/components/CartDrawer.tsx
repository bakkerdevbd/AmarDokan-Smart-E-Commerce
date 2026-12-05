import React, { useState } from 'react';
import { useStore } from '../context/StoreContext';
import {
  ShoppingBag,
  Trash2,
  Plus,
  Minus,
  ArrowRight,
  ChevronLeft,
  Tag,
  X,
  Check,
  Layers,
  Sparkles
} from 'lucide-react';
import { handleProductImageError, resolveVariantGroupLabel, translateVariantValue } from '../utils/localization';
import { TrustCheckoutBadge } from './TrustCheckoutBadge';

export const CartDrawer: React.FC = () => {
  const {
    cart,
    cartTotal,
    cartCount,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    setCurrentView,
    activePublicCoupons,
    appliedCoupon,
    applyCouponCode,
    removeCoupon,
    storeSettings,
    lang,
    t
  } = useStore();

  const [couponInput, setCouponInput] = useState(appliedCoupon?.code || '');
  const [couponError, setCouponError] = useState<string | null>(null);
  const [isApplyingCoupon, setIsApplyingCoupon] = useState(false);

  const isCouponEnabled = storeSettings?.isCouponEnabled !== false;

  const handleApplyCoupon = async (codeOverride?: string) => {
    const code = (codeOverride ?? couponInput).trim();
    if (!code) return;
    setCouponError(null);
    setIsApplyingCoupon(true);
    try {
      const res = await applyCouponCode(code);
      if (res.valid) {
        setCouponInput(res.code);
      } else {
        setCouponError(
          lang === 'bn'
            ? (res.messageBn || 'কুপন কোডটি প্রয়োগ করা যায়নি।')
            : (res.messageEn || 'Coupon could not be applied.')
        );
      }
    } finally {
      setIsApplyingCoupon(false);
    }
  };

  if (cart.length === 0) {
    return (
      <div className="py-20 text-center max-w-md mx-auto">
        <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 mx-auto flex items-center justify-center mb-4">
          <ShoppingBag className="w-8 h-8" />
        </div>
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          {t('আপনার কার্ট খালি রয়েছে', 'Your Shopping Cart is Empty')}
        </h2>
        <p className="text-xs text-slate-500 mt-1 mb-6">
          {t('পছন্দের পণ্যগুলো কার্টে যোগ করে সহজে কেনাকাটা করুন।', 'Browse our catalog and add your favorite items to cart.')}
        </p>
        <button
          onClick={() => setCurrentView('store')}
          className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold cursor-pointer shadow-sm"
        >
          {t('শপিং শুরু করুন', 'Explore Products')}
        </button>
      </div>
    );
  }

  const discountAmount = isCouponEnabled && appliedCoupon ? Number(appliedCoupon.discountAmount || 0) : 0;
  const netSubtotal = Math.max(0, cartTotal - (appliedCoupon?.freeShipping ? 0 : discountAmount));

  return (
    <div className="py-6 max-w-3xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setCurrentView('store')}
            className="p-1 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <h1 className="text-xl font-black text-slate-900 dark:text-white">
            {t('শপিং ব্যাগ', 'Shopping Bag')} ({cartCount} {t('টি আইটেম', 'items')})
          </h1>
        </div>

        <button
          onClick={clearCart}
          className="text-xs text-rose-500 hover:underline cursor-pointer flex items-center gap-1"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>{t('সব মুছে ফেলুন', 'Clear All')}</span>
        </button>
      </div>

      {/* Items List */}
      <div className="space-y-3 sm:space-y-4">
        {cart.map((item, index) => (
          <div
            key={`${item.product.id}-${item.selectedColor || ''}-${item.selectedSize || ''}-${index}`}
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 p-3.5 sm:p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs"
          >
            <div className="flex items-start gap-3 min-w-0">
              <img
                src={item.product.image}
                alt={item.product.name[lang]}
                onError={handleProductImageError}
                className="w-16 h-16 rounded-lg object-cover bg-slate-100 dark:bg-slate-800 shrink-0"
              />
              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  {item.product.name[lang]}
                </h3>

                {/* Variant Attributes badges (Color & Size) */}
                {(item.selectedColor || item.selectedSize) && (
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-300 mt-1 font-medium">
                    {item.selectedColor && (
                      <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700">
                        {resolveVariantGroupLabel(item.product.option1Label, 'কালার', 'Color', lang)}: {translateVariantValue(item.selectedColor, lang, 'color')}
                      </span>
                    )}
                    {item.selectedSize && (
                      <span className="px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-bold">
                        {resolveVariantGroupLabel(item.product.option2Label, 'সাইজ', 'Size', lang)}: {translateVariantValue(item.selectedSize, lang, 'size')}
                      </span>
                    )}
                  </div>
                )}

                {item.appliedBulkTierLabel && (
                  <span className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-[10px] font-bold">
                    <Sparkles className="w-2.5 h-2.5" />
                    <span>{item.appliedBulkTierLabel}</span>
                  </span>
                )}

                {item.bundleSelections && item.bundleSelections.length > 0 && (
                  <div className="mt-1.5 space-y-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    <div className="flex items-center gap-1 font-semibold text-indigo-600 dark:text-indigo-400">
                      <Layers className="w-3 h-3" />
                      <span>{t('স্মার্ট বান্ডেল আইটেম:', 'Included Bundle Items:')}</span>
                    </div>
                    {item.bundleSelections.map(sel => (
                      <div key={sel.productId} className="pl-4 truncate">
                        • {sel.qty} × {lang === 'bn' ? (sel.titleBn || sel.nameBn || sel.titleEn || sel.nameEn) : (sel.titleEn || sel.nameEn || sel.titleBn || sel.nameBn)}
                      </div>
                    ))}
                  </div>
                )}

                {item.customization && (item.customization.mainImage || (item.customization.extraImages?.length ?? 0) > 0 || item.customization.noteText) && (
                  <div
                    data-testid="cart-item-customization"
                    className="mt-2 p-2 rounded-lg bg-emerald-50/60 dark:bg-emerald-950/25 border border-emerald-200/70 dark:border-emerald-800/50 space-y-1.5"
                  >
                    <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 block">
                      {t('কাস্টমাইজেশন তথ্য:', 'Custom Personalization:')}
                    </span>
                    {(item.customization.mainImage || (item.customization.extraImages?.length ?? 0) > 0) && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {item.customization.mainImage && (
                          <img
                            src={item.customization.mainImage}
                            alt="Custom Main"
                            className="w-9 h-9 rounded object-cover border-2 border-emerald-500"
                            title={t('মূল ছবি', 'Main Image')}
                          />
                        )}
                        {item.customization.extraImages?.map((imgUrl, eIdx) => (
                          <img
                            key={eIdx}
                            src={imgUrl}
                            alt={`Custom Extra ${eIdx + 1}`}
                            className="w-9 h-9 rounded object-cover border border-slate-200 dark:border-slate-700"
                          />
                        ))}
                      </div>
                    )}
                    {item.customization.noteText && (
                      <p className="text-[11px] text-slate-700 dark:text-slate-300 break-words">
                        <span className="font-semibold">{t('নোট:', 'Note:')}</span> {item.customization.noteText}
                      </p>
                    )}
                  </div>
                )}

                <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                  {item.product.categoryName[lang]}
                </p>

                <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400 tabular-nums mt-1">
                  ৳{item.unitPrice.toLocaleString()}
                </div>
              </div>
            </div>

            {/* Quantity Stepper & Subtotal */}
            <div className="flex items-center justify-between sm:justify-end gap-3 sm:gap-5 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 dark:border-slate-800 shrink-0">
              <div className="flex items-center border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden bg-slate-50 dark:bg-slate-800">
                <button
                  onClick={() => updateCartQuantity(index, item.quantity - 1)}
                  aria-label={t('পরিমাণ কমান', 'Decrease quantity')}
                  className="p-1.5 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <span className="w-8 text-center text-xs font-bold tabular-nums text-slate-900 dark:text-white">
                  {item.quantity}
                </span>
                <button
                  onClick={() => updateCartQuantity(index, item.quantity + 1)}
                  aria-label={t('পরিমাণ বাড়ান', 'Increase quantity')}
                  className="p-1.5 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>

              <div className="flex items-center gap-3">
                <div className="text-sm font-black text-slate-900 dark:text-white tabular-nums min-w-[70px] text-right">
                  ৳{(item.unitPrice * item.quantity).toLocaleString()}
                </div>

                <button
                  onClick={() => removeFromCart(index)}
                  className="p-1.5 text-slate-400 hover:text-rose-500 transition-colors cursor-pointer"
                  aria-label={t('আইটেম সরান', 'Remove Item')}
                  title="Remove Item"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Coupon Code Application Box (When Enabled by Admin) */}
      {isCouponEnabled && (
        <div className="mt-5 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5 text-emerald-600" />
              <span>{t('কুপন বা প্রোমো কোড', 'Apply Promo / Coupon Code')}</span>
            </span>
            {appliedCoupon && (
              <button
                type="button"
                onClick={() => {
                  removeCoupon();
                  setCouponInput('');
                  setCouponError(null);
                }}
                className="text-[11px] font-bold text-rose-600 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3 h-3" />
                <span>{t('কুপন সরান', 'Remove')}</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              data-testid="cart-coupon-input"
              value={couponInput}
              onChange={e => setCouponInput(e.target.value.toUpperCase())}
              placeholder={t('কুপন কোড লিখুন (যেমন: WELCOME10)', 'Enter coupon code (e.g. WELCOME10)')}
              className="flex-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono font-bold uppercase text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
            />
            <button
              type="button"
              data-testid="cart-apply-coupon-btn"
              disabled={isApplyingCoupon || !couponInput.trim()}
              onClick={() => handleApplyCoupon()}
              className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-emerald-600 dark:bg-emerald-600 dark:hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold cursor-pointer transition-colors"
            >
              {isApplyingCoupon ? t('যাচাই হচ্ছে...', 'Applying...') : t('প্রয়োগ করুন', 'Apply')}
            </button>
          </div>

          {appliedCoupon && (
            <div
              data-testid="cart-coupon-success"
              className="text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-3 py-1.5 rounded-lg flex items-center justify-between gap-2"
            >
              <span className="flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5" />
                <span>{lang === 'bn' ? (appliedCoupon.messageBn || appliedCoupon.code) : (appliedCoupon.messageEn || appliedCoupon.code)}</span>
              </span>
              <span className="font-mono font-extrabold">
                {appliedCoupon.freeShipping ? t('ফ্রি ডেলিভারি', 'FREE SHIPPING') : `-৳${appliedCoupon.discountAmount.toLocaleString()}`}
              </span>
            </div>
          )}

          {couponError && (
            <p className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">{couponError}</p>
          )}

          {activePublicCoupons.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[10px] text-slate-400 font-semibold">{t('চলমান অফার:', 'Available:')}</span>
              {activePublicCoupons.slice(0, 4).map(cp => (
                <button
                  key={cp.id}
                  type="button"
                  onClick={() => {
                    setCouponInput(cp.code);
                    handleApplyCoupon(cp.code);
                  }}
                  className="px-2 py-0.5 rounded border border-dashed border-emerald-400 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 text-[10px] font-mono font-bold hover:bg-emerald-100 cursor-pointer"
                >
                  {cp.code} (
                  {cp.discountType === 'percentage'
                    ? `${cp.discountValue}%`
                    : cp.discountType === 'free_shipping'
                      ? t('ফ্রি শিপিং', 'Free Ship')
                      : `৳${cp.discountValue}`}
                  )
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Cart Footer / Checkout CTA */}
      <div className="mt-6 p-5 rounded-xl bg-slate-100 dark:bg-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="space-y-0.5">
          <span className="text-xs text-slate-500 dark:text-slate-400 block">
            {discountAmount > 0 && !appliedCoupon?.freeShipping
              ? t('ছাড় পরবর্তী মূল্য', 'Subtotal after discount')
              : t('মোট পণ্য মূল্য', 'Subtotal')}
          </span>
          <div className="flex items-baseline gap-2.5">
            <span className="text-2xl font-black text-slate-900 dark:text-white tabular-nums">
              ৳{netSubtotal.toLocaleString()}
            </span>
            {discountAmount > 0 && !appliedCoupon?.freeShipping && (
              <span className="text-xs text-slate-400 line-through tabular-nums">
                ৳{cartTotal.toLocaleString()}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <button
            onClick={() => setCurrentView('store')}
            className="flex-1 sm:flex-none px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-700 cursor-pointer"
          >
            {t('আরও কেনাকাটা', 'Continue Shopping')}
          </button>

          <button
            onClick={() => setCurrentView('checkout')}
            className="storefront-btn-primary flex-1 sm:flex-none flex items-center justify-center gap-2 px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-md cursor-pointer"
          >
            <span>{t('চেকআউটে যান', 'Proceed to Checkout')}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <TrustCheckoutBadge variant="compact" className="mt-4" />
    </div>
  );
};
