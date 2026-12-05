import React from 'react';
import { X, Save, FolderTree, CreditCard, Layers, MapPin } from 'lucide-react';
import {
  Category,
  DeliveryDistrict,
  DisplayMode,
  GridColumns,
  HomepageSectionConfig,
  Language,
  PaymentGatewayConfig,
} from '../types/ecommerce';
import { assignUniqueListKeys } from '../utils/inventory';

interface AdminCategoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (e: React.FormEvent) => Promise<void>;
  editingCategory: Category | null;
  cNameBn: string;
  setCNameBn: (v: string) => void;
  cNameEn: string;
  setCNameEn: (v: string) => void;
  cSlug: string;
  setCSlug: (v: string) => void;
  cIcon: string;
  setCIcon: (v: string) => void;
  t: (bn: string, en: string) => string;
}

export const AdminCategoryModal: React.FC<AdminCategoryModalProps> = ({
  isOpen,
  onClose,
  onSave,
  editingCategory,
  cNameBn,
  setCNameBn,
  cNameEn,
  setCNameEn,
  cSlug,
  setCSlug,
  cIcon,
  setCIcon,
  t,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800 mb-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <FolderTree className="w-4 h-4 text-emerald-600" />
            <span>
              {editingCategory
                ? t('ক্যাটাগরি সম্পাদনা করুন', 'Edit Category')
                : t('নতুন ক্যাটাগরি যোগ করুন', 'Add New Category')}
            </span>
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('বন্ধ করুন', 'Close')}
            className="text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={onSave} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              {t('ক্যাটাগরির নাম (বাংলা)', 'Category Name (Bengali)')} *
            </label>
            <input
              type="text"
              required
              value={cNameBn}
              onChange={e => setCNameBn(e.target.value)}
              placeholder="ইলেকট্রনিক্স ও গ্যাজেট"
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl dark:text-white"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              {t('ক্যাটাগরির নাম (ইংরেজি)', 'Category Name (English)')} *
            </label>
            <input
              type="text"
              required
              value={cNameEn}
              onChange={e => setCNameEn(e.target.value)}
              placeholder="Electronics & Gadgets"
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl dark:text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                {t('স্লাগ (Slug)', 'URL Slug')}
              </label>
              <input
                type="text"
                value={cSlug}
                onChange={e => setCSlug(e.target.value)}
                disabled={Boolean(editingCategory)}
                placeholder="electronics"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl font-mono disabled:opacity-60 dark:text-white"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                {t('আইকন নাম', 'Icon Key')}
              </label>
              <select
                value={cIcon}
                onChange={e => setCIcon(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl dark:text-white"
              >
                <option value="Package">Package</option>
                <option value="Smartphone">Smartphone</option>
                <option value="Shirt">Shirt</option>
                <option value="Watch">Watch</option>
                <option value="Home">Home</option>
                <option value="Sparkles">Sparkles</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl font-bold cursor-pointer"
            >
              {t('বাতিল', 'Cancel')}
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{t('সংরক্ষণ করুন', 'Save Category')}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface AdminGatewayModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (e: React.FormEvent) => Promise<void>;
  editingGateway: PaymentGatewayConfig | null;
  gwCode: string;
  setGwCode: (v: string) => void;
  gwNameBn: string;
  setGwNameBn: (v: string) => void;
  gwNameEn: string;
  setGwNameEn: (v: string) => void;
  gwType: string;
  setGwType: (v: string) => void;
  gwIsActive: boolean;
  setGwIsActive: (v: boolean) => void;
  gwIsSandbox: boolean;
  setGwIsSandbox: (v: boolean) => void;
  gwMerchantNumber: string;
  setGwMerchantNumber: (v: string) => void;
  gwStoreId: string;
  setGwStoreId: (v: string) => void;
  gwPublicKey: string;
  setGwPublicKey: (v: string) => void;
  gwPrivateKey: string;
  setGwPrivateKey: (v: string) => void;
  gwInstructionsBn: string;
  setGwInstructionsBn: (v: string) => void;
  gwInstructionsEn: string;
  setGwInstructionsEn: (v: string) => void;
  gwChargePercent: string;
  setGwChargePercent: (v: string) => void;
  t: (bn: string, en: string) => string;
}

export const AdminGatewayModal: React.FC<AdminGatewayModalProps> = ({
  isOpen,
  onClose,
  onSave,
  editingGateway,
  gwCode,
  setGwCode,
  gwNameBn,
  setGwNameBn,
  gwNameEn,
  setGwNameEn,
  gwType,
  setGwType,
  gwIsActive,
  setGwIsActive,
  gwIsSandbox,
  setGwIsSandbox,
  gwMerchantNumber,
  setGwMerchantNumber,
  gwStoreId,
  setGwStoreId,
  gwPublicKey,
  setGwPublicKey,
  gwPrivateKey,
  setGwPrivateKey,
  gwInstructionsBn,
  setGwInstructionsBn,
  gwInstructionsEn,
  setGwInstructionsEn,
  gwChargePercent,
  setGwChargePercent,
  t,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800 mb-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-emerald-600" />
            <span>
              {editingGateway
                ? t('পেমেন্ট গেটওয়ে ও API সেটিংস সম্পাদনা', 'Edit Payment Gateway & API Keys')
                : t('নতুন পেমেন্ট গেটওয়ে যুক্ত করুন', 'Add New Payment Gateway')}
            </span>
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('বন্ধ করুন', 'Close')}
            className="text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={onSave} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                {t('গেটওয়ে কোড', 'Gateway Code')} *
              </label>
              <input
                type="text"
                required
                value={gwCode}
                onChange={e => setGwCode(e.target.value.toLowerCase())}
                placeholder="bkash / nagad / rocket / upay"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl font-mono dark:text-white"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                {t('গেটওয়ে টাইপ', 'Gateway Type')}
              </label>
              <select
                value={gwType}
                onChange={e => setGwType(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl dark:text-white"
              >
                <option value="mobile_banking">{t('মোবাইল ব্যাংকিং (MFS)', 'Mobile Banking')}</option>
                <option value="cards">{t('কার্ড ও নেট ব্যাংকিং', 'Cards & Netbanking')}</option>
                <option value="qr_code">{t('বাংলা QR / স্ক্যান', 'Bangla QR')}</option>
                <option value="cod">{t('ক্যাশ অন ডেলিভারি (COD)', 'Cash On Delivery')}</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                {t('চার্জ (%)', 'Fee Charge (%)')}
              </label>
              <input
                type="text"
                value={gwChargePercent}
                onChange={e => setGwChargePercent(e.target.value)}
                placeholder="0.00"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl font-mono dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                {t('নাম (বাংলা)', 'Display Name (Bengali)')} *
              </label>
              <input
                type="text"
                required
                value={gwNameBn}
                onChange={e => setGwNameBn(e.target.value)}
                placeholder="বিকাশ (bKash)"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl dark:text-white"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                {t('নাম (ইংরেজি)', 'Display Name (English)')} *
              </label>
              <input
                type="text"
                required
                value={gwNameEn}
                onChange={e => setGwNameEn(e.target.value)}
                placeholder="bKash Payment"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                {t('মার্চেন্ট ওয়ালেট / নম্বর', 'Merchant Wallet / Number')}
              </label>
              <input
                type="text"
                value={gwMerchantNumber}
                onChange={e => setGwMerchantNumber(e.target.value)}
                placeholder="017XXXXXXXX"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl font-mono dark:text-white"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                {t('স্টোর আইডি / অ্যাপ কী', 'Store ID / App Key')}
              </label>
              <input
                type="text"
                value={gwStoreId}
                onChange={e => setGwStoreId(e.target.value)}
                placeholder="amardokan_live"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl font-mono dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                {t('পাবলিক কী (Public Key / Username)', 'Public Key / API Key')}
              </label>
              <input
                type="text"
                value={gwPublicKey}
                onChange={e => setGwPublicKey(e.target.value)}
                placeholder="pk_live_..."
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl font-mono dark:text-white"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                {t('প্রাইভেট কী (Private Key / Secret)', 'Private Key / App Secret')}
              </label>
              <input
                type="text"
                value={gwPrivateKey}
                onChange={e => setGwPrivateKey(e.target.value)}
                placeholder="sk_live_..."
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl font-mono dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                {t('পেমেন্ট নির্দেশনা (বাংলা)', 'Instructions (Bengali)')}
              </label>
              <textarea
                rows={2}
                value={gwInstructionsBn}
                onChange={e => setGwInstructionsBn(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl dark:text-white"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                {t('পেমেন্ট নির্দেশনা (ইংরেজি)', 'Instructions (English)')}
              </label>
              <textarea
                rows={2}
                value={gwInstructionsEn}
                onChange={e => setGwInstructionsEn(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl dark:text-white"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-6 pt-1">
            <label className="inline-flex items-center gap-2 font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={gwIsActive}
                onChange={e => setGwIsActive(e.target.checked)}
                className="accent-emerald-600 w-4 h-4"
              />
              <span>{t('গেটওয়ে সক্রিয় রাখুন (Active)', 'Gateway Active')}</span>
            </label>
            <label className="inline-flex items-center gap-2 font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={gwIsSandbox}
                onChange={e => setGwIsSandbox(e.target.checked)}
                className="accent-amber-600 w-4 h-4"
              />
              <span>{t('স্যান্ডবক্স / টেস্ট মোড (Sandbox)', 'Sandbox / Test Mode')}</span>
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl font-bold cursor-pointer"
            >
              {t('বাতিল', 'Cancel')}
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{t('সংরক্ষণ করুন', 'Save Gateway')}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface AdminSectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (e: React.FormEvent) => Promise<void>;
  editingSection: HomepageSectionConfig | null;
  categories: Category[];
  lang: Language;
  t: (bn: string, en: string) => string;
  secTitleBn: string;
  setSecTitleBn: (v: string) => void;
  secTitleEn: string;
  setSecTitleEn: (v: string) => void;
  secSubtitleBn: string;
  setSecSubtitleBn: (v: string) => void;
  secSubtitleEn: string;
  setSecSubtitleEn: (v: string) => void;
  secType: 'category_products' | 'just_for_you' | 'top_selling' | 'new_arrivals' | 'custom';
  setSecType: (v: 'category_products' | 'just_for_you' | 'top_selling' | 'new_arrivals' | 'custom') => void;
  secCategory: string;
  setSecCategory: (v: string) => void;
  secShowSubtitle: boolean;
  setSecShowSubtitle: (v: boolean) => void;
  secShowProducts: boolean;
  setSecShowProducts: (v: boolean) => void;
  secColumns: GridColumns;
  setSecColumns: (v: GridColumns) => void;
  secLimit: number;
  setSecLimit: (v: number) => void;
  secDisplayMode: DisplayMode;
  setSecDisplayMode: (v: DisplayMode) => void;
  secShowViewAll: boolean;
  setSecShowViewAll: (v: boolean) => void;
}

export const AdminSectionModal: React.FC<AdminSectionModalProps> = ({
  isOpen,
  onClose,
  onSave,
  editingSection,
  categories,
  lang,
  t,
  secTitleBn,
  setSecTitleBn,
  secTitleEn,
  setSecTitleEn,
  secSubtitleBn,
  setSecSubtitleBn,
  secSubtitleEn,
  setSecSubtitleEn,
  secType,
  setSecType,
  secCategory,
  setSecCategory,
  secShowSubtitle,
  setSecShowSubtitle,
  secShowProducts,
  setSecShowProducts,
  secColumns,
  setSecColumns,
  secLimit,
  setSecLimit,
  secDisplayMode,
  setSecDisplayMode,
  secShowViewAll,
  setSecShowViewAll,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800 mb-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Layers className="w-4 h-4 text-emerald-600" />
            <span>
              {editingSection
                ? t('হোমপেজ সেকশন সম্পাদনা করুন', 'Edit Homepage Section')
                : t('নতুন হোমপেজ সেকশন যুক্ত করুন', 'Add New Homepage Section')}
            </span>
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('বন্ধ করুন', 'Close')}
            className="text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={onSave} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                {t('সেকশন শিরোনাম (বাংলা)', 'Section Title (Bengali)')} *
              </label>
              <input
                type="text"
                required
                value={secTitleBn}
                onChange={e => setSecTitleBn(e.target.value)}
                placeholder="ফ্যাশন ও লাইফস্টাইল"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl dark:text-white"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                {t('সেকশন শিরোনাম (ইংরেজি)', 'Section Title (English)')} *
              </label>
              <input
                type="text"
                required
                value={secTitleEn}
                onChange={e => setSecTitleEn(e.target.value)}
                placeholder="Fashion & Lifestyle"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                {t('সাবটাইটেল (বাংলা)', 'Subtitle (Bengali)')}
              </label>
              <input
                type="text"
                value={secSubtitleBn}
                onChange={e => setSecSubtitleBn(e.target.value)}
                placeholder="জনপ্রিয় ও ট্রেন্ডিং পণ্যের কালেকশন"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl dark:text-white"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                {t('সাবটাইটেল (ইংরেজি)', 'Subtitle (English)')}
              </label>
              <input
                type="text"
                value={secSubtitleEn}
                onChange={e => setSecSubtitleEn(e.target.value)}
                placeholder="Popular & trending collection"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                {t('সেকশন ধরন (Section Type)', 'Section Type')}
              </label>
              <select
                value={secType}
                onChange={e => setSecType(e.target.value as any)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl dark:text-white font-semibold"
              >
                <option value="category_products">{t('নির্দিষ্ট ক্যাটাগরির পণ্য', 'Category Products')}</option>
                <option value="just_for_you">{t('আপনার জন্য (Just For You)', 'Just For You')}</option>
                <option value="top_selling">{t('সর্বোচ্চ বিক্রিত (Top Selling)', 'Top Selling')}</option>
                <option value="new_arrivals">{t('নতুন কালেকশন (New Arrivals)', 'New Arrivals')}</option>
                <option value="custom">{t('কাস্টম সেকশন', 'Custom Collection')}</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                {t('ক্যাটাগরি নির্বাচন করুন', 'Assign Category')}
              </label>
              <select
                value={secCategory}
                onChange={e => setSecCategory(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl dark:text-white"
              >
                <option value="">{t('-- কোনোটিই নয় --', '-- None --')}</option>
                {assignUniqueListKeys(categories, 'sec-cat', c => [c.id, c.slug]).map(({ item: cat, key }) => (
                  <option key={key} value={cat.id}>
                    {cat.name[lang]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                {t('কলাম সংখ্যা', 'Grid Columns')}
              </label>
              <select
                value={secColumns}
                onChange={e => setSecColumns(Number(e.target.value) as GridColumns)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl dark:text-white font-mono font-bold"
              >
                <option value={5}>5</option>
                <option value={6}>6</option>
                <option value={7}>7</option>
                <option value={8}>8</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                {t('সর্বোচ্চ পণ্য', 'Max Items')}
              </label>
              <input
                type="number"
                min={2}
                max={40}
                value={secLimit}
                onChange={e => setSecLimit(Number(e.target.value))}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl font-mono font-bold dark:text-white"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                {t('ভিউ মোড', 'Display Mode')}
              </label>
              <select
                value={secDisplayMode}
                onChange={e => setSecDisplayMode(e.target.value as DisplayMode)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl dark:text-white"
              >
                <option value="grid">{t('গ্রিড (Grid)', 'Grid')}</option>
                <option value="list">{t('লিস্ট (List)', 'List')}</option>
              </select>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
            <label className="flex items-center gap-2 font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={secShowSubtitle}
                onChange={e => setSecShowSubtitle(e.target.checked)}
                className="accent-emerald-600 w-4 h-4"
              />
              <span>{t('সেকশন সাবটাইটেল দেখান (Show Subtitle)', 'Show Section Subtitle')}</span>
            </label>

            <label className="flex items-center gap-2 font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={secShowProducts}
                onChange={e => setSecShowProducts(e.target.checked)}
                className="accent-emerald-600 w-4 h-4"
              />
              <span>{t('হোমপেজে ক্যাটাগরির পণ্যসমূহ দেখান (Show Category Products)', 'Display Category Products on Homepage')}</span>
            </label>

            <label className="flex items-center gap-2 font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={secShowViewAll}
                onChange={e => setSecShowViewAll(e.target.checked)}
                className="accent-emerald-600 w-4 h-4"
              />
              <span>{t('"সবগুলো দেখুন" বাটন দেখান', 'Show "View All" Button')}</span>
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl font-bold cursor-pointer"
            >
              {t('বাতিল', 'Cancel')}
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{editingSection ? t('আপডেট করুন', 'Update Section') : t('সেকশন তৈরি করুন', 'Create Section')}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface AdminDistrictModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (e: React.FormEvent) => Promise<void>;
  editingDistrict: DeliveryDistrict | null;
  dNameBn: string;
  setDNameBn: (v: string) => void;
  dNameEn: string;
  setDNameEn: (v: string) => void;
  dCharge: string;
  setDCharge: (v: string) => void;
  dIsActive: boolean;
  setDIsActive: (v: boolean) => void;
  t: (bn: string, en: string) => string;
}

export const AdminDistrictModal: React.FC<AdminDistrictModalProps> = ({
  isOpen,
  onClose,
  onSave,
  editingDistrict,
  dNameBn,
  setDNameBn,
  dNameEn,
  setDNameEn,
  dCharge,
  setDCharge,
  dIsActive,
  setDIsActive,
  t,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800 mb-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <MapPin className="w-4 h-4 text-emerald-600" />
            <span>
              {editingDistrict
                ? t('ডেলিভারি জেলা সম্পাদনা করুন', 'Edit Delivery District')
                : t('নতুন ডেলিভারি জেলা যোগ করুন', 'Add Delivery District')}
            </span>
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('বন্ধ করুন', 'Close')}
            className="text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={onSave} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              {t('জেলার নাম (বাংলা)', 'District Name (Bengali)')} *
            </label>
            <input
              type="text"
              required
              value={dNameBn}
              onChange={e => setDNameBn(e.target.value)}
              placeholder="কুমিল্লা"
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl dark:text-white"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              {t('জেলার নাম (ইংরেজি)', 'District Name (English)')} *
            </label>
            <input
              type="text"
              required
              value={dNameEn}
              onChange={e => setDNameEn(e.target.value)}
              placeholder="Cumilla"
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl dark:text-white"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              {t('ডেলিভারি চার্জ (৳)', 'Delivery Charge (BDT)')} *
            </label>
            <input
              type="number"
              min={0}
              required
              value={dCharge}
              onChange={e => setDCharge(e.target.value)}
              placeholder="120"
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl font-mono font-bold dark:text-white"
            />
          </div>

          <label className="inline-flex items-center gap-2 font-bold cursor-pointer">
            <input
              type="checkbox"
              checked={dIsActive}
              onChange={e => setDIsActive(e.target.checked)}
              className="accent-emerald-600 w-4 h-4"
            />
            <span>{t('চেকআউটে জেলাটি সক্রিয় রাখুন', 'Show in Checkout District Selector')}</span>
          </label>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl font-bold cursor-pointer"
            >
              {t('বাতিল', 'Cancel')}
            </button>
            <button
              type="submit"
              data-testid="save-district-btn"
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{t('সংরক্ষণ করুন', 'Save District')}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
