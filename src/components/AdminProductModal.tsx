import React from 'react';
import {
  X,
  Package,
  Star,
  Image as ImageIcon,
  Layers,
  Globe,
  Plus,
  Trash2,
  Check,
  Upload,
  Sparkles,
  Save,
  Eye,
  Video,
  Play,
  AlertCircle,
  ExternalLink,
  Sliders,
} from 'lucide-react';
import {
  BulkDiscountConfig,
  BundleConfig,
  Category,
  Language,
  Product,
  ProductCustomizationConfig,
  ProductVariant,
} from '../types/ecommerce';
import { handleProductImageError } from '../utils/localization';
import { assignUniqueListKeys } from '../utils/inventory';
import { buildYouTubeThumbnailUrl, extractYouTubeVideoId, isValidYouTubeUrl } from '../utils/youtube';
import { AdminBundleSection } from './AdminBundleSection';

interface AdminProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (e: React.FormEvent) => Promise<void>;
  editingProduct: Product | null;
  productModalTab: 'basic' | 'rating' | 'images' | 'variants' | 'bundle' | 'customize' | 'seo';
  setProductModalTab: (tab: 'basic' | 'rating' | 'images' | 'variants' | 'bundle' | 'customize' | 'seo') => void;
  categories: Category[];
  allProducts: Product[];
  isBundleSystemEnabled?: boolean;
  isBulkSystemEnabled?: boolean;
  isCustomizationSystemEnabled?: boolean;
  lang: Language;
  t: (bn: string, en: string) => string;

  pNameBn: string;
  setPNameBn: (v: string) => void;
  pNameEn: string;
  setPNameEn: (v: string) => void;
  pDescBn: string;
  setPDescBn: (v: string) => void;
  pDescEn: string;
  setPDescEn: (v: string) => void;
  pPrice: number;
  setPPrice: (v: number) => void;
  pCompareAtPrice: number | '';
  setPCompareAtPrice: (v: number | '') => void;
  pCategory: string;
  setPCategory: (v: string) => void;
  pStock: number;
  setPStock: (v: number) => void;
  pRating: number;
  setPRating: (v: number) => void;
  pReviewCount: number;
  setPReviewCount: (v: number) => void;
  pSalesCount: number;
  setPSalesCount: (v: number) => void;
  pImages: string[];
  setPImages: React.Dispatch<React.SetStateAction<string[]>>;
  pPrimaryImage: string;
  setPPrimaryImage: (v: string) => void;
  newImageUrl: string;
  setNewImageUrl: (v: string) => void;
  pVideoUrl: string;
  setPVideoUrl: (v: string) => void;
  pHasVariants: boolean;
  setPHasVariants: (v: boolean) => void;
  pAvailableColors: string[];
  setPAvailableColors: React.Dispatch<React.SetStateAction<string[]>>;
  pAvailableSizes: string[];
  setPAvailableSizes: React.Dispatch<React.SetStateAction<string[]>>;
  pNewColor: string;
  setPNewColor: (v: string) => void;
  pNewSize: string;
  setPNewSize: (v: string) => void;
  pVariants: ProductVariant[];
  setPVariants: React.Dispatch<React.SetStateAction<ProductVariant[]>>;
  pIsNewArrival: boolean;
  setPIsNewArrival: (v: boolean) => void;
  pIsTopSelling: boolean;
  setPIsTopSelling: (v: boolean) => void;
  pIsJustForYou: boolean;
  setPIsJustForYou: (v: boolean) => void;
  pMetaTitle: string;
  setPMetaTitle: (v: string) => void;
  pMetaDescription: string;
  setPMetaDescription: (v: string) => void;
  pMetaKeywords: string;
  setPMetaKeywords: (v: string) => void;
  pOption1LabelBn: string;
  setPOption1LabelBn: (v: string) => void;
  pOption1LabelEn: string;
  setPOption1LabelEn: (v: string) => void;
  pOption2LabelBn: string;
  setPOption2LabelBn: (v: string) => void;
  pOption2LabelEn: string;
  setPOption2LabelEn: (v: string) => void;
  pTotalSeen: number;
  setPTotalSeen: (v: number) => void;
  pTodaySeen: number;
  setPTodaySeen: (v: number) => void;
  pShowSeenStats: boolean;
  setPShowSeenStats: (v: boolean) => void;
  pProductType: 'simple' | 'bundle';
  setPProductType: (v: 'simple' | 'bundle') => void;
  pBundleConfig: BundleConfig;
  setPBundleConfig: React.Dispatch<React.SetStateAction<BundleConfig>>;
  pBulkDiscountConfig: BulkDiscountConfig;
  setPBulkDiscountConfig: React.Dispatch<React.SetStateAction<BulkDiscountConfig>>;
  pCustomizationConfig: ProductCustomizationConfig;
  setPCustomizationConfig: React.Dispatch<React.SetStateAction<ProductCustomizationConfig>>;
}

export const AdminProductModal: React.FC<AdminProductModalProps> = ({
  isOpen,
  onClose,
  onSave,
  editingProduct,
  productModalTab,
  setProductModalTab,
  categories,
  allProducts,
  isBundleSystemEnabled = true,
  isBulkSystemEnabled = true,
  isCustomizationSystemEnabled = true,
  lang,
  t,
  pNameBn,
  setPNameBn,
  pNameEn,
  setPNameEn,
  pDescBn,
  setPDescBn,
  pDescEn,
  setPDescEn,
  pPrice,
  setPPrice,
  pCompareAtPrice,
  setPCompareAtPrice,
  pCategory,
  setPCategory,
  pStock,
  setPStock,
  pRating,
  setPRating,
  pReviewCount,
  setPReviewCount,
  pSalesCount,
  setPSalesCount,
  pImages,
  setPImages,
  pPrimaryImage,
  setPPrimaryImage,
  newImageUrl,
  setNewImageUrl,
  pVideoUrl,
  setPVideoUrl,
  pHasVariants,
  setPHasVariants,
  pAvailableColors,
  setPAvailableColors,
  pAvailableSizes,
  setPAvailableSizes,
  pNewColor,
  setPNewColor,
  pNewSize,
  setPNewSize,
  pVariants,
  setPVariants,
  pIsNewArrival,
  setPIsNewArrival,
  pIsTopSelling,
  setPIsTopSelling,
  pIsJustForYou,
  setPIsJustForYou,
  pMetaTitle,
  setPMetaTitle,
  pMetaDescription,
  setPMetaDescription,
  pMetaKeywords,
  setPMetaKeywords,
  pOption1LabelBn,
  setPOption1LabelBn,
  pOption1LabelEn,
  setPOption1LabelEn,
  pOption2LabelBn,
  setPOption2LabelBn,
  pOption2LabelEn,
  setPOption2LabelEn,
  pTotalSeen,
  setPTotalSeen,
  pTodaySeen,
  setPTodaySeen,
  pShowSeenStats,
  setPShowSeenStats,
  pProductType,
  setPProductType,
  pBundleConfig,
  setPBundleConfig,
  pBulkDiscountConfig,
  setPBulkDiscountConfig,
  pCustomizationConfig,
  setPCustomizationConfig,
}) => {
  if (!isOpen) return null;

  const option1Label = lang === 'bn' ? (pOption1LabelBn.trim() || 'কালার') : (pOption1LabelEn.trim() || 'Color');
  const option2Label = lang === 'bn' ? (pOption2LabelBn.trim() || 'সাইজ') : (pOption2LabelEn.trim() || 'Size');
  const activeThumbnail = pPrimaryImage || pImages[0] || '';
  const parsedYoutubeId = extractYouTubeVideoId(pVideoUrl);
  const youtubeThumbPreview = buildYouTubeThumbnailUrl(pVideoUrl);
  const isVideoUrlInvalid = Boolean(pVideoUrl.trim()) && !isValidYouTubeUrl(pVideoUrl);

  const handleImageFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (result) {
        setPImages(prev => (prev.includes(result) ? prev : [...prev, result]));
        if (!pPrimaryImage) setPPrimaryImage(result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAddImageUrl = () => {
    const trimmed = newImageUrl.trim();
    if (!trimmed) return;
    setPImages(prev => (prev.includes(trimmed) ? prev : [...prev, trimmed]));
    if (!pPrimaryImage) setPPrimaryImage(trimmed);
    setNewImageUrl('');
  };

  const handleRemoveImage = (imgUrl: string) => {
    const remaining = pImages.filter(i => i !== imgUrl);
    setPImages(remaining);
    if (pPrimaryImage === imgUrl) {
      setPPrimaryImage(remaining[0] || '');
    }
  };

  const handleGenerateMatrix = () => {
    const colors = pAvailableColors.length > 0 ? pAvailableColors : [undefined];
    const sizes = pAvailableSizes.length > 0 ? pAvailableSizes : [undefined];
    const nextVariants: ProductVariant[] = [];

    colors.forEach((color, cIdx) => {
      sizes.forEach((size, sIdx) => {
        const existing = pVariants.find(
          v => (v.color || undefined) === color && (v.size || undefined) === size
        );
        if (existing) {
          nextVariants.push(existing);
        } else {
          const labelParts = [color, size].filter(Boolean);
          nextVariants.push({
            id: `v-${Date.now()}-${cIdx}-${sIdx}`,
            name: labelParts.join(' / ') || 'Standard',
            color,
            size,
            price: Number(pPrice) || 0,
            compareAtPrice: pCompareAtPrice ? Number(pCompareAtPrice) : undefined,
            stock: Math.max(1, Math.floor((Number(pStock) || 30) / Math.max(1, colors.length * sizes.length))),
            sku: `SKU-${(size || 'STD').toUpperCase()}-${cIdx + 1}${sIdx + 1}`,
          });
        }
      });
    });

    setPHasVariants(true);
    setPVariants(nextVariants);
  };

  const updateVariantField = (idx: number, patch: Partial<ProductVariant>) => {
    setPVariants(prev => prev.map((v, i) => (i === idx ? { ...v, ...patch } : v)));
  };

  const tabs: Array<{ id: 'basic' | 'rating' | 'images' | 'variants' | 'bundle' | 'customize' | 'seo'; label: string; icon: React.ReactNode }> = [
    { id: 'basic', label: t('মূল তথ্য', 'Basic Info'), icon: <Package className="w-3.5 h-3.5" /> },
    { id: 'rating', label: t('রেটিং, বিক্রি ও ভিউ', 'Rating, Sales & Seen'), icon: <Star className="w-3.5 h-3.5" /> },
    { id: 'images', label: t('ছবি ও ভিডিও', 'Images & Video'), icon: <ImageIcon className="w-3.5 h-3.5" /> },
    { id: 'variants', label: t('ভ্যারিয়েন্ট / অপশন', 'Variants & Options'), icon: <Layers className="w-3.5 h-3.5" /> },
    { id: 'bundle', label: t('বান্ডেল ও বাল্ক সেভিংস', 'Smart Bundle & Bulk'), icon: <Sparkles className="w-3.5 h-3.5" /> },
    { id: 'customize', label: t('কাস্টমাইজ', 'Customize'), icon: <Sliders className="w-3.5 h-3.5" /> },
    { id: 'seo', label: t('এসইও মেটা', 'Product SEO'), icon: <Globe className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-3xl w-full shadow-2xl border border-slate-200 dark:border-slate-800 max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between shrink-0">
          <div>
            <h3 className="text-base font-black text-slate-900 dark:text-white">
              {editingProduct
                ? t('পণ্য সম্পাদনা করুন', 'Edit Product')
                : t('নতুন পণ্য যুক্ত করুন', 'Add New Product')}
            </h3>
            <p className="text-[11px] text-slate-500">
              {t('তথ্য, রেটিং, একাধিক ছবি, ভ্যারিয়েন্ট ও এসইও কনফিগার করুন', 'Configure details, dynamic rating, gallery, variants & SEO metadata')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('বন্ধ করুন', 'Close')}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Tabs */}
        <div className="px-6 pt-3 pb-2 border-b border-slate-100 dark:border-slate-800 flex items-center gap-1.5 overflow-x-auto shrink-0 bg-slate-50/70 dark:bg-slate-950/40">
          {tabs.map(tab => (
            <button
              key={tab.id}
              type="button"
              data-testid={`product-modal-tab-${tab.id}`}
              onClick={() => setProductModalTab(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 shrink-0 transition-all cursor-pointer ${
                productModalTab === tab.id
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-emerald-400'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Form Body */}
        <form onSubmit={onSave} className="flex-1 overflow-y-auto p-6 space-y-5 text-xs">
          {/* TAB 1: BASIC INFO */}
          {productModalTab === 'basic' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {t('পণ্যের নাম (বাংলা)', 'Product Name (Bengali)')} *
                  </label>
                  <input
                    type="text"
                    required
                    value={pNameBn}
                    onChange={e => setPNameBn(e.target.value)}
                    placeholder="প্রিমিয়াম কটন টি-শার্ট"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {t('পণ্যের নাম (ইংরেজি)', 'Product Name (English)')} *
                  </label>
                  <input
                    type="text"
                    required
                    value={pNameEn}
                    onChange={e => setPNameEn(e.target.value)}
                    placeholder="Premium Cotton T-Shirt"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {t('বিস্তারিত বিবরণ (বাংলা)', 'Description (Bengali)')}
                  </label>
                  <textarea
                    rows={3}
                    value={pDescBn}
                    onChange={e => setPDescBn(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {t('বিস্তারিত বিবরণ (ইংরেজি)', 'Description (English)')}
                  </label>
                  <textarea
                    rows={3}
                    value={pDescEn}
                    onChange={e => setPDescEn(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {t('ক্যাটাগরি', 'Category')} *
                  </label>
                  <select
                    value={pCategory}
                    onChange={e => setPCategory(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl dark:text-white font-semibold"
                  >
                    {assignUniqueListKeys(categories, 'modal-cat', c => [c.id, c.slug]).map(({ item: cat, key }) => (
                      <option key={key} value={cat.id}>
                        {cat.name[lang]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {t('মূল্য (৳)', 'Price (৳)')} *
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={pPrice}
                    onChange={e => setPPrice(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl font-mono font-bold dark:text-white"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {t('পূর্বের মূল্য (৳)', 'Compare Price')}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={pCompareAtPrice}
                    onChange={e => setPCompareAtPrice(e.target.value ? Number(e.target.value) : '')}
                    placeholder="2950"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl font-mono dark:text-white"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {t('মোট স্টক', 'Stock Qty')}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={pStock}
                    onChange={e => setPStock(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl font-mono font-bold dark:text-white"
                  />
                </div>
              </div>

              {/* Placement Flags */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <span className="font-bold text-slate-700 dark:text-slate-200 block mb-2.5">
                  {t('হোমপেজ সেকশন ট্যাগ (Placement Flags)', 'Homepage Section Placement Flags')}
                </span>
                <div className="flex flex-wrap gap-4">
                  <label className="inline-flex items-center gap-2 cursor-pointer font-semibold">
                    <input
                      type="checkbox"
                      checked={pIsNewArrival}
                      onChange={e => setPIsNewArrival(e.target.checked)}
                      className="accent-emerald-600 w-4 h-4"
                    />
                    <span>{t('নতুন কালেকশন (New Arrival)', 'New Arrival')}</span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer font-semibold">
                    <input
                      type="checkbox"
                      checked={pIsTopSelling}
                      onChange={e => setPIsTopSelling(e.target.checked)}
                      className="accent-emerald-600 w-4 h-4"
                    />
                    <span>{t('সর্বোচ্চ বিক্রিত (Top Selling)', 'Top Selling')}</span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer font-semibold">
                    <input
                      type="checkbox"
                      checked={pIsJustForYou}
                      onChange={e => setPIsJustForYou(e.target.checked)}
                      className="accent-emerald-600 w-4 h-4"
                    />
                    <span>{t('আপনার জন্য (Just For You)', 'Just For You')}</span>
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: RATING, REVIEWS & SALES */}
          {productModalTab === 'rating' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/60">
                <h4 className="font-bold text-amber-900 dark:text-amber-300 flex items-center gap-1.5 mb-1">
                  <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
                  <span>{t('ডাইনামিক রেটিং ও সামাজিক প্রমাণ', 'Dynamic Rating & Social Proof Controls')}</span>
                </h4>
                <p className="text-[11px] text-amber-700 dark:text-amber-400">
                  {t(
                    'এখানে সেট করা রেটিং, রিভিউ সংখ্যা ও বিক্রির পরিমাণ হোমপেজের প্রোডাক্ট কার্ড এবং প্রোডাক্ট ডিটেইলস পেজে সরাসরি প্রদর্শিত হবে।',
                    'Rating, verified review count, and units sold configured here display dynamically on Homepage cards and Product Details.'
                  )}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {t('গড় রেটিং (০.০ - ৫.০)', 'Average Rating (0.0 - 5.0)')}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={5}
                    step={0.1}
                    value={pRating}
                    onChange={e => setPRating(Math.min(5, Math.max(0, Number(e.target.value))))}
                    className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl font-mono font-bold dark:text-white"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {t('ভেরিফাইড রিভিউ সংখ্যা', 'Verified Review Count')}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={pReviewCount}
                    onChange={e => setPReviewCount(Math.max(0, Number(e.target.value)))}
                    className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl font-mono font-bold dark:text-white"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {t('মোট বিক্রি সংখ্যা', 'Total Units Sold')}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={pSalesCount}
                    onChange={e => setPSalesCount(Math.max(0, Number(e.target.value)))}
                    className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl font-mono font-bold dark:text-white"
                  />
                </div>
              </div>

              {/* Total Seen & Today Seen Fields + Frontend Show/Hide Toggle */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {t('মোট ভিউ (Total Seen)', 'Total Seen')}
                  </label>
                  <input
                    type="number"
                    min={0}
                    data-testid="input-total-seen"
                    value={pTotalSeen}
                    onChange={e => setPTotalSeen(Math.max(0, Number(e.target.value)))}
                    className="w-full px-3 py-2.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl font-mono font-bold dark:text-white"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {t('আজকের ভিউ (Today Seen)', 'Today Seen')}
                  </label>
                  <input
                    type="number"
                    min={0}
                    data-testid="input-today-seen"
                    value={pTodaySeen}
                    onChange={e => setPTodaySeen(Math.max(0, Number(e.target.value)))}
                    className="w-full px-3 py-2.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl font-mono font-bold dark:text-white"
                  />
                </div>

                <div className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                  <div>
                    <span className="font-bold text-slate-800 dark:text-white block">
                      {t('ফ্রন্টএন্ডে Seen দেখান', 'Show Seen on Frontend')}
                    </span>
                    <span className={`text-[10px] font-bold ${pShowSeenStats ? 'text-emerald-600' : 'text-slate-400'}`}>
                      {pShowSeenStats ? t('চালু (ON)', 'ON · Visible') : t('বন্ধ (OFF)', 'OFF · Hidden')}
                    </span>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={pShowSeenStats}
                    data-testid="toggle-product-seen-stats"
                    onClick={() => setPShowSeenStats(!pShowSeenStats)}
                    aria-label={t('ফ্রন্টএন্ডে Seen চালু বা বন্ধ করুন', 'Toggle Total & Today Seen visibility on storefront')}
                    className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer shrink-0 ${
                      pShowSeenStats ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
                    }`}
                  >
                    <span
                      className={`w-4 h-4 rounded-full bg-white block transition-transform absolute top-1 ${
                        pShowSeenStats ? 'left-6' : 'left-1'
                      }`}
                    />
                  </button>
                </div>
              </div>

              {/* Live Storefront Preview */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
                <span className="text-[11px] font-bold text-slate-500 block mb-2">
                  {t('স্টোরফ্রন্ট প্রিভিউ:', 'Storefront Display Preview:')}
                </span>
                <div data-testid="rating-storefront-preview" className="flex flex-wrap items-center gap-2 text-xs">
                  <div className="flex items-center gap-1 bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 px-2.5 py-1 rounded font-bold">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    <span className="tabular-nums">{Number(pRating || 0).toFixed(1)}</span>
                  </div>
                  <span className="text-slate-600 dark:text-slate-300 font-medium tabular-nums">
                    · {pReviewCount} {t('রিভিউ', 'verified reviews')} · {pSalesCount.toLocaleString()} {t('বিক্রি হয়েছে', 'units sold')}
                  </span>
                  {pShowSeenStats && (
                    <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300 font-semibold tabular-nums">
                      <span>·</span>
                      <Eye className="w-3.5 h-3.5" />
                      <span>
                        {pTotalSeen.toLocaleString()} {t('মোট ভিউ', 'total seen')} · {pTodaySeen.toLocaleString()} {t('আজ ভিউ', 'today seen')}
                      </span>
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: IMAGES GALLERY & PRIMARY THUMBNAIL */}
          {productModalTab === 'images' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                <div className="sm:col-span-7">
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {t('ছবির URL যুক্ত করুন', 'Add Image URL')}
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="url"
                      value={newImageUrl}
                      onChange={e => setNewImageUrl(e.target.value)}
                      placeholder="https://images.unsplash.com/..."
                      className="flex-1 px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl font-mono dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={handleAddImageUrl}
                      className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{t('যোগ করুন', 'Add')}</span>
                    </button>
                  </div>
                </div>

                <div className="sm:col-span-5">
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {t('ডিভাইস থেকে ছবি আপলোড', 'Upload Local Image')}
                  </label>
                  <label className="w-full px-3 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-dashed border-slate-300 dark:border-slate-600 rounded-xl font-bold flex items-center justify-center gap-1.5 cursor-pointer text-slate-700 dark:text-slate-200">
                    <Upload className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{t('ফাইল নির্বাচন করুন', 'Choose Image File')}</span>
                    <input type="file" accept="image/*" onChange={handleImageFileUpload} className="hidden" />
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {pImages.map((img, idx) => {
                  const isPrimary = pPrimaryImage === img;
                  return (
                    <div
                      key={`${img.slice(0, 32)}-${idx}`}
                      className={`rounded-xl border p-2 space-y-2 transition-all ${
                        isPrimary
                          ? 'border-emerald-500 bg-emerald-50/40 dark:bg-emerald-950/30 ring-2 ring-emerald-500/20'
                          : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40'
                      }`}
                    >
                      <div className="aspect-square rounded-lg overflow-hidden bg-slate-200 dark:bg-slate-800">
                        <img src={img} alt={`Product ${idx + 1}`} className="w-full h-full object-cover" />
                      </div>
                      <div className="flex items-center justify-between gap-1">
                        <button
                          type="button"
                          onClick={() => setPPrimaryImage(img)}
                          className={`flex-1 py-1 px-2 rounded-lg text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer ${
                            isPrimary
                              ? 'bg-emerald-600 text-white'
                              : 'bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-600'
                          }`}
                        >
                          {isPrimary && <Check className="w-3 h-3" />}
                          <span>{isPrimary ? t('থাম্বনেইল', 'Thumbnail') : t('মূল ছবি করুন', 'Set Primary')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveImage(img)}
                          aria-label={t('ছবি মুছুন', 'Remove image')}
                          className="p-1 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/60 rounded-lg cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Optional Product Video (YouTube Link) */}
              <div className="pt-5 border-t border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <label
                      htmlFor="product-video-url-input"
                      className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5"
                    >
                      <Video className="w-4 h-4 text-emerald-600" />
                      <span>{t('প্রোডাক্ট ভিডিও (YouTube লিংক — ঐচ্ছিক)', 'Product Video (YouTube Link — Optional)')}</span>
                    </label>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {t(
                        'যেকোনো YouTube লিংক দিন (watch?v=, youtu.be/ অথবা shorts/) — এটি প্রোডাক্ট পেজে ছবির গ্যালারির সাথে দেখা যাবে।',
                        'Paste any YouTube link (watch?v=, youtu.be/, or shorts/) to display alongside product images on the product page.'
                      )}
                    </p>
                  </div>
                  {pVideoUrl.trim() && (
                    <button
                      type="button"
                      onClick={() => setPVideoUrl('')}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 border border-rose-200 dark:border-rose-900 cursor-pointer shrink-0"
                    >
                      {t('ভিডিও মুছুন', 'Clear Video')}
                    </button>
                  )}
                </div>

                <input
                  id="product-video-url-input"
                  data-testid="input-product-video-url"
                  type="url"
                  value={pVideoUrl}
                  onChange={e => setPVideoUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=dQw4w9WgXcQ"
                  className={`w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border rounded-xl font-mono dark:text-white ${
                    isVideoUrlInvalid
                      ? 'border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-500/20'
                      : 'border-slate-300 dark:border-slate-700'
                  }`}
                />

                {isVideoUrlInvalid && (
                  <div
                    data-testid="product-video-url-error"
                    className="flex items-center gap-2 px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-[11px] font-semibold"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>
                      {t(
                        'সঠিক YouTube লিংক দিন (যেমন: https://www.youtube.com/watch?v=... বা https://youtu.be/...)।',
                        'Please enter a valid YouTube URL (e.g. https://www.youtube.com/watch?v=... or https://youtu.be/...).'
                      )}
                    </span>
                  </div>
                )}

                {parsedYoutubeId && youtubeThumbPreview && (
                  <div
                    data-testid="product-video-preview"
                    className="flex items-center gap-3 p-3 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60"
                  >
                    <div className="relative w-28 aspect-video rounded-lg overflow-hidden bg-slate-900 shrink-0 border border-slate-200 dark:border-slate-700">
                      <img
                        src={youtubeThumbPreview}
                        alt="YouTube video preview"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-slate-950/35 flex items-center justify-center">
                        <span className="w-8 h-8 rounded-full bg-rose-600 text-white flex items-center justify-center shadow">
                          <Play className="w-4 h-4 fill-white ml-0.5" />
                        </span>
                      </div>
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-600 text-white text-[10px] font-bold">
                          <Check className="w-3 h-3" />
                          {t('YouTube ভিডিও সংযুক্ত', 'YouTube Video Ready')}
                        </span>
                        <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                          ID: {parsedYoutubeId}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
                        {pVideoUrl.trim()}
                      </p>
                      <a
                        href={`https://www.youtube.com/watch?v=${parsedYoutubeId}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline"
                      >
                        <span>{t('YouTube-এ দেখুন', 'Open on YouTube')}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: VARIANTS (DYNAMIC OPTION GROUPS & COMBO MATRIX) */}
          {productModalTab === 'variants' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
                <div>
                  <strong className="text-slate-900 dark:text-white block">
                    {t('ডাইনামিক প্রোডাক্ট ভ্যারিয়েন্ট সক্রিয় করুন', 'Enable Dynamic Product Variants')}
                  </strong>
                  <span className="text-[11px] text-slate-500">
                    {t(
                      'পোশাকের জন্য Color/Size অথবা মোবাইল/ডিভাইসের জন্য RAM/Storage/Waist ইত্যাদি নাম কাস্টমাইজ করুন',
                      'Customize option names per product (e.g. Color & Size for apparel, RAM & Storage for electronics, Waist 32/34/36/40)'
                    )}
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={pHasVariants}
                  onChange={e => setPHasVariants(e.target.checked)}
                  className="accent-emerald-600 w-4 h-4 cursor-pointer"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Option Group 1 (Default: Color, customizable to RAM / Edition / Material etc.) */}
                <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-800 dark:text-slate-100">
                      {t(`উপলব্ধ ${option1Label}`, `Available ${option1Label}`)}
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {[
                        { en: 'Color', bn: 'কালার' },
                        { en: 'RAM', bn: 'র‍্যাম' },
                        { en: 'Storage', bn: 'স্টোরেজ' },
                        { en: 'Edition', bn: 'এডিশন' },
                      ].map(preset => (
                        <button
                          key={preset.en}
                          type="button"
                          onClick={() => {
                            setPOption1LabelEn(preset.en);
                            setPOption1LabelBn(preset.bn);
                          }}
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold cursor-pointer border transition-colors ${
                            pOption1LabelEn.trim().toLowerCase() === preset.en.toLowerCase()
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-emerald-500'
                          }`}
                        >
                          {preset.en}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Custom Option 1 Group Title (EN & BN) */}
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                        {t('অপশন ১ নাম (EN)', 'Option 1 Title (EN)')}
                      </label>
                      <input
                        type="text"
                        data-testid="input-option1-label-en"
                        value={pOption1LabelEn}
                        onChange={e => setPOption1LabelEn(e.target.value)}
                        placeholder="Color / RAM / Model"
                        className="w-full px-2 py-1 text-[11px] font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                        {t('অপশন ১ নাম (বাংলা)', 'Option 1 Title (BN)')}
                      </label>
                      <input
                        type="text"
                        data-testid="input-option1-label-bn"
                        value={pOption1LabelBn}
                        onChange={e => setPOption1LabelBn(e.target.value)}
                        placeholder="কালার / র‍্যাম / মডেল"
                        className="w-full px-2 py-1 text-[11px] font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg dark:text-white"
                      />
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      data-testid="input-add-option1-value"
                      value={pNewColor}
                      onChange={e => setPNewColor(e.target.value)}
                      placeholder={
                        pOption1LabelEn.toLowerCase().includes('ram')
                          ? 'RAM 16 / RAM 32 / RAM 64'
                          : 'কালো (Black) / 16GB / Silver'
                      }
                      className="flex-1 px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg dark:text-white"
                    />
                    <button
                      type="button"
                      data-testid="btn-add-option1-value"
                      onClick={() => {
                        const c = pNewColor.trim();
                        if (c && !pAvailableColors.includes(c)) {
                          setPAvailableColors(prev => [...prev, c]);
                        }
                        setPNewColor('');
                      }}
                      className="px-3 py-1.5 bg-slate-900 dark:bg-emerald-600 text-white rounded-lg font-bold cursor-pointer"
                    >
                      {t('যোগ', 'Add')}
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {pAvailableColors.map((color, idx) => (
                      <span
                        key={`${color || 'color'}-${idx}`}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-[11px] font-semibold"
                      >
                        {color}
                        <button
                          type="button"
                          onClick={() => setPAvailableColors(prev => prev.filter(x => x !== color))}
                          className="text-rose-500 hover:text-rose-700 cursor-pointer"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                </div>

                {/* Option Group 2 (Default: Size, customizable to Storage / Waist Size / Capacity etc.) */}
                <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-800 dark:text-slate-100">
                      {t(`উপলব্ধ ${option2Label}`, `Available ${option2Label}`)}
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {[
                        { en: 'Size', bn: 'সাইজ' },
                        { en: 'Storage', bn: 'স্টোরেজ' },
                        { en: 'RAM', bn: 'র‍্যাম' },
                        { en: 'Capacity', bn: 'ক্যাপাসিটি' },
                      ].map(preset => (
                        <button
                          key={preset.en}
                          type="button"
                          onClick={() => {
                            setPOption2LabelEn(preset.en);
                            setPOption2LabelBn(preset.bn);
                          }}
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold cursor-pointer border transition-colors ${
                            pOption2LabelEn.trim().toLowerCase() === preset.en.toLowerCase()
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-emerald-500'
                          }`}
                        >
                          {preset.en}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Custom Option 2 Group Title (EN & BN) */}
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                        {t('অপশন ২ নাম (EN)', 'Option 2 Title (EN)')}
                      </label>
                      <input
                        type="text"
                        data-testid="input-option2-label-en"
                        value={pOption2LabelEn}
                        onChange={e => setPOption2LabelEn(e.target.value)}
                        placeholder="Size / Storage / Waist"
                        className="w-full px-2 py-1 text-[11px] font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                        {t('অপশন ২ নাম (বাংলা)', 'Option 2 Title (BN)')}
                      </label>
                      <input
                        type="text"
                        data-testid="input-option2-label-bn"
                        value={pOption2LabelBn}
                        onChange={e => setPOption2LabelBn(e.target.value)}
                        placeholder="সাইজ / স্টোরেজ / ওয়েস্ট"
                        className="w-full px-2 py-1 text-[11px] font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg dark:text-white"
                      />
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      data-testid="input-add-option2-value"
                      value={pNewSize}
                      onChange={e => setPNewSize(e.target.value)}
                      placeholder="32 / 34 / 36 / 40 / 128GB / XL"
                      className="flex-1 px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg dark:text-white"
                    />
                    <button
                      type="button"
                      data-testid="btn-add-option2-value"
                      onClick={() => {
                        const s = pNewSize.trim();
                        if (s && !pAvailableSizes.includes(s)) {
                          setPAvailableSizes(prev => [...prev, s]);
                        }
                        setPNewSize('');
                      }}
                      className="px-3 py-1.5 bg-slate-900 dark:bg-emerald-600 text-white rounded-lg font-bold cursor-pointer"
                    >
                      {t('যোগ', 'Add')}
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {pAvailableSizes.map((size, idx) => (
                      <span
                        key={`${size || 'size'}-${idx}`}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-[11px] font-semibold"
                      >
                        {size}
                        <button
                          type="button"
                          onClick={() => setPAvailableSizes(prev => prev.filter(x => x !== size))}
                          className="text-rose-500 hover:text-rose-700 cursor-pointer"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-700 dark:text-slate-200">
                  {t('ভ্যারিয়েন্ট মূল্য ও স্টক ম্যাট্রিক্স', 'Variant Pricing & Stock Matrix')} ({pVariants.length})
                </span>
                <button
                  type="button"
                  onClick={handleGenerateMatrix}
                  className="px-3 py-1.5 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700 rounded-lg font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{t(`${option1Label} × ${option2Label} কম্বিনেশন তৈরি করুন`, `Generate ${option1Label} × ${option2Label} Matrix`)}</span>
                </button>
              </div>

              {pVariants.length > 0 && (
                <div className="overflow-x-auto border border-slate-200 dark:border-slate-700 rounded-xl">
                  <table className="w-full text-[11px] text-left">
                    <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 font-bold">
                      <tr>
                        <th className="p-2">{option1Label}</th>
                        <th className="p-2">{option2Label}</th>
                        <th className="p-2">{t('মূল্য (৳)', 'Price (৳)')}</th>
                        <th className="p-2">{t('স্টক', 'Stock')}</th>
                        <th className="p-2">{t('SKU', 'SKU')}</th>
                        <th className="p-2 text-right">{t('মুছুন', 'Del')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {assignUniqueListKeys(
                        pVariants,
                        'variant',
                        v => [v.id, v.sku, [v.color, v.size].filter(Boolean).join('-')]
                      ).map(({ item: v, key, index: idx }) => (
                        <tr key={key}>
                          <td className="p-2">
                            <input
                              type="text"
                              value={v.color || ''}
                              onChange={e => updateVariantField(idx, { color: e.target.value || undefined })}
                              placeholder="—"
                              className="w-24 px-2 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded"
                            />
                          </td>
                          <td className="p-2">
                            <input
                              type="text"
                              value={v.size || ''}
                              onChange={e => updateVariantField(idx, { size: e.target.value || undefined })}
                              placeholder="—"
                              className="w-16 px-2 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded"
                            />
                          </td>
                          <td className="p-2">
                            <input
                              type="number"
                              value={v.price}
                              onChange={e => updateVariantField(idx, { price: Number(e.target.value) })}
                              className="w-20 px-2 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded font-mono font-bold"
                            />
                          </td>
                          <td className="p-2">
                            <input
                              type="number"
                              value={v.stock}
                              onChange={e => updateVariantField(idx, { stock: Number(e.target.value) })}
                              className="w-16 px-2 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded font-mono"
                            />
                          </td>
                          <td className="p-2">
                            <input
                              type="text"
                              value={v.sku || ''}
                              onChange={e => updateVariantField(idx, { sku: e.target.value })}
                              className="w-24 px-2 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded font-mono"
                            />
                          </td>
                          <td className="p-2 text-right">
                            <button
                              type="button"
                              onClick={() => setPVariants(prev => prev.filter((_, i) => i !== idx))}
                              className="p-1 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950 rounded cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 4.5: SMART BUNDLE & BULK SAVINGS */}
          {productModalTab === 'bundle' && (
            <AdminBundleSection
              productId={editingProduct?.id}
              productType={pProductType}
              setProductType={setPProductType}
              bundleConfig={pBundleConfig}
              setBundleConfig={setPBundleConfig}
              bulkDiscountConfig={pBulkDiscountConfig}
              setBulkDiscountConfig={setPBulkDiscountConfig}
              basePrice={Number(pPrice) || 0}
              allProducts={allProducts}
              isBundleSystemEnabled={isBundleSystemEnabled}
              isBulkSystemEnabled={isBulkSystemEnabled}
              lang={lang}
              t={t}
            />
          )}

          {/* TAB 4.8: PRODUCT CUSTOMIZATION (PHOTO UPLOAD + TEXT NOTE) */}
          {productModalTab === 'customize' && (
            <div className="space-y-4">
              {!isCustomizationSystemEnabled && (
                <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-amber-800 dark:text-amber-200 flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <p className="text-[11px] leading-relaxed">
                    {t(
                      'স্টোর সেটিংস থেকে গ্লোবাল "Product Customize" অপশন বর্তমানে বন্ধ (OFF) আছে। স্টোরফ্রন্টে দেখাতে চাইলে সেটিংস থেকে এটি চালু করুন।',
                      'Global "Product Customize" master switch is currently OFF in Store Settings. Turn it ON in Settings to display customization on the storefront.'
                    )}
                  </p>
                </div>
              )}

              {/* Enable/Disable Toggle for this Product */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3">
                <div>
                  <strong className="text-slate-900 dark:text-white block text-xs sm:text-sm">
                    {t('এই পণ্যে কাস্টমাইজেশন চালু করুন (ছবি ও টেক্সট নোট)', 'Enable Customization on This Product')}
                  </strong>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    {t(
                      'সক্রিয় করলে কাস্টমার প্রোডাক্ট পেজে মেইন ইমেজ, অতিরিক্ত ইমেজ এবং টেক্সট নোট জমা দিতে পারবে।',
                      'When enabled, customers can upload a main image, extra images, and submit a custom text note on the product page.'
                    )}
                  </span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={pCustomizationConfig.enabled}
                  data-testid="toggle-product-customization"
                  onClick={() =>
                    setPCustomizationConfig(prev => ({
                      ...prev,
                      enabled: !prev.enabled,
                    }))
                  }
                  className={`w-12 h-6 rounded-full transition-colors relative cursor-pointer shrink-0 ${
                    pCustomizationConfig.enabled ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                >
                  <span
                    className={`w-4 h-4 rounded-full bg-white block transition-transform absolute top-1 ${
                      pCustomizationConfig.enabled ? 'left-7' : 'left-1'
                    }`}
                  />
                </button>
              </div>

              {/* Section Header Titles */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {t('কাস্টমাইজ ব্যাজ শিরোনাম (ইংরেজি)', 'Section Pill Title (English)')}
                  </label>
                  <input
                    type="text"
                    value={pCustomizationConfig.sectionTitleEn || ''}
                    onChange={e =>
                      setPCustomizationConfig(prev => ({ ...prev, sectionTitleEn: e.target.value }))
                    }
                    placeholder="Customize Your Product"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {t('কাস্টমাইজ ব্যাজ শিরোনাম (বাংলা)', 'Section Pill Title (Bengali)')}
                  </label>
                  <input
                    type="text"
                    value={pCustomizationConfig.sectionTitleBn || ''}
                    onChange={e =>
                      setPCustomizationConfig(prev => ({ ...prev, sectionTitleBn: e.target.value }))
                    }
                    placeholder="আপনার পণ্য কাস্টমাইজ করুন"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl dark:text-white"
                  />
                </div>
              </div>

              {/* 1. Main Image Upload Card */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ImageIcon className="w-4 h-4 text-emerald-600" />
                    <span className="font-bold text-slate-900 dark:text-white">
                      {t('১. মেইন ইমেজ আপলোড অপশন', '1. Main Image Upload Option')}
                    </span>
                  </div>
                  <div className="flex items-center gap-4">
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        data-testid="checkbox-custom-main-required"
                        checked={pCustomizationConfig.mainImageRequired}
                        disabled={!pCustomizationConfig.allowMainImage}
                        onChange={e =>
                          setPCustomizationConfig(prev => ({ ...prev, mainImageRequired: e.target.checked }))
                        }
                        className="accent-emerald-600 w-3.5 h-3.5"
                      />
                      <span>{t('বাধ্যতামূলক (Required)', 'Required')}</span>
                    </label>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={pCustomizationConfig.allowMainImage}
                      data-testid="toggle-custom-main-image"
                      onClick={() =>
                        setPCustomizationConfig(prev => ({ ...prev, allowMainImage: !prev.allowMainImage }))
                      }
                      className={`w-10 h-5 rounded-full transition-colors relative cursor-pointer ${
                        pCustomizationConfig.allowMainImage ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
                      }`}
                    >
                      <span
                        className={`w-3.5 h-3.5 rounded-full bg-white block transition-transform absolute top-[3px] ${
                          pCustomizationConfig.allowMainImage ? 'left-5' : 'left-1'
                        }`}
                      />
                    </button>
                  </div>
                </div>

                {pCustomizationConfig.allowMainImage && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                        {t('লেবেল (ইংরেজি)', 'Label (English)')}
                      </label>
                      <input
                        type="text"
                        value={pCustomizationConfig.mainImageLabelEn || ''}
                        onChange={e =>
                          setPCustomizationConfig(prev => ({ ...prev, mainImageLabelEn: e.target.value }))
                        }
                        placeholder="Upload Main Image"
                        className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                        {t('লেবেল (বাংলা)', 'Label (Bengali)')}
                      </label>
                      <input
                        type="text"
                        value={pCustomizationConfig.mainImageLabelBn || ''}
                        onChange={e =>
                          setPCustomizationConfig(prev => ({ ...prev, mainImageLabelBn: e.target.value }))
                        }
                        placeholder="প্রধান ছবি আপলোড করুন"
                        className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg dark:text-white"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* 2. Extra Images Upload Card */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Layers className="w-4 h-4 text-emerald-600" />
                    <span className="font-bold text-slate-900 dark:text-white">
                      {t('২. অতিরিক্ত ছবি আপলোড (সর্বোচ্চ সংখ্যা সহ)', '2. Extra Images Upload (Multi-photo)')}
                    </span>
                  </div>
                  <div className="flex items-center gap-4">
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        data-testid="checkbox-custom-extra-required"
                        checked={pCustomizationConfig.extraImagesRequired}
                        disabled={!pCustomizationConfig.allowExtraImages}
                        onChange={e =>
                          setPCustomizationConfig(prev => ({ ...prev, extraImagesRequired: e.target.checked }))
                        }
                        className="accent-emerald-600 w-3.5 h-3.5"
                      />
                      <span>{t('বাধ্যতামূলক (Required)', 'Required')}</span>
                    </label>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={pCustomizationConfig.allowExtraImages}
                      data-testid="toggle-custom-extra-images"
                      onClick={() =>
                        setPCustomizationConfig(prev => ({ ...prev, allowExtraImages: !prev.allowExtraImages }))
                      }
                      className={`w-10 h-5 rounded-full transition-colors relative cursor-pointer ${
                        pCustomizationConfig.allowExtraImages ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
                      }`}
                    >
                      <span
                        className={`w-3.5 h-3.5 rounded-full bg-white block transition-transform absolute top-[3px] ${
                          pCustomizationConfig.allowExtraImages ? 'left-5' : 'left-1'
                        }`}
                      />
                    </button>
                  </div>
                </div>

                {pCustomizationConfig.allowExtraImages && (
                  <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 pt-1">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                        {t('সর্বোচ্চ ছবি', 'Max Images')}
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={10}
                        data-testid="input-custom-max-extra"
                        value={pCustomizationConfig.maxExtraImages}
                        onChange={e => {
                          const nextMax = Math.min(10, Math.max(1, Number(e.target.value) || 1));
                          setPCustomizationConfig(prev => ({
                            ...prev,
                            maxExtraImages: nextMax,
                            extraImagesLabelEn:
                              !prev.extraImagesLabelEn || /^Upload Another \d+ Images?$/i.test(prev.extraImagesLabelEn.trim())
                                ? `Upload Another ${nextMax} Image${nextMax > 1 ? 's' : ''}`
                                : prev.extraImagesLabelEn,
                          }));
                        }}
                        className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono font-bold dark:text-white"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                        {t('লেবেল (ইংরেজি)', 'Label (English)')}
                      </label>
                      <input
                        type="text"
                        value={pCustomizationConfig.extraImagesLabelEn || ''}
                        onChange={e =>
                          setPCustomizationConfig(prev => ({ ...prev, extraImagesLabelEn: e.target.value }))
                        }
                        placeholder="Upload Another 4 Images"
                        className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg dark:text-white"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                        {t('লেবেল (বাংলা)', 'Label (Bengali)')}
                      </label>
                      <input
                        type="text"
                        value={pCustomizationConfig.extraImagesLabelBn || ''}
                        onChange={e =>
                          setPCustomizationConfig(prev => ({ ...prev, extraImagesLabelBn: e.target.value }))
                        }
                        placeholder="আরও ৪টি ছবি আপলোড করুন"
                        className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg dark:text-white"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* 3. Custom Text Note Card */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-emerald-600" />
                    <span className="font-bold text-slate-900 dark:text-white">
                      {t('৩. কাস্টম টেক্সট / নোট ইনপুট', '3. Custom Text Note Input')}
                    </span>
                  </div>
                  <div className="flex items-center gap-4">
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        data-testid="checkbox-custom-note-required"
                        checked={pCustomizationConfig.textNoteRequired}
                        disabled={!pCustomizationConfig.allowTextNote}
                        onChange={e =>
                          setPCustomizationConfig(prev => ({ ...prev, textNoteRequired: e.target.checked }))
                        }
                        className="accent-emerald-600 w-3.5 h-3.5"
                      />
                      <span>{t('বাধ্যতামূলক (Required)', 'Required')}</span>
                    </label>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={pCustomizationConfig.allowTextNote}
                      data-testid="toggle-custom-text-note"
                      onClick={() =>
                        setPCustomizationConfig(prev => ({ ...prev, allowTextNote: !prev.allowTextNote }))
                      }
                      className={`w-10 h-5 rounded-full transition-colors relative cursor-pointer ${
                        pCustomizationConfig.allowTextNote ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
                      }`}
                    >
                      <span
                        className={`w-3.5 h-3.5 rounded-full bg-white block transition-transform absolute top-[3px] ${
                          pCustomizationConfig.allowTextNote ? 'left-5' : 'left-1'
                        }`}
                      />
                    </button>
                  </div>
                </div>

                {pCustomizationConfig.allowTextNote && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                        {t('টেক্সট হেডিং (ইংরেজি)', 'Field Label (English)')}
                      </label>
                      <input
                        type="text"
                        value={pCustomizationConfig.textNoteLabelEn || ''}
                        onChange={e =>
                          setPCustomizationConfig(prev => ({ ...prev, textNoteLabelEn: e.target.value }))
                        }
                        placeholder="Please submit any text you want to add"
                        className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                        {t('টেক্সট হেডিং (বাংলা)', 'Field Label (Bengali)')}
                      </label>
                      <input
                        type="text"
                        value={pCustomizationConfig.textNoteLabelBn || ''}
                        onChange={e =>
                          setPCustomizationConfig(prev => ({ ...prev, textNoteLabelBn: e.target.value }))
                        }
                        placeholder="আপনার পছন্দের টেক্সট বা নোট লিখুন"
                        className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                        {t('প্লেসহোল্ডার (ইংরেজি)', 'Placeholder (English)')}
                      </label>
                      <input
                        type="text"
                        value={pCustomizationConfig.textNotePlaceholderEn || ''}
                        onChange={e =>
                          setPCustomizationConfig(prev => ({ ...prev, textNotePlaceholderEn: e.target.value }))
                        }
                        placeholder="Write any custom text, name, or instructions..."
                        className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                        {t('প্লেসহোল্ডার (বাংলা)', 'Placeholder (Bengali)')}
                      </label>
                      <input
                        type="text"
                        value={pCustomizationConfig.textNotePlaceholderBn || ''}
                        onChange={e =>
                          setPCustomizationConfig(prev => ({ ...prev, textNotePlaceholderBn: e.target.value }))
                        }
                        placeholder="নাম, তারিখ বা বিশেষ বার্তা লিখুন..."
                        className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg dark:text-white"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 5: PRODUCT SEO */}
          {productModalTab === 'seo' && (
            <div className="space-y-4">
              {/* Product SEO Thumbnail & OG Image Card */}
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row items-start sm:items-center gap-4">
                <div className="w-20 h-20 rounded-xl overflow-hidden bg-slate-200 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shrink-0">
                  {activeThumbnail ? (
                    <img
                      data-testid="seo-thumbnail-image"
                      src={activeThumbnail}
                      alt={pNameEn || pNameBn || 'SEO Thumbnail'}
                      onError={handleProductImageError}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-400">
                      <ImageIcon className="w-6 h-6" />
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0 space-y-2">
                  <div>
                    <span className="font-bold text-slate-800 dark:text-white block">
                      {t('এসইও ও সোশ্যাল শেয়ার থাম্বনেইল (OG Image)', 'SEO & Social Share Thumbnail (og:image)')}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block truncate">
                      {activeThumbnail || t('কোনো ছবি নির্বাচন করা হয়নি', 'No thumbnail image selected')}
                    </span>
                  </div>
                  {pImages.length > 0 && (
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                      {pImages.map((imgUrl, idx) => (
                        <button
                          key={`${imgUrl.slice(0, 24)}-${idx}`}
                          type="button"
                          onClick={() => setPPrimaryImage(imgUrl)}
                          title={t('এসইও থাম্বনেইল হিসেবে সেট করুন', 'Use as SEO Thumbnail')}
                          className={`w-9 h-9 rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer transition-all ${
                            activeThumbnail === imgUrl
                              ? 'border-emerald-600 ring-2 ring-emerald-500/30 scale-105'
                              : 'border-slate-200 dark:border-slate-700 opacity-65 hover:opacity-100'
                          }`}
                        >
                          <img src={imgUrl} alt={`SEO thumb ${idx + 1}`} onError={handleProductImageError} className="w-full h-full object-cover" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {t('এসইও মেটা টাইটেল (SEO Meta Title)', 'SEO Meta Title')}
                </label>
                <input
                  type="text"
                  value={pMetaTitle}
                  onChange={e => setPMetaTitle(e.target.value)}
                  placeholder={`${pNameEn || pNameBn || 'Product Title'} | AmarDokan`}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl dark:text-white"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {t('এসইও মেটা বিবরণ (SEO Meta Description)', 'SEO Meta Description')}
                </label>
                <textarea
                  rows={3}
                  value={pMetaDescription}
                  onChange={e => setPMetaDescription(e.target.value)}
                  placeholder={pDescEn || pDescBn}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl dark:text-white"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {t('এসইও কীওয়ার্ডস (কমা দিয়ে আলাদা করুন)', 'SEO Keywords (Comma separated)')}
                </label>
                <input
                  type="text"
                  value={pMetaKeywords}
                  onChange={e => setPMetaKeywords(e.target.value)}
                  placeholder="t-shirt, cotton, premium, bangladesh ecommerce"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl dark:text-white"
                />
              </div>

              {/* Google Search Rich Snippet Preview with Thumbnail */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  {t('গুগল সার্চ ও থাম্বনেইল প্রিভিউ (Google SERP Preview)', 'Google Search & Thumbnail Preview')}
                </span>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="text-sm font-bold text-blue-700 dark:text-blue-400 truncate">
                      {pMetaTitle || `${pNameEn || pNameBn || 'Product'} | AmarDokan`}
                    </div>
                    <div className="text-[11px] text-emerald-700 dark:text-emerald-400 font-mono truncate">
                      https://amardokan.com/product/{editingProduct?.slug || 'product-slug'}
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 line-clamp-2">
                      {pMetaDescription || pDescEn || pDescBn}
                    </p>
                  </div>
                  {activeThumbnail && (
                    <img
                      data-testid="seo-serp-thumbnail"
                      src={activeThumbnail}
                      alt="SERP Thumbnail"
                      onError={handleProductImageError}
                      className="w-16 h-16 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                    />
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Footer Save Bar */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl font-bold cursor-pointer"
            >
              {t('বাতিল করুন', 'Cancel')}
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold transition-all shadow-md shadow-emerald-600/20 cursor-pointer flex items-center gap-1.5"
            >
              <Save className="w-4 h-4" />
              <span>{editingProduct ? t('পরিবর্তন সংরক্ষণ করুন', 'Update Product') : t('পণ্য সংরক্ষণ করুন', 'Save Product')}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
