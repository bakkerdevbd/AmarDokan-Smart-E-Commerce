import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useStore } from '../context/StoreContext';
import {
  Star,
  ShoppingBag,
  Heart,
  Truck,
  RotateCcw,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  Check,
  Palette,
  Maximize2,
  ZoomIn,
  ZoomOut,
  X,
  Move,
  Eye,
  Play,
  Layers,
  Tag,
  Sparkles,
  UploadCloud,
  AlertCircle
} from 'lucide-react';
import { TrustCheckoutBadge } from './TrustCheckoutBadge';
import {
  buildBulkSavingsPreviewCards,
  calculateBundleAvailableStock,
  calculateBundlePricing,
  resolveBulkSavingsTier,
} from '../utils/bundlePricing';
import { handleProductImageError, resolveVariantGroupLabel, translateVariantValue } from '../utils/localization';
import {
  calculateMagnifierPosition,
  clampPanOffset,
  MagnifierCoordinates,
  shouldEnableProductZoom,
  stepPopupZoom
} from '../utils/detailZoom';
import { buildYouTubeEmbedUrl, buildYouTubeThumbnailUrl } from '../utils/youtube';
import {
  compressCustomImageFile,
  isProductCustomizationActive,
  sanitizeCartItemCustomization,
  validateRequiredCustomization,
} from '../utils/customization';
import { DirectWhatsappOrderModal, WhatsappBrandIcon } from './DirectWhatsappOrderModal';
import {
  getDirectWhatsappButtonLabel,
  isDirectWhatsappOrderEnabled,
} from '../utils/whatsappOrder';

export const ProductDetailView: React.FC = () => {
  const {
    selectedProduct,
    setCurrentView,
    addToCart,
    wishlist,
    toggleWishlist,
    t,
    lang,
    products,
    storeSettings
  } = useStore();

  // Find latest product data from catalog state
  const p = products.find(prod => prod.id === selectedProduct?.id) || selectedProduct;

  const [quantity, setQuantity] = useState(1);
  const [selectedColor, setSelectedColor] = useState<string | undefined>(undefined);
  const [selectedSize, setSelectedSize] = useState<string | undefined>(undefined);
  const [activeImage, setActiveImage] = useState<string>(p?.image || '');
  const [activeMediaMode, setActiveMediaMode] = useState<'image' | 'video'>('image');
  const [addedNotice, setAddedNotice] = useState(false);
  const [bundleItemQtys, setBundleItemQtys] = useState<Record<string, number>>({});

  // Admin-controlled Product Detail Magnifier & Popup Zoom Lightbox states
  const isZoomEnabled = shouldEnableProductZoom(storeSettings);
  const mainImageBoxRef = useRef<HTMLDivElement>(null);
  const lightboxStageRef = useRef<HTMLDivElement>(null);
  const dragStartRef = useRef<{ x: number; y: number; originX: number; originY: number; moved: boolean } | null>(null);

  const [magnifierCoords, setMagnifierCoords] = useState<MagnifierCoordinates | null>(null);
  const [isHoveringMagnifier, setIsHoveringMagnifier] = useState(false);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [lightboxScale, setLightboxScale] = useState(1);
  const [lightboxPan, setLightboxPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDraggingPan, setIsDraggingPan] = useState(false);

  // Customer Product Customization (Photo Uploads + Note) states
  const [customMainImage, setCustomMainImage] = useState<string>('');
  const [customExtraImages, setCustomExtraImages] = useState<string[]>([]);
  const [customNoteText, setCustomNoteText] = useState<string>('');
  const [customValidationError, setCustomValidationError] = useState<string | null>(null);
  const [isCompressingUpload, setIsCompressingUpload] = useState(false);
  const [isDragOverMain, setIsDragOverMain] = useState(false);
  const [isDragOverExtra, setIsDragOverExtra] = useState(false);
  const [isWhatsappOrderOpen, setIsWhatsappOrderOpen] = useState(false);
  const mainFileInputRef = useRef<HTMLInputElement>(null);
  const extraFileInputRef = useRef<HTMLInputElement>(null);

  const showDirectWhatsappOrder = isDirectWhatsappOrderEnabled(storeSettings);
  const directWhatsappLabel = getDirectWhatsappButtonLabel(storeSettings, lang);

  const galleryImages = useMemo(() => {
    if (!p) return [];
    const list = [p.image, ...(p.images || [])].filter((u): u is string => Boolean(u && u.trim()));
    return Array.from(new Set(list));
  }, [p?.image, p?.images]);

  const youtubeEmbedUrl = useMemo(() => buildYouTubeEmbedUrl(p?.videoUrl), [p?.videoUrl]);
  const youtubeThumbUrl = useMemo(() => buildYouTubeThumbnailUrl(p?.videoUrl), [p?.videoUrl]);
  const isShowingVideo = activeMediaMode === 'video' && Boolean(youtubeEmbedUrl);

  const displayImage = activeImage || p?.image || '';
  const activeImageIndex = Math.max(0, galleryImages.indexOf(displayImage));

  const closeLightbox = useCallback(() => {
    setIsLightboxOpen(false);
    setLightboxScale(1);
    setLightboxPan({ x: 0, y: 0 });
    setIsDraggingPan(false);
    dragStartRef.current = null;
  }, []);

  const openLightbox = useCallback(() => {
    if (!isZoomEnabled || isShowingVideo) return;
    setIsHoveringMagnifier(false);
    setMagnifierCoords(null);
    setLightboxScale(1);
    setLightboxPan({ x: 0, y: 0 });
    setIsLightboxOpen(true);
  }, [isZoomEnabled, isShowingVideo]);

  const navigateLightboxImage = useCallback((direction: -1 | 1) => {
    if (galleryImages.length <= 1) return;
    const nextIdx = (activeImageIndex + direction + galleryImages.length) % galleryImages.length;
    setActiveImage(galleryImages[nextIdx]);
    setLightboxScale(1);
    setLightboxPan({ x: 0, y: 0 });
  }, [activeImageIndex, galleryImages]);

  useEffect(() => {
    if (!isZoomEnabled) {
      setIsHoveringMagnifier(false);
      setMagnifierCoords(null);
      closeLightbox();
    }
  }, [isZoomEnabled, closeLightbox]);

  useEffect(() => {
    if (!isLightboxOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeLightbox();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        navigateLightboxImage(-1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        navigateLightboxImage(1);
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        setLightboxScale(prev => stepPopupZoom(prev, 0.5));
      } else if (e.key === '-') {
        e.preventDefault();
        setLightboxScale(prev => {
          const next = stepPopupZoom(prev, -0.5);
          if (next <= 1) setLightboxPan({ x: 0, y: 0 });
          return next;
        });
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isLightboxOpen, closeLightbox, navigateLightboxImage]);

  // Compute active variant and dynamic price whenever color or size changes (Synchronous via useMemo)
  const activeVariant = useMemo(() => {
    if (!p || !p.variants || p.variants.length === 0) {
      return undefined;
    }

    if (selectedColor && selectedSize) {
      const dualMatch = p.variants.find(v => {
        const colorMatch = v.color && v.color.trim().toLowerCase() === selectedColor.trim().toLowerCase();
        const sizeMatch = v.size && v.size.trim().toLowerCase() === selectedSize.trim().toLowerCase();
        return colorMatch && sizeMatch;
      });
      if (dualMatch) return dualMatch;
    }

    if (selectedSize) {
      const sizeMatch = p.variants.find(v => {
        const colorMatch = selectedColor && v.color ? v.color.trim().toLowerCase() === selectedColor.trim().toLowerCase() : true;
        const sizeMatch = v.size && v.size.trim().toLowerCase() === selectedSize.trim().toLowerCase();
        return colorMatch && sizeMatch;
      }) || p.variants.find(v => v.size && v.size.trim().toLowerCase() === selectedSize.trim().toLowerCase());
      if (sizeMatch) return sizeMatch;
    }

    if (selectedColor) {
      const colorMatch = p.variants.find(v => v.color && v.color.trim().toLowerCase() === selectedColor.trim().toLowerCase());
      if (colorMatch) return colorMatch;
    }

    return p.variants[0];
  }, [p, selectedColor, selectedSize]);

  // Dynamic Product SEO Meta Tags, OpenGraph, Browser Title, and JSON-LD Schema
  useEffect(() => {
    if (!p || typeof document === 'undefined') return;

    const storeBrand = lang === 'bn'
      ? (storeSettings?.storeNameBn || 'আমারদোকান')
      : (storeSettings?.storeNameEn || 'AmarDokan');
    const pageTitle = (p.metaTitle ? p.metaTitle : p.name[lang]) + ' | ' + storeBrand;
    document.title = pageTitle;

    const metaDesc = p.metaDescription || p.description[lang];
    const upsertMeta = (attr: 'name' | 'property', key: string, content: string) => {
      if (!content) return;
      let el = document.querySelector(`meta[${attr}="${key}"]`);
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.setAttribute('content', content);
    };

    upsertMeta('name', 'description', metaDesc);
    upsertMeta('property', 'og:title', pageTitle);
    upsertMeta('property', 'og:description', metaDesc);
    upsertMeta('property', 'og:image', p.image);
    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', pageTitle);
    upsertMeta('name', 'twitter:description', metaDesc);
    upsertMeta('name', 'twitter:image', p.image);
    if (p.metaKeywords) {
      upsertMeta('name', 'keywords', p.metaKeywords);
    }

    // Inject structured JSON-LD Product Schema
    const schemaId = 'product-jsonld-schema';
    let scriptEl = document.getElementById(schemaId) as HTMLScriptElement | null;
    if (!scriptEl) {
      scriptEl = document.createElement('script');
      scriptEl.id = schemaId;
      scriptEl.type = 'application/ld+json';
      document.head.appendChild(scriptEl);
    }
    const schemaData = {
      '@context': 'https://schema.org/',
      '@type': 'Product',
      name: p.name[lang],
      image: p.images && p.images.length > 0 ? p.images : [p.image],
      description: metaDesc,
      sku: activeVariant?.sku || p.sku,
      offers: {
        '@type': 'Offer',
        priceCurrency: 'BDT',
        price: activeVariant?.price ?? p.price,
        availability: (activeVariant?.stock ?? p.stock) > 0
          ? 'https://schema.org/InStock'
          : 'https://schema.org/OutOfStock',
      },
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: Number(p.rating || 4.8),
        reviewCount: Math.max(1, Number(p.reviewCount || 1)),
      },
    };
    scriptEl.textContent = JSON.stringify(schemaData);

    return () => {
      const existing = document.getElementById(schemaId);
      if (existing) existing.remove();
    };
  }, [p, lang, storeSettings, activeVariant]);

  // Initialize selected color, size, and active image when product changes and scroll to top
  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
    if (p) {
      const defaultColor = p.colors?.[0];
      const defaultSize = p.sizes?.[0];
      setSelectedColor(defaultColor);
      setSelectedSize(defaultSize);
      setActiveImage(p.image || p.images?.[0] || '');
      setActiveMediaMode('image');
      setIsHoveringMagnifier(false);
      setMagnifierCoords(null);
      setCustomMainImage('');
      setCustomExtraImages([]);
      setCustomNoteText('');
      setCustomValidationError(null);
      setIsDragOverMain(false);
      setIsDragOverExtra(false);
      if (p.productType === 'bundle' && p.bundleConfig?.items?.length) {
        const initQtys: Record<string, number> = {};
        for (const it of p.bundleConfig.items) {
          initQtys[String(it.productId)] = Math.max(1, Number(it.defaultQty) || 1);
        }
        setBundleItemQtys(initQtys);
      } else {
        setBundleItemQtys({});
      }
    }
  }, [p?.id]);

  if (!p) {
    return (
      <div className="py-20 text-center">
        <p className="text-slate-500">{t('কোনো পণ্য নির্বাচিত হয়নি।', 'No product selected.')}</p>
        <button
          onClick={() => setCurrentView('store')}
          className="mt-4 px-4 py-2 bg-emerald-600 text-white rounded-lg text-xs cursor-pointer"
        >
          {t('হোমে ফিরুন', 'Back to Home')}
        </button>
      </div>
    );
  }

  const isWishlisted = wishlist.includes(p.id);

  const isSmartBundle =
    p.productType === 'bundle' &&
    storeSettings?.isBundleEnabled !== false &&
    Boolean(p.bundleConfig?.enabled && p.bundleConfig.items.length > 0);

  const isBulkSystemEnabled = storeSettings?.isBulkSavingsEnabled !== false;

  const bundleSummary = isSmartBundle
    ? calculateBundlePricing({
        bundleConfig: p.bundleConfig,
        catalogProducts: products,
        customQuantities: bundleItemQtys,
        fallbackPrice: p.price,
      })
    : null;

  const baseUnitPrice = bundleSummary
    ? bundleSummary.finalPrice
    : (activeVariant?.price ?? p.price);

  const currentStock = isSmartBundle
    ? calculateBundleAvailableStock({
        product: p,
        catalogProducts: products,
        customQuantities: bundleItemQtys,
      })
    : Math.max(0, Number(activeVariant?.stock ?? p.stock ?? 0));

  const bulkMatch = resolveBulkSavingsTier({
    bulkConfig: p.bulkDiscountConfig,
    quantity,
    baseUnitPrice,
    isBulkSystemEnabled,
  });

  const bulkCards = buildBulkSavingsPreviewCards({
    bulkConfig: p.bulkDiscountConfig,
    baseUnitPrice,
    currentQuantity: quantity,
    lang,
    isBulkSystemEnabled,
  });

  const currentPrice = bulkMatch.unitPrice;
  const currentCompareAtPrice =
    bundleSummary && bundleSummary.regularPrice > currentPrice
      ? bundleSummary.regularPrice
      : (activeVariant?.compareAtPrice && activeVariant.compareAtPrice > currentPrice
          ? activeVariant.compareAtPrice
          : p.compareAtPrice && p.compareAtPrice > currentPrice
            ? p.compareAtPrice
            : undefined);
  const totalSales = Math.max(0, Number(p.salesCount ?? 0));

  useEffect(() => {
    setQuantity(prev => {
      if (currentStock <= 0) return 1;
      return Math.max(1, Math.min(prev, currentStock));
    });
  }, [currentStock, activeVariant?.id, p.id]);

  const isCustomizationSystemEnabled = storeSettings?.isCustomizationEnabled !== false;
  const customizationConfig = p.customizationConfig;
  const isCustomizationVisible = isProductCustomizationActive(customizationConfig, isCustomizationSystemEnabled);
  const maxExtraImagesAllowed = Math.min(10, Math.max(1, Number(customizationConfig?.maxExtraImages) || 4));

  const handleMainImageFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const file = Array.from(fileList).find(f => f.type.startsWith('image/')) || fileList[0];
    if (!file) return;
    setIsCompressingUpload(true);
    setCustomValidationError(null);
    try {
      const dataUrl = await compressCustomImageFile(file);
      if (dataUrl) setCustomMainImage(dataUrl);
    } catch {
      setCustomValidationError(t('ছবি প্রসেস করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।', 'Could not read the selected image file.'));
    } finally {
      setIsCompressingUpload(false);
      if (mainFileInputRef.current) mainFileInputRef.current.value = '';
    }
  };

  const handleExtraImageFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList).filter(f => f.type.startsWith('image/') || /\.(png|jpe?g|webp|gif)$/i.test(f.name));
    if (files.length === 0) return;
    const remainingSlots = Math.max(0, maxExtraImagesAllowed - customExtraImages.length);
    if (remainingSlots <= 0) {
      setCustomValidationError(
        t(`সর্বোচ্চ ${maxExtraImagesAllowed}টি অতিরিক্ত ছবি আপলোড করা যাবে।`, `Maximum ${maxExtraImagesAllowed} extra images allowed.`)
      );
      return;
    }
    setIsCompressingUpload(true);
    setCustomValidationError(null);
    try {
      const processed = (
        await Promise.all(files.slice(0, remainingSlots).map(file => compressCustomImageFile(file)))
      ).filter((u): u is string => Boolean(u));
      if (processed.length > 0) {
        setCustomExtraImages(prev => {
          const merged = [...prev];
          for (const url of processed) {
            if (!merged.includes(url) && merged.length < maxExtraImagesAllowed) {
              merged.push(url);
            }
          }
          return merged;
        });
      }
    } catch {
      setCustomValidationError(t('অতিরিক্ত ছবি পড়তে সমস্যা হয়েছে।', 'Could not process one or more selected images.'));
    } finally {
      setIsCompressingUpload(false);
      if (extraFileInputRef.current) extraFileInputRef.current.value = '';
    }
  };

  const buildCurrentCustomization = () => {
    if (!isCustomizationVisible || !customizationConfig) return undefined;
    return sanitizeCartItemCustomization(
      {
        mainImage: customizationConfig.allowMainImage ? customMainImage : undefined,
        extraImages: customizationConfig.allowExtraImages ? customExtraImages : undefined,
        noteText: customizationConfig.allowTextNote ? customNoteText : undefined,
      },
      maxExtraImagesAllowed
    );
  };

  const buildCartExtras = () => {
    const bundleSelections =
      isSmartBundle && bundleSummary
        ? bundleSummary.resolvedItems.map(it => ({
            productId: it.productId,
            titleBn: it.product?.name.bn || '',
            titleEn: it.product?.name.en || '',
            nameBn: it.product?.name.bn || '',
            nameEn: it.product?.name.en || '',
            sku: it.product?.sku,
            qty: it.qty,
            unitPrice: it.unitPrice,
            image: it.product?.image,
          }))
        : undefined;

    const appliedBulkTierLabel = bulkMatch.matchedTier
      ? (lang === 'bn' ? bulkMatch.matchedTier.labelBn : bulkMatch.matchedTier.labelEn) ||
        (lang === 'bn'
          ? `${bulkMatch.matchedTier.minQty}+ পিস সেভিংস`
          : `BUY ${bulkMatch.matchedTier.minQty}+ Savings`)
      : undefined;

    const customization = buildCurrentCustomization();

    return {
      ...(bundleSelections ? { bundleSelections, customUnitPrice: bundleSummary!.finalPrice } : {}),
      ...(appliedBulkTierLabel ? { appliedBulkTierLabel } : {}),
      ...(customization ? { customization } : {}),
    };
  };

  const handleStepBundleItemQty = (productId: string, nextVal: number, minItemQty: number, maxItemQty: number) => {
    if (!bundleSummary || !p.bundleConfig) return;
    const clamped = Math.min(maxItemQty, Math.max(minItemQty, nextVal));
    const currentTotal = bundleSummary.totalSelectedQty;
    const currentItemQty = bundleSummary.resolvedItems.find(it => it.productId === productId)?.qty ?? minItemQty;
    const candidateTotal = currentTotal - currentItemQty + clamped;
    if (p.bundleConfig.allMin && candidateTotal < p.bundleConfig.allMin) return;
    if (p.bundleConfig.allMax && candidateTotal > p.bundleConfig.allMax) return;
    setBundleItemQtys(prev => ({ ...prev, [productId]: clamped }));
  };

  const validateCustomizationBeforeAction = (): boolean => {
    if (!isCustomizationVisible || !customizationConfig) {
      setCustomValidationError(null);
      return true;
    }
    const candidate = buildCurrentCustomization();
    const res = validateRequiredCustomization({
      config: customizationConfig,
      customization: candidate,
      isCustomizationSystemEnabled,
      lang,
    });
    if (!res.ok) {
      setCustomValidationError(res.error);
      return false;
    }
    setCustomValidationError(null);
    return true;
  };

  const handleAdd = () => {
    if (currentStock <= 0) return;
    if (!validateCustomizationBeforeAction()) return;
    addToCart(p, Math.min(quantity, currentStock), selectedColor, selectedSize, activeVariant, buildCartExtras());
    setAddedNotice(true);
    setTimeout(() => setAddedNotice(false), 2000);
  };

  const handleBuyNow = () => {
    if (currentStock <= 0) return;
    if (!validateCustomizationBeforeAction()) return;
    addToCart(p, Math.min(quantity, currentStock), selectedColor, selectedSize, activeVariant, buildCartExtras());
    setCurrentView('checkout');
  };

  return (
    <div className="py-4 sm:py-6 pb-24 md:pb-8 max-w-5xl mx-auto">
      {/* Back button */}
      <button
        onClick={() => setCurrentView('store')}
        className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white mb-4 sm:mb-6 cursor-pointer"
      >
        <ChevronLeft className="w-4 h-4" />
        <span>{t('শপে ফিরে যান', 'Back to Catalog')}</span>
      </button>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-10 items-start">
        {/* Left: Product Image, Video & Gallery */}
        <div className="relative space-y-3">
          <div
            ref={mainImageBoxRef}
            data-testid="detail-main-image-box"
            onPointerEnter={e => {
              if (isShowingVideo || !isZoomEnabled || e.pointerType === 'touch' || !mainImageBoxRef.current) return;
              const rect = mainImageBoxRef.current.getBoundingClientRect();
              setIsHoveringMagnifier(true);
              setMagnifierCoords(
                calculateMagnifierPosition({
                  clientX: e.clientX,
                  clientY: e.clientY,
                  rect,
                  zoomFactor: 2.4,
                })
              );
            }}
            onPointerMove={e => {
              if (isShowingVideo || !isZoomEnabled || e.pointerType === 'touch' || !mainImageBoxRef.current) return;
              const rect = mainImageBoxRef.current.getBoundingClientRect();
              if (!isHoveringMagnifier) setIsHoveringMagnifier(true);
              setMagnifierCoords(
                calculateMagnifierPosition({
                  clientX: e.clientX,
                  clientY: e.clientY,
                  rect,
                  zoomFactor: 2.4,
                })
              );
            }}
            onPointerLeave={() => {
              setIsHoveringMagnifier(false);
              setMagnifierCoords(null);
            }}
            onClick={() => {
              if (!isShowingVideo && isZoomEnabled) openLightbox();
            }}
            className={`group relative aspect-square w-full rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-sm ${
              isShowingVideo
                ? 'bg-slate-950 flex items-center justify-center'
                : `bg-slate-100 dark:bg-slate-800 ${isZoomEnabled ? 'cursor-zoom-in' : ''}`
            }`}
          >
            {isShowingVideo && youtubeEmbedUrl ? (
              <iframe
                data-testid="product-video-player"
                src={youtubeEmbedUrl}
                title={`${p.name[lang]} — ${t('প্রোডাক্ট ভিডিও', 'Product Video')}`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
                className="w-full aspect-video border-0"
              />
            ) : (
              <>
                <img
                  src={displayImage}
                  alt={p.name[lang]}
                  onError={handleProductImageError}
                  className="w-full h-full object-cover transition-all duration-200 select-none"
                  draggable={false}
                />

                {/* Precision Hover Magnifier Reticle Lens */}
                {isZoomEnabled && isHoveringMagnifier && magnifierCoords && (
                  <div
                    data-testid="detail-zoom-lens"
                    aria-hidden="true"
                    style={{
                      left: `${magnifierCoords.lensLeftPct}%`,
                      top: `${magnifierCoords.lensTopPct}%`,
                      width: `${magnifierCoords.lensWidthPct}%`,
                      height: `${magnifierCoords.lensHeightPct}%`,
                    }}
                    className="hidden md:block pointer-events-none absolute z-10 rounded-xl border-2 border-emerald-400/90 bg-white/15 backdrop-blur-[1px] shadow-[0_0_0_9999px_rgba(2,6,23,0.18)]"
                  />
                )}

                {p.badge && (
                  <span className="storefront-product-tag absolute top-4 left-4 z-10 bg-emerald-600 text-white text-xs font-bold px-3 py-1 rounded-md shadow">
                    {p.badge[lang]}
                  </span>
                )}
                {currentStock <= 0 && (
                  <span className="absolute top-4 right-4 z-10 bg-rose-600 text-white text-xs font-extrabold px-3 py-1 rounded-md shadow uppercase tracking-wide">
                    {t('স্টক আউট', 'Out of Stock')}
                  </span>
                )}

                {/* Quick Popup Lightbox Trigger Pill */}
                {isZoomEnabled && (
                  <button
                    type="button"
                    data-testid="open-zoom-lightbox-btn"
                    onClick={e => {
                      e.stopPropagation();
                      openLightbox();
                    }}
                    aria-label={t('ছবি বড় করে দেখুন', 'Open zoomed image popup')}
                    className="absolute bottom-3 right-3 z-20 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-950/75 hover:bg-emerald-600 text-white text-[11px] font-bold backdrop-blur-md border border-white/15 shadow-lg transition-all cursor-pointer"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                    <span>{t('জুম ভিউ', 'Zoom')}</span>
                  </button>
                )}
              </>
            )}
          </div>

          {/* Floating High-Res Desktop Magnifier Preview Panel */}
          {!isShowingVideo && isZoomEnabled && isHoveringMagnifier && magnifierCoords && (
            <div
              data-testid="detail-zoom-preview"
              aria-hidden="true"
              className="hidden lg:block pointer-events-none absolute left-[calc(100%+1.5rem)] top-0 w-full aspect-square z-40 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden"
            >
              <div
                className="w-full h-full"
                style={{
                  backgroundImage: `url("${displayImage}")`,
                  backgroundRepeat: 'no-repeat',
                  backgroundSize: `${magnifierCoords.bgSizePct}%`,
                  backgroundPosition: `${magnifierCoords.bgPosXPct}% ${magnifierCoords.bgPosYPct}%`,
                }}
              />
              <div className="absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-slate-950/75 backdrop-blur-md text-white text-[10px] font-bold flex items-center gap-1 border border-white/10">
                <ZoomIn className="w-3 h-3 text-emerald-400" />
                <span>2.4× {t('ম্যাগনিফায়ার', 'Magnifier')}</span>
              </div>
            </div>
          )}

          {/* Interactive Multiple Thumbnails + Video Gallery */}
          {(galleryImages.length > 0 && (galleryImages.length > 1 || Boolean(youtubeEmbedUrl) || (p.images && p.images.length > 0))) && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
              {galleryImages.map((imgUrl, idx) => {
                const isActive = !isShowingVideo && displayImage === imgUrl;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setActiveImage(imgUrl);
                      setActiveMediaMode('image');
                    }}
                    aria-label={t(`ছবি ${idx + 1} দেখুন`, `View image ${idx + 1}`)}
                    className={`relative w-16 h-16 rounded-xl border-2 overflow-hidden bg-slate-100 dark:bg-slate-800 transition-all cursor-pointer shrink-0 ${
                      isActive
                        ? 'border-emerald-600 ring-2 ring-emerald-500/30 scale-105'
                        : 'border-slate-200 dark:border-slate-700 hover:border-slate-400 opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img src={imgUrl} alt={`Thumbnail ${idx + 1}`} onError={handleProductImageError} className="w-full h-full object-cover" />
                    {imgUrl === p.image && (
                      <span className="absolute bottom-0 inset-x-0 bg-slate-900/80 text-white text-[8px] font-bold text-center py-0.5">
                        {t('থাম্বনেইল', 'Main')}
                      </span>
                    )}
                  </button>
                );
              })}

              {youtubeEmbedUrl && youtubeThumbUrl && (
                <button
                  type="button"
                  data-testid="pdp-video-thumb-btn"
                  onClick={() => {
                    setActiveMediaMode('video');
                    setIsHoveringMagnifier(false);
                    setMagnifierCoords(null);
                  }}
                  aria-label={t('প্রোডাক্ট ভিডিও দেখুন', 'Play product video')}
                  className={`relative w-16 h-16 rounded-xl border-2 overflow-hidden bg-slate-900 transition-all cursor-pointer shrink-0 ${
                    isShowingVideo
                      ? 'border-emerald-600 ring-2 ring-emerald-500/30 scale-105'
                      : 'border-slate-200 dark:border-slate-700 hover:border-emerald-500 opacity-85 hover:opacity-100'
                  }`}
                >
                  <img
                    src={youtubeThumbUrl}
                    alt={`${p.name[lang]} video thumbnail`}
                    className="w-full h-full object-cover opacity-80"
                  />
                  <div className="absolute inset-0 bg-slate-950/35 flex items-center justify-center">
                    <span className="w-7 h-7 rounded-full bg-rose-600 text-white flex items-center justify-center shadow-md">
                      <Play className="w-3.5 h-3.5 fill-white ml-0.5" />
                    </span>
                  </div>
                  <span className="absolute bottom-0 inset-x-0 bg-slate-950/85 text-white text-[8px] font-bold text-center py-0.5 tracking-wide">
                    {t('ভিডিও', 'Video')}
                  </span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Right: Contiguous Purchase Module */}
        <div className="p-4 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-5 sm:space-y-6">
          <div>
            <div className="flex items-center justify-between text-xs text-slate-400 mb-2 gap-2">
              <span className="font-semibold text-emerald-600 uppercase tracking-wider truncate">
                {p.categoryName[lang]}
              </span>
              <span className="font-mono shrink-0">SKU: {activeVariant?.sku || p.sku}</span>
            </div>

            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white leading-tight">
              {p.name[lang]}
            </h1>

            {/* Dynamic Rating, Review Count & Sales Count */}
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 mt-3">
              <div className="flex items-center gap-1 text-amber-500 font-bold text-sm">
                <Star className="w-4 h-4 fill-amber-400" />
                <span className="tabular-nums">{Number(p.rating || 0).toFixed(1)}</span>
              </div>
              <span className="text-slate-300">·</span>
              <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {Number(p.reviewCount || 0).toLocaleString()} {t('টি কাস্টমার রিভিউ', 'verified reviews')}
              </span>
              <span className="text-slate-300">·</span>
              <span
                data-testid="product-sold-count"
                className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold tabular-nums"
              >
                {totalSales.toLocaleString()} {t('টি বিক্রি সম্পন্ন', 'sold')}
              </span>
            </div>

            {p.showSeenStats !== false && (
              <div
                data-testid="product-seen-stats"
                className="flex flex-wrap items-center gap-x-2.5 gap-y-1 mt-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums"
              >
                <Eye className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>
                  {Number(p.totalSeen || 0).toLocaleString()} {t('মোট ভিউ', 'total seen')}
                </span>
                <span className="text-slate-300 dark:text-slate-600">·</span>
                <span>
                  {Number(p.todaySeen || 0).toLocaleString()} {t('আজ ভিউ', 'today seen')}
                </span>
              </div>
            )}
          </div>

          {/* Dynamic Pricing & Live Stock Status according to selected Color, Size, Bundle & Bulk Tier */}
          <div className="flex flex-wrap items-center justify-between gap-2 p-3.5 sm:p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 transition-all">
            <div className="flex items-baseline gap-2.5 flex-wrap">
              <span data-testid="pdp-current-price" className="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
                ৳{currentPrice.toLocaleString()}
              </span>
              {currentCompareAtPrice && (
                <span className="text-sm text-slate-400 line-through tabular-nums">
                  ৳{currentCompareAtPrice.toLocaleString()}
                </span>
              )}
              {isSmartBundle && bundleSummary && bundleSummary.savingsAmount > 0 && (
                <span className="text-[11px] font-extrabold px-2 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300">
                  {t(`বান্ডেলে সাশ্রয় ৳${bundleSummary.savingsAmount.toLocaleString()} (${bundleSummary.savingsPercent}%)`, `Save ৳${bundleSummary.savingsAmount.toLocaleString()} (${bundleSummary.savingsPercent}%)`)}
                </span>
              )}
            </div>
            <span
              data-testid="product-stock-badge"
              className={`text-xs font-bold px-2.5 py-1 rounded-lg tabular-nums ${
                currentStock <= 0
                  ? 'text-rose-700 bg-rose-100 dark:bg-rose-950/60 dark:text-rose-300'
                  : currentStock <= 5
                    ? 'text-amber-800 bg-amber-100 dark:bg-amber-950/60 dark:text-amber-300'
                    : 'text-emerald-700 bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300'
              }`}
            >
              {currentStock > 0
                ? t(`স্টকে আছে: ${currentStock} টি`, `In Stock (${currentStock} left)`)
                : t('স্টক আউট (০)', 'Out of Stock (0)')}
            </span>
          </div>

          {/* Bulk Savings (Buy more save more) Tier Cards matching reference */}
          {bulkCards.length > 0 && (
            <div data-testid="pdp-bulk-savings" className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-emerald-600" />
                  <span>
                    {lang === 'bn'
                      ? (p.bulkDiscountConfig?.titleBn || 'বাল্ক সেভিংস (বেশি কিনলে বেশি সাশ্রয়)')
                      : (p.bulkDiscountConfig?.titleEn || 'Bulk Savings (Buy more save more)')}
                  </span>
                </span>
                {bulkMatch.savingsPerUnit > 0 && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                    {t(`প্রতি পিসে ৳${bulkMatch.savingsPerUnit} সাশ্রয়`, `Save ৳${bulkMatch.savingsPerUnit}/ea`)}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2">
                {bulkCards.map(card => {
                  const disabledTier = currentStock > 0 && card.minQty > currentStock;
                  return (
                    <button
                      key={card.id}
                      type="button"
                      data-testid={`bulk-tier-card-${card.minQty}`}
                      disabled={disabledTier}
                      onClick={() => {
                        const targetQty = currentStock > 0 ? Math.min(currentStock, Math.max(card.minQty, 1)) : card.minQty;
                        setQuantity(targetQty);
                      }}
                      className={`p-2.5 rounded-lg border text-center transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                        card.isActive
                          ? 'border-emerald-600 bg-emerald-50/75 dark:bg-emerald-950/40 ring-1 ring-emerald-500 shadow-xs'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/40 hover:border-emerald-400'
                      }`}
                    >
                      <span className="block text-[11px] font-extrabold text-slate-800 dark:text-slate-100 leading-tight">
                        {card.title}
                      </span>
                      <span className="block text-xs font-bold text-emerald-700 dark:text-emerald-400 tabular-nums mt-0.5">
                        ৳{card.unitPrice.toLocaleString()} {t('প্রতি পিস', 'each')}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Smart Bundle Included Items Breakdown */}
          {isSmartBundle && bundleSummary && bundleSummary.resolvedItems.length > 0 && (
            <div data-testid="pdp-smart-bundle-box" className="p-3.5 rounded-xl border border-indigo-200 dark:border-indigo-800/60 bg-indigo-50/40 dark:bg-indigo-950/20 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-indigo-900 dark:text-indigo-200 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                  <span>{t('স্মার্ট বান্ডেল প্যাকের পণ্যসমূহ', 'Included Smart Bundle Products')}</span>
                </span>
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                  {t('মোট আইটেম:', 'Total items:')} {bundleSummary.totalSelectedQty}
                </span>
              </div>

              <div className="divide-y divide-indigo-100 dark:divide-indigo-900/50 space-y-2">
                {bundleSummary.resolvedItems.map(item => {
                  const compName = item.product
                    ? item.product.name[lang]
                    : `#${item.productId}`;
                  const canCustomize = Boolean(p.bundleConfig?.allowCustomQuantity);
                  return (
                    <div key={item.productId} className="pt-2 first:pt-0 flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {item.product?.image && (
                          <img
                            src={item.product.image}
                            alt={compName}
                            onError={handleProductImageError}
                            className="w-9 h-9 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                          />
                        )}
                        <div className="min-w-0">
                          <p className="font-bold text-slate-800 dark:text-slate-100 truncate">{compName}</p>
                          <p className="text-[10px] text-slate-500 tabular-nums">
                            ৳{item.unitPrice.toLocaleString()} × {item.qty} = ৳{item.lineTotal.toLocaleString()}
                          </p>
                        </div>
                      </div>

                      {canCustomize ? (
                        <div className="flex items-center border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 overflow-hidden shrink-0">
                          <button
                            type="button"
                            data-testid={`bundle-item-dec-${item.productId}`}
                            disabled={item.qty <= item.minQty}
                            onClick={() => handleStepBundleItemQty(item.productId, item.qty - 1, item.minQty, item.maxQty)}
                            className="px-2 py-1 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 cursor-pointer"
                          >
                            -
                          </button>
                          <span data-testid={`bundle-item-qty-${item.productId}`} className="w-7 text-center text-xs font-bold tabular-nums">
                            {item.qty}
                          </span>
                          <button
                            type="button"
                            data-testid={`bundle-item-inc-${item.productId}`}
                            disabled={item.qty >= item.maxQty}
                            onClick={() => handleStepBundleItemQty(item.productId, item.qty + 1, item.minQty, item.maxQty)}
                            className="px-2 py-1 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      ) : (
                        <span className="px-2 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-bold tabular-nums">
                          ×{item.qty}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Option 1 Selection (Dynamic label e.g. Color, RAM, Storage) */}
          {p.colors && p.colors.length > 0 && (
            <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <span data-testid="pdp-option1-label" className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <Palette className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{(() => {
                    const label1 = resolveVariantGroupLabel(p.option1Label, 'কালার', 'Color', lang);
                    return t(`${label1} নির্বাচন করুন:`, `Select ${label1}:`);
                  })()}</span>
                </span>
                {selectedColor && (
                  <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    {translateVariantValue(selectedColor, lang, 'color')}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {p.colors.map(col => {
                  const isSelected = selectedColor === col;
                  const variantForColor = p.variants?.find(v => {
                    const colMatch = v.color && v.color.trim().toLowerCase() === col.trim().toLowerCase();
                    if (!colMatch) return false;
                    if (selectedSize && v.size) {
                      return v.size.trim().toLowerCase() === selectedSize.trim().toLowerCase();
                    }
                    return true;
                  }) || p.variants?.find(v => v.color && v.color.trim().toLowerCase() === col.trim().toLowerCase());

                  return (
                    <button
                      key={col}
                      onClick={() => setSelectedColor(col)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all cursor-pointer flex items-center gap-2 ${
                        isSelected
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200 ring-2 ring-emerald-600 font-bold shadow-sm'
                          : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
                      <span>{translateVariantValue(col, lang, 'color')}</span>
                      {variantForColor && (
                        <span
                          className={`text-[10px] font-semibold px-1.5 py-0.5 rounded transition-colors ${
                            isSelected
                              ? 'bg-emerald-100 dark:bg-emerald-900 text-emerald-800 dark:text-emerald-200'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          ৳{variantForColor.price.toLocaleString()}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Option 2 Selection (Dynamic label e.g. Size, Storage, RAM, Waist) */}
          {p.sizes && p.sizes.length > 0 && (
            <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <span data-testid="pdp-option2-label" className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <Maximize2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{(() => {
                    const label2 = resolveVariantGroupLabel(p.option2Label, 'সাইজ', 'Size', lang);
                    return t(`${label2} নির্বাচন করুন:`, `Select ${label2}:`);
                  })()}</span>
                </span>
                {selectedSize && (
                  <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    {translateVariantValue(selectedSize, lang, 'size')}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {p.sizes.map(sz => {
                  const isSelected = selectedSize === sz;
                  const variantForSize = p.variants?.find(v => {
                    const sizeMatch = v.size && v.size.trim().toLowerCase() === sz.trim().toLowerCase();
                    if (!sizeMatch) return false;
                    if (selectedColor && v.color) {
                      return v.color.trim().toLowerCase() === selectedColor.trim().toLowerCase();
                    }
                    return true;
                  }) || p.variants?.find(v => v.size && v.size.trim().toLowerCase() === sz.trim().toLowerCase());

                  return (
                    <button
                      key={sz}
                      onClick={() => setSelectedSize(sz)}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-medium border transition-all cursor-pointer flex items-center gap-2 ${
                        isSelected
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200 ring-2 ring-emerald-600 font-bold shadow-sm'
                          : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <span className={variantForSize && (variantForSize.stock ?? 1) <= 0 ? 'line-through opacity-60' : ''}>
                        {translateVariantValue(sz, lang, 'size')}
                      </span>
                      {variantForSize && (
                        <span
                          className={`text-[11px] font-semibold px-1.5 py-0.5 rounded transition-colors ${
                            isSelected
                              ? 'bg-emerald-600 text-white dark:bg-emerald-500'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/60 dark:border-slate-700/60'
                          }`}
                        >
                          ৳{variantForSize.price.toLocaleString()}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Active Variant Combination Indicator */}
          {(selectedColor || selectedSize) && (
            <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/50 rounded-lg text-xs">
              <div className="flex items-center gap-1.5 text-emerald-900 dark:text-emerald-200">
                <span className="font-semibold">{t('নির্বাচিত ভেরিয়েন্ট:', 'Selected:')}</span>
                <span className="font-bold">
                  {[
                    selectedColor
                      ? `${resolveVariantGroupLabel(p.option1Label, 'কালার', 'Color', lang)}: ${translateVariantValue(selectedColor, lang, 'color')}`
                      : null,
                    selectedSize
                      ? `${resolveVariantGroupLabel(p.option2Label, 'সাইজ', 'Size', lang)}: ${translateVariantValue(selectedSize, lang, 'size')}`
                      : null,
                  ].filter(Boolean).join(' • ')}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
                  {currentStock > 0
                    ? `${currentStock} ${t('টি স্টকে', 'in stock')}`
                    : t('স্টক শেষ', 'Out of stock')}
                </span>
                <span className="font-black text-emerald-700 dark:text-emerald-300 tabular-nums text-sm">
                  ৳{currentPrice.toLocaleString()}
                </span>
              </div>
            </div>
          )}

          {/* Product Customization Section (Image Uploads & Custom Text Note) */}
          {isCustomizationVisible && customizationConfig && (
            <div
              data-testid="pdp-customization-section"
              className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-4"
            >
              {/* Emerald Outlined Pill Header matching reference UI */}
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="inline-flex items-center px-4 py-1.5 rounded-lg border-2 border-emerald-500 text-emerald-700 dark:text-emerald-300 bg-white dark:bg-slate-900 font-bold text-xs sm:text-sm tracking-tight">
                  {lang === 'bn'
                    ? customizationConfig.sectionTitleBn || 'আপনার পণ্য কাস্টমাইজ করুন'
                    : customizationConfig.sectionTitleEn || 'Customize Your Product'}
                </span>
                {isCompressingUpload && (
                  <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                    {t('ছবি প্রসেস হচ্ছে...', 'Processing image...')}
                  </span>
                )}
              </div>

              {/* 1. Upload Main Image Dropzone */}
              {customizationConfig.allowMainImage && (
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-900 dark:text-slate-100">
                    {lang === 'bn'
                      ? customizationConfig.mainImageLabelBn || 'প্রধান ছবি আপলোড করুন'
                      : customizationConfig.mainImageLabelEn || 'Upload Main Image'}
                    {customizationConfig.mainImageRequired && <span className="text-rose-500 ml-1">*</span>}
                  </label>

                  <input
                    ref={mainFileInputRef}
                    data-testid="custom-main-image-input"
                    type="file"
                    accept="image/*"
                    onChange={e => handleMainImageFiles(e.target.files)}
                    className="hidden"
                  />

                  <div
                    role="button"
                    tabIndex={0}
                    data-testid="custom-main-image-dropzone"
                    onClick={() => mainFileInputRef.current?.click()}
                    onKeyDown={e => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        mainFileInputRef.current?.click();
                      }
                    }}
                    onDragOver={e => {
                      e.preventDefault();
                      setIsDragOverMain(true);
                    }}
                    onDragLeave={() => setIsDragOverMain(false)}
                    onDrop={e => {
                      e.preventDefault();
                      setIsDragOverMain(false);
                      handleMainImageFiles(e.dataTransfer.files);
                    }}
                    className={`rounded-lg border border-dashed px-4 py-4 text-center transition-colors cursor-pointer ${
                      isDragOverMain
                        ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30'
                        : 'border-slate-300 dark:border-slate-700 bg-slate-50/40 dark:bg-slate-900/40 hover:border-emerald-400'
                    }`}
                  >
                    <UploadCloud className="w-6 h-6 text-sky-500 dark:text-sky-400 mx-auto mb-1" />
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block">
                      {t('এখানে ছবি ড্রপ করুন বা ক্লিক করে আপলোড করুন', 'Drop files here to upload')}
                    </span>
                  </div>

                  {customMainImage && (
                    <div
                      data-testid="custom-main-image-preview"
                      className="flex items-center justify-between gap-3 p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={customMainImage}
                          alt="Uploaded Main"
                          className="w-12 h-12 rounded-md object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                        />
                        <div className="min-w-0">
                          <span className="text-xs font-bold text-slate-800 dark:text-slate-100 block truncate">
                            {t('মূল ছবি যুক্ত হয়েছে', 'Main image attached')}
                          </span>
                          <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">
                            {t('পরিবর্তন করতে উপরের বক্সে ক্লিক করুন', 'Click dropzone above to replace')}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        data-testid="remove-custom-main-image"
                        onClick={() => setCustomMainImage('')}
                        aria-label={t('ছবি সরান', 'Remove main image')}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer shrink-0"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* 2. Upload Another N Images Dropzone */}
              {customizationConfig.allowExtraImages && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="block text-xs font-bold text-slate-900 dark:text-slate-100">
                      {lang === 'bn'
                        ? customizationConfig.extraImagesLabelBn || `আরও ${maxExtraImagesAllowed}টি ছবি আপলোড করুন`
                        : customizationConfig.extraImagesLabelEn || `Upload Another ${maxExtraImagesAllowed} Images`}
                      {customizationConfig.extraImagesRequired && <span className="text-rose-500 ml-1">*</span>}
                    </label>
                    <span className="text-[10px] font-mono font-bold text-slate-400 tabular-nums">
                      {customExtraImages.length} / {maxExtraImagesAllowed}
                    </span>
                  </div>

                  <input
                    ref={extraFileInputRef}
                    data-testid="custom-extra-images-input"
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={e => handleExtraImageFiles(e.target.files)}
                    className="hidden"
                  />

                  <div
                    role="button"
                    tabIndex={0}
                    data-testid="custom-extra-images-dropzone"
                    onClick={() => extraFileInputRef.current?.click()}
                    onKeyDown={e => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        extraFileInputRef.current?.click();
                      }
                    }}
                    onDragOver={e => {
                      e.preventDefault();
                      setIsDragOverExtra(true);
                    }}
                    onDragLeave={() => setIsDragOverExtra(false)}
                    onDrop={e => {
                      e.preventDefault();
                      setIsDragOverExtra(false);
                      handleExtraImageFiles(e.dataTransfer.files);
                    }}
                    className={`rounded-lg border border-dashed px-4 py-4 text-center transition-colors cursor-pointer ${
                      isDragOverExtra
                        ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30'
                        : 'border-slate-300 dark:border-slate-700 bg-slate-50/40 dark:bg-slate-900/40 hover:border-emerald-400'
                    }`}
                  >
                    <UploadCloud className="w-6 h-6 text-sky-500 dark:text-sky-400 mx-auto mb-1" />
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block">
                      {t('এখানে একাধিক ছবি ড্রপ করুন বা ক্লিক করুন', 'Drop files here to upload')}
                    </span>
                  </div>

                  {customExtraImages.length > 0 && (
                    <div
                      data-testid="custom-extra-images-preview"
                      className="flex flex-wrap gap-2 pt-1"
                    >
                      {customExtraImages.map((imgUrl, idx) => (
                        <div
                          key={idx}
                          className="relative w-16 h-16 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                        >
                          <img
                            src={imgUrl}
                            alt={`Extra upload ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            data-testid={`remove-custom-extra-image-${idx}`}
                            onClick={() =>
                              setCustomExtraImages(prev => prev.filter((_, i) => i !== idx))
                            }
                            aria-label={t('অতিরিক্ত ছবি সরান', 'Remove extra image')}
                            className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-slate-950/75 hover:bg-rose-600 text-white flex items-center justify-center cursor-pointer transition-colors"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* 3. Custom Text Note Input */}
              {customizationConfig.allowTextNote && (
                <div className="space-y-1.5">
                  <label
                    htmlFor="pdp-custom-note-input"
                    className="block text-xs font-bold text-slate-900 dark:text-slate-100"
                  >
                    {lang === 'bn'
                      ? customizationConfig.textNoteLabelBn || 'আপনার পছন্দের টেক্সট বা নোট লিখুন'
                      : customizationConfig.textNoteLabelEn || 'Please submit any text you want to add'}
                    {customizationConfig.textNoteRequired && <span className="text-rose-500 ml-1">*</span>}
                  </label>
                  <textarea
                    id="pdp-custom-note-input"
                    data-testid="custom-note-input"
                    rows={2}
                    maxLength={1000}
                    value={customNoteText}
                    onChange={e => {
                      setCustomNoteText(e.target.value);
                      if (customValidationError) setCustomValidationError(null);
                    }}
                    placeholder={
                      lang === 'bn'
                        ? customizationConfig.textNotePlaceholderBn || 'নাম, তারিখ বা বিশেষ বার্তা লিখুন...'
                        : customizationConfig.textNotePlaceholderEn || 'Write any custom text, name, or instructions...'
                    }
                    className="w-full px-3 py-2.5 text-xs bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 rounded-lg focus:border-solid focus:border-emerald-500 focus:outline-none dark:text-white resize-y"
                  />
                </div>
              )}

              {/* Inline Required Customization Validation Message */}
              {customValidationError && (
                <div
                  data-testid="custom-validation-error"
                  role="alert"
                  className="flex items-center gap-2 px-3 py-2 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-semibold"
                >
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{customValidationError}</span>
                </div>
              )}
            </div>
          )}

          {/* Description */}
          <div className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed border-t border-slate-100 dark:border-slate-800 pt-4">
            <h4 className="font-bold text-slate-900 dark:text-white mb-1.5">{t('পণ্যের বিবরণ:', 'Description:')}</h4>
            <p>{p.description[lang]}</p>
          </div>

          {/* Quantity & Actions */}
          <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-3 sm:gap-4">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                {t('পরিমাণ:', 'Quantity:')}
              </span>

              <div className="flex items-center border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
                <button
                  type="button"
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  disabled={quantity <= 1 || currentStock <= 0}
                  aria-label={t('পরিমাণ কমান', 'Decrease quantity')}
                  className="px-3 py-1.5 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                >
                  -
                </button>
                <span data-testid="product-quantity-value" className="w-10 text-center text-xs font-bold tabular-nums">
                  {currentStock <= 0 ? 0 : quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity(prev => (currentStock > 0 ? Math.min(currentStock, prev + 1) : 1))}
                  disabled={currentStock <= 0 || quantity >= currentStock}
                  aria-label={t('পরিমাণ বাড়ান', 'Increase quantity')}
                  className="px-3 py-1.5 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                >
                  +
                </button>
              </div>

              {/* Total calculation for this line */}
              <span className="text-xs font-semibold text-slate-500">
                {t('মোট:', 'Total:')}{' '}
                <span className="text-slate-900 dark:text-white font-bold tabular-nums">৳{(currentPrice * quantity).toLocaleString()}</span>
              </span>
            </div>

            <div className="flex gap-3">
              <button
                disabled={currentStock <= 0}
                onClick={handleAdd}
                className={`flex-1 py-3 px-6 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors shadow-sm ${
                  currentStock <= 0
                    ? 'bg-slate-300 dark:bg-slate-800 text-slate-500 cursor-not-allowed'
                    : 'bg-slate-900 hover:bg-emerald-600 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-emerald-500 text-white cursor-pointer'
                }`}
              >
                {currentStock <= 0 ? (
                  <span>{t('স্টক শেষ', 'Out of Stock')}</span>
                ) : addedNotice ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-400" />
                    <span>{t('কার্টে যোগ হয়েছে!', 'Added to Bag!')}</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="w-4 h-4" />
                    <span>{t('কার্টে যোগ করুন', 'Add to Cart')}</span>
                  </>
                )}
              </button>

              <button
                disabled={currentStock <= 0}
                onClick={handleBuyNow}
                className={`flex-1 py-3 px-6 rounded-xl text-xs sm:text-sm font-bold shadow-md text-center transition-colors ${
                  currentStock <= 0
                    ? 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                    : 'storefront-btn-primary bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer'
                }`}
              >
                {currentStock <= 0 ? t('অনুপলব্ধ', 'Unavailable') : t('সরাসরি অর্ডার করুন', 'Buy Now')}
              </button>

              <button
                onClick={() => toggleWishlist(p.id)}
                className={`p-3 rounded-xl border transition-colors cursor-pointer ${
                  isWishlisted
                    ? 'border-rose-400 bg-rose-50 text-rose-500'
                    : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:text-rose-500'
                }`}
                title={t('পছন্দের তালিকায় রাখুন', 'Save to Wishlist')}
                aria-label={t('পছন্দের তালিকায় রাখুন', 'Save to Wishlist')}
              >
                <Heart className={`w-5 h-5 ${isWishlisted ? 'fill-rose-500' : ''}`} />
              </button>
            </div>

            {showDirectWhatsappOrder && (
              <button
                type="button"
                data-testid="pdp-whatsapp-order-btn"
                disabled={currentStock <= 0}
                onClick={() => setIsWhatsappOrderOpen(true)}
                className={`w-full py-3 px-5 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 border transition-colors whitespace-nowrap ${
                  currentStock <= 0
                    ? 'border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 text-slate-400 cursor-not-allowed'
                    : 'border-[#16A34A]/50 bg-[#25D366]/10 hover:bg-[#16A34A] text-[#15803D] dark:text-[#4ADE80] hover:text-white dark:hover:text-white cursor-pointer'
                }`}
              >
                <WhatsappBrandIcon className="w-4 h-4 shrink-0" />
                <span>{directWhatsappLabel}</span>
              </button>
            )}
          </div>

          {/* Trust Guarantees */}
          <div className="grid grid-cols-3 gap-2 pt-4 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-400">
            <div className="flex items-center gap-1.5">
              <Truck className="w-4 h-4 text-emerald-600" />
              <span>{t('দ্রুত ডেলিভারি', 'Fast Delivery')}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <RotateCcw className="w-4 h-4 text-emerald-600" />
              <span>{t('৭ দিনের রিটার্ন', '7-Day Return')}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>{t('১০০% জেনুইন', '100% Genuine')}</span>
            </div>
          </div>

          <TrustCheckoutBadge variant="compact" className="pt-1" />
        </div>
      </div>

      {/* Mobile Sticky Quick Buy Bar (App style on mobile devices) */}
      <div className="md:hidden fixed bottom-14 inset-x-0 z-30 p-2.5 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 shadow-2xl flex items-center justify-between gap-2.5">
        <div className="pl-1">
          <span className="text-[10px] text-slate-400 block font-medium">{t('মূল্য:', 'Price:')}</span>
          <span className="text-base font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
            ৳{(currentPrice * quantity).toLocaleString()}
          </span>
        </div>

        <div className="flex items-center gap-2 flex-1 max-w-xs justify-end">
          <button
            disabled={currentStock <= 0}
            onClick={handleAdd}
            className={`px-3 py-2.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 ${
              currentStock <= 0
                ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                : 'bg-slate-900 text-white dark:bg-slate-800'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>{t('কার্টে নিন', 'Add')}</span>
          </button>

          <button
            disabled={currentStock <= 0}
            onClick={handleBuyNow}
            className={`flex-1 py-2.5 px-4 rounded-lg text-xs font-black shadow text-center whitespace-nowrap ${
              currentStock <= 0
                ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                : 'bg-emerald-600 hover:bg-emerald-700 text-white'
            }`}
          >
            {currentStock <= 0 ? t('স্টক আউট', 'Sold Out') : t('এখনই কিনুন', 'Buy Now')}
          </button>

          {showDirectWhatsappOrder && (
            <button
              type="button"
              data-testid="mobile-pdp-whatsapp-order-btn"
              disabled={currentStock <= 0}
              onClick={() => setIsWhatsappOrderOpen(true)}
              aria-label={directWhatsappLabel}
              title={directWhatsappLabel}
              className={`p-2.5 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                currentStock <= 0
                  ? 'border-slate-200 dark:border-slate-800 bg-slate-100 text-slate-400 cursor-not-allowed'
                  : 'border-[#16A34A]/50 bg-[#25D366]/15 text-[#15803D] dark:text-[#4ADE80] hover:bg-[#16A34A] hover:text-white cursor-pointer'
              }`}
            >
              <WhatsappBrandIcon className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Direct WhatsApp Order Quick Modal */}
      {showDirectWhatsappOrder && (
        <DirectWhatsappOrderModal
          isOpen={isWhatsappOrderOpen}
          onClose={() => setIsWhatsappOrderOpen(false)}
          product={p}
          quantity={quantity}
          unitPrice={currentPrice}
          selectedColor={selectedColor}
          selectedSize={selectedSize}
          bundleSelections={
            isSmartBundle && bundleSummary
              ? bundleSummary.resolvedItems.map(it => ({
                  productId: it.productId,
                  titleBn: it.product?.name.bn || '',
                  titleEn: it.product?.name.en || '',
                  nameBn: it.product?.name.bn || '',
                  nameEn: it.product?.name.en || '',
                  sku: it.product?.sku,
                  qty: it.qty,
                  unitPrice: it.unitPrice,
                  image: it.product?.image,
                }))
              : undefined
          }
          customization={buildCurrentCustomization()}
        />
      )}

      {/* Modern Full-Screen Popup Zoom Lightbox Modal */}
      {isZoomEnabled && isLightboxOpen && (
        <div
          data-testid="product-zoom-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={p.name[lang]}
          onClick={closeLightbox}
          className="fixed inset-0 z-50 bg-slate-950/92 backdrop-blur-md flex flex-col select-none"
        >
          {/* Top Bar Controls */}
          <div
            onClick={e => e.stopPropagation()}
            className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-white/10 bg-slate-950/60"
          >
            <div className="min-w-0 flex items-center gap-3">
              <span className="text-sm font-bold text-white truncate max-w-[180px] sm:max-w-md">
                {p.name[lang]}
              </span>
              {galleryImages.length > 1 && (
                <span className="text-[11px] font-mono text-slate-400 shrink-0 tabular-nums">
                  {activeImageIndex + 1} / {galleryImages.length}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                data-testid="lightbox-zoom-out"
                disabled={lightboxScale <= 1}
                onClick={() => {
                  const next = stepPopupZoom(lightboxScale, -0.5);
                  setLightboxScale(next);
                  if (next <= 1) setLightboxPan({ x: 0, y: 0 });
                }}
                aria-label={t('জুম আউট', 'Zoom out')}
                className="p-2 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-35 text-white transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                <ZoomOut className="w-4 h-4" />
              </button>

              <div className="hidden sm:flex items-center gap-1 bg-white/5 p-1 rounded-xl border border-white/10">
                {[1, 1.5, 2, 3].map(level => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => {
                      setLightboxScale(level);
                      if (level <= 1) setLightboxPan({ x: 0, y: 0 });
                    }}
                    className={`px-2 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer tabular-nums ${
                      Math.abs(lightboxScale - level) < 0.15
                        ? 'bg-emerald-600 text-white'
                        : 'text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {level}×
                  </button>
                ))}
              </div>

              <span
                data-testid="lightbox-zoom-level"
                className="px-2.5 py-1 rounded-lg bg-white/10 text-emerald-300 text-xs font-extrabold tabular-nums"
              >
                {lightboxScale}×
              </span>

              <button
                type="button"
                data-testid="lightbox-zoom-in"
                disabled={lightboxScale >= 3}
                onClick={() => setLightboxScale(prev => stepPopupZoom(prev, 0.5))}
                aria-label={t('জুম ইন', 'Zoom in')}
                className="p-2 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-35 text-white transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                <ZoomIn className="w-4 h-4" />
              </button>

              {lightboxScale > 1 && (
                <button
                  type="button"
                  data-testid="lightbox-zoom-reset"
                  onClick={() => {
                    setLightboxScale(1);
                    setLightboxPan({ x: 0, y: 0 });
                  }}
                  aria-label={t('রিসেট জুম', 'Reset zoom')}
                  className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              )}

              <button
                type="button"
                data-testid="close-zoom-lightbox-btn"
                onClick={closeLightbox}
                aria-label={t('জুম পপ-আপ বন্ধ করুন', 'Close zoom popup')}
                className="ml-1 p-2 rounded-lg bg-rose-600/80 hover:bg-rose-600 text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Center Zoomable & Pannable Image Viewport */}
          <div
            ref={lightboxStageRef}
            onClick={e => e.stopPropagation()}
            onPointerDown={e => {
              if (lightboxScale <= 1) return;
              setIsDraggingPan(true);
              dragStartRef.current = {
                x: e.clientX,
                y: e.clientY,
                originX: lightboxPan.x,
                originY: lightboxPan.y,
                moved: false,
              };
            }}
            onPointerMove={e => {
              if (!isDraggingPan || !dragStartRef.current || lightboxScale <= 1 || !lightboxStageRef.current) return;
              const dx = e.clientX - dragStartRef.current.x;
              const dy = e.clientY - dragStartRef.current.y;
              if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
                dragStartRef.current.moved = true;
              }
              const rect = lightboxStageRef.current.getBoundingClientRect();
              setLightboxPan(
                clampPanOffset({
                  x: dragStartRef.current.originX + dx,
                  y: dragStartRef.current.originY + dy,
                  scale: lightboxScale,
                  containerWidth: rect.width,
                  containerHeight: rect.height,
                })
              );
            }}
            onPointerUp={() => {
              const wasDragged = dragStartRef.current?.moved;
              setIsDraggingPan(false);
              dragStartRef.current = null;
              if (!wasDragged) {
                if (lightboxScale <= 1) {
                  setLightboxScale(2);
                } else {
                  setLightboxScale(1);
                  setLightboxPan({ x: 0, y: 0 });
                }
              }
            }}
            onPointerLeave={() => {
              setIsDraggingPan(false);
              dragStartRef.current = null;
            }}
            className={`relative flex-1 flex items-center justify-center overflow-hidden p-4 sm:p-8 ${
              lightboxScale > 1 ? (isDraggingPan ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-zoom-in'
            }`}
          >
            {galleryImages.length > 1 && (
              <>
                <button
                  type="button"
                  data-testid="lightbox-prev-btn"
                  onPointerDown={e => e.stopPropagation()}
                  onPointerUp={e => e.stopPropagation()}
                  onClick={e => {
                    e.stopPropagation();
                    navigateLightboxImage(-1);
                  }}
                  aria-label={t('পূর্ববর্তী ছবি', 'Previous image')}
                  className="absolute left-3 sm:left-6 z-20 p-2.5 rounded-full bg-slate-900/80 hover:bg-emerald-600 text-white border border-white/15 shadow-xl transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  data-testid="lightbox-next-btn"
                  onPointerDown={e => e.stopPropagation()}
                  onPointerUp={e => e.stopPropagation()}
                  onClick={e => {
                    e.stopPropagation();
                    navigateLightboxImage(1);
                  }}
                  aria-label={t('পরবর্তী ছবি', 'Next image')}
                  className="absolute right-3 sm:right-6 z-20 p-2.5 rounded-full bg-slate-900/80 hover:bg-emerald-600 text-white border border-white/15 shadow-xl transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}

            <img
              data-testid="lightbox-zoom-image"
              src={displayImage}
              alt={p.name[lang]}
              onError={handleProductImageError}
              draggable={false}
              style={{
                transform: `translate3d(${lightboxPan.x}px, ${lightboxPan.y}px, 0) scale(${lightboxScale})`,
              }}
              className={`max-h-[72vh] max-w-[88vw] object-contain rounded-xl shadow-2xl ${
                isDraggingPan ? 'transition-none' : 'transition-transform duration-200 ease-out'
              }`}
            />

            <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-slate-900/75 border border-white/10 text-[11px] text-slate-300 flex items-center gap-1.5 backdrop-blur-sm">
              {lightboxScale > 1 ? (
                <>
                  <Move className="w-3 h-3 text-emerald-400" />
                  <span>{t('ছবি ড্র্যাগ করে দেখুন বা ক্লিক করে রিসেট করুন', 'Drag to pan or click to reset')}</span>
                </>
              ) : (
                <>
                  <ZoomIn className="w-3 h-3 text-emerald-400" />
                  <span>{t('বড় করে দেখতে ক্লিক করুন বা + বাটন চাপুন', 'Click image or press + to zoom in')}</span>
                </>
              )}
            </div>
          </div>

          {/* Bottom Thumbnail Strip */}
          {galleryImages.length > 1 && (
            <div
              onClick={e => e.stopPropagation()}
              className="flex items-center justify-center gap-2 px-4 py-3 border-t border-white/10 bg-slate-950/70 overflow-x-auto"
            >
              {galleryImages.map((imgUrl, idx) => {
                const isSelected = displayImage === imgUrl;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setActiveImage(imgUrl);
                      setLightboxScale(1);
                      setLightboxPan({ x: 0, y: 0 });
                    }}
                    className={`w-14 h-14 rounded-xl overflow-hidden border-2 transition-all cursor-pointer shrink-0 ${
                      isSelected
                        ? 'border-emerald-500 ring-2 ring-emerald-500/40 scale-105'
                        : 'border-white/15 opacity-60 hover:opacity-100'
                    }`}
                  >
                    <img src={imgUrl} alt={`Zoom thumb ${idx + 1}`} onError={handleProductImageError} className="w-full h-full object-cover" />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
