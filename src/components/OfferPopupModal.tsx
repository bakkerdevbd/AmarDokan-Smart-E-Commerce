import React, { useEffect, useState } from 'react';
import { X, Tag, Sparkles, ArrowRight, Check } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { OfferPopupConfig } from '../types/ecommerce';
import { isValidOfferActionUrl, isValidOfferImageUrl } from '../utils/promotions';

interface OfferPopupModalProps {
  previewOffer?: OfferPopupConfig | null;
  onClosePreview?: () => void;
}

const SESSION_DISMISSED_KEY = 'amardokan_offer_popup_dismissed_v1';

export const OfferPopupModal: React.FC<OfferPopupModalProps> = ({
  previewOffer = null,
  onClosePreview,
}) => {
  const {
    activeOfferPopup,
    isOfferPopupOpen,
    setIsOfferPopupOpen,
    storeSettings,
    currentView,
    setCurrentView,
    setSelectedCategory,
    products,
    setSelectedProduct,
    applyCouponCode,
    lang,
    t,
  } = useStore();

  const [couponNotice, setCouponNotice] = useState<string | null>(null);
  const [applying, setApplying] = useState(false);

  const isPreviewMode = Boolean(previewOffer);
  const popupOffer = previewOffer || activeOfferPopup;
  const shouldBeVisible = isPreviewMode ? true : Boolean(isOfferPopupOpen && popupOffer);

  // Auto-open active storefront offer popup after configured delaySeconds
  useEffect(() => {
    if (isPreviewMode) return;
    if (!activeOfferPopup) return;
    if (storeSettings?.isOfferPopupEnabled === false) return;
    if (currentView === 'admin' || currentView === 'payment-gateway') return;

    if (activeOfferPopup.showOncePerSession !== false && typeof sessionStorage !== 'undefined') {
      const seenId = sessionStorage.getItem(SESSION_DISMISSED_KEY);
      if (seenId === String(activeOfferPopup.id)) {
        return;
      }
    }

    const delayMs = Math.max(0, Number(activeOfferPopup.delaySeconds || 0)) * 1000;
    const timer = window.setTimeout(() => {
      setIsOfferPopupOpen(true);
    }, delayMs);

    return () => window.clearTimeout(timer);
  }, [
    isPreviewMode,
    activeOfferPopup?.id,
    activeOfferPopup?.delaySeconds,
    activeOfferPopup?.showOncePerSession,
    storeSettings?.isOfferPopupEnabled,
    currentView,
  ]);

  const handleClose = () => {
    setCouponNotice(null);
    if (isPreviewMode && onClosePreview) {
      onClosePreview();
      return;
    }
    if (activeOfferPopup && typeof sessionStorage !== 'undefined') {
      try {
        sessionStorage.setItem(SESSION_DISMISSED_KEY, String(activeOfferPopup.id));
      } catch {}
    }
    setIsOfferPopupOpen(false);
  };

  if (!shouldBeVisible || !popupOffer) {
    return null;
  }

  const badgeText = lang === 'bn' ? (popupOffer.badgeBn || popupOffer.badgeEn) : (popupOffer.badgeEn || popupOffer.badgeBn);
  const titleText = lang === 'bn' ? (popupOffer.titleBn || popupOffer.titleEn) : (popupOffer.titleEn || popupOffer.titleBn);
  const subtitleText = lang === 'bn' ? (popupOffer.subtitleBn || popupOffer.subtitleEn) : (popupOffer.subtitleEn || popupOffer.subtitleBn);
  const ctaText =
    lang === 'bn'
      ? (popupOffer.buttonTextBn?.trim() || 'অফারটি নিন')
      : (popupOffer.buttonTextEn?.trim() || 'Get Offer');
  const hasImage = Boolean(popupOffer.imageUrl && isValidOfferImageUrl(popupOffer.imageUrl));

  const handleGetOfferClick = async () => {
    if (isPreviewMode) {
      setCouponNotice(
        popupOffer.couponCode
          ? t(`প্রিভিউ মোড: কুপন ${popupOffer.couponCode} প্রয়োগ হবে।`, `Preview mode: Coupon ${popupOffer.couponCode} will be applied.`)
          : t('প্রিভিউ মোড: অফার অ্যাকশন কাজ করছে!', 'Preview mode: Get Offer action ready!')
      );
      return;
    }

    if (popupOffer.couponCode) {
      setApplying(true);
      try {
        const res = await applyCouponCode(popupOffer.couponCode);
        if (res.valid) {
          setCouponNotice(
            lang === 'bn'
              ? (res.messageBn || `কুপন ${popupOffer.couponCode} প্রয়োগ হয়েছে!`)
              : (res.messageEn || `Coupon ${popupOffer.couponCode} applied!`)
          );
        } else {
          // Persist coupon code for checkout once user adds items
          try {
            localStorage.setItem('amardokan_pending_coupon_code', popupOffer.couponCode);
          } catch {}
          setCouponNotice(
            t(
              `কুপন কোড ${popupOffer.couponCode} সংরক্ষিত হয়েছে! কার্টে পণ্য যোগ করলেই ছাড় প্রয়োগ হবে।`,
              `Coupon ${popupOffer.couponCode} saved! Add items to apply discount.`
            )
          );
        }
      } finally {
        setApplying(false);
      }
    }

    if (typeof sessionStorage !== 'undefined') {
      try {
        sessionStorage.setItem(SESSION_DISMISSED_KEY, String(popupOffer.id));
      } catch {}
    }

    const target = (popupOffer.buttonUrl || '').trim();
    const delayRedirect = popupOffer.couponCode ? 700 : 120;

    window.setTimeout(() => {
      setIsOfferPopupOpen(false);
      setCouponNotice(null);

      if (!target || !isValidOfferActionUrl(target)) return;

      if (target.startsWith('category:')) {
        const catId = target.slice('category:'.length).trim();
        setSelectedCategory(catId || null);
        setCurrentView('store');
      } else if (target.startsWith('product:')) {
        const prodId = target.slice('product:'.length).trim();
        const found = products.find(p => p.id === prodId || p.slug === prodId);
        if (found) {
          setSelectedProduct(found);
          setCurrentView('product-detail');
        }
      } else if (target === '/cart') {
        setCurrentView('cart');
      } else if (target === '/checkout') {
        setCurrentView('checkout');
      } else if (target.startsWith('#')) {
        setCurrentView('store');
        const elId = target.slice(1);
        window.setTimeout(() => {
          document.getElementById(elId)?.scrollIntoView({ behavior: 'smooth' });
        }, 80);
      } else if (target.startsWith('/')) {
        setCurrentView('store');
      } else if (/^https?:\/\//i.test(target)) {
        window.location.assign(target);
      }
    }, delayRedirect);
  };

  return (
    <div
      data-testid="offer-popup-modal"
      role="dialog"
      aria-modal="true"
      aria-label={titleText || t('বিশেষ অফার', 'Special Offer')}
      onClick={handleClose}
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn"
    >
      <div
        onClick={e => e.stopPropagation()}
        className="relative w-full max-w-lg rounded-3xl overflow-hidden bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl"
      >
        {/* Close Button */}
        <button
          type="button"
          data-testid="close-offer-popup-btn"
          onClick={handleClose}
          aria-label={t('অফার পপ-আপ বন্ধ করুন', 'Close offer popup')}
          className="absolute top-3 right-3 z-20 w-8 h-8 rounded-full bg-slate-900/75 hover:bg-slate-900 text-white flex items-center justify-center backdrop-blur-sm transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Image Header */}
        {hasImage && (
          <div className="relative w-full aspect-[16/9] bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <img
              data-testid="offer-popup-image"
              src={popupOffer.imageUrl}
              alt={titleText || 'Promotional Offer'}
              className="w-full h-full object-cover"
            />
            {badgeText && (
              <span className="absolute top-3.5 left-3.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-extrabold shadow-md">
                <Sparkles className="w-3 h-3" />
                <span>{badgeText}</span>
              </span>
            )}
          </div>
        )}

        {/* Copy & CTA Body */}
        <div className="p-5 sm:p-6 space-y-4 text-center">
          {!hasImage && badgeText && (
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[11px] font-extrabold">
              <Sparkles className="w-3 h-3" />
              <span>{badgeText}</span>
            </span>
          )}

          {titleText && (
            <h2
              data-testid="offer-popup-title"
              className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight leading-snug"
            >
              {titleText}
            </h2>
          )}

          {subtitleText && (
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-md mx-auto">
              {subtitleText}
            </p>
          )}

          {popupOffer.couponCode && (
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-dashed border-emerald-400 dark:border-emerald-700">
              <Tag className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                {t('কুপন কোড:', 'Coupon Code:')}
              </span>
              <span
                data-testid="offer-popup-coupon-code"
                className="font-mono text-xs font-black text-emerald-700 dark:text-emerald-300 tracking-wider"
              >
                {popupOffer.couponCode}
              </span>
            </div>
          )}

          {couponNotice && (
            <div
              data-testid="offer-popup-notice"
              className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <Check className="w-3.5 h-3.5 shrink-0" />
              <span>{couponNotice}</span>
            </div>
          )}

          <div className="pt-1 flex flex-col sm:flex-row items-center gap-2.5">
            <button
              type="button"
              data-testid="offer-popup-get-offer-btn"
              disabled={applying}
              onClick={handleGetOfferClick}
              className="w-full py-3 px-6 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-extrabold shadow-lg shadow-emerald-600/25 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>{ctaText}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
