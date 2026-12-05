import React, { useEffect, useMemo, useState } from 'react';
import { Check, Copy, ExternalLink, MapPin, Phone, User, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { CartBundleSelection, CartItemCustomization, Product } from '../types/ecommerce';
import {
  buildDirectWhatsappOrderUrl,
  DirectWhatsappCustomerInfo,
  resolveInitialWhatsappCustomerInfo,
} from '../utils/whatsappOrder';
import { formatDistrictOptionValue } from '../utils/inventory';
import { handleProductImageError, translateVariantValue } from '../utils/localization';

const GUEST_WA_STORAGE_KEY = 'amardokan_wa_customer_info';

interface DirectWhatsappOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: Product;
  quantity: number;
  unitPrice: number;
  selectedColor?: string;
  selectedSize?: string;
  bundleSelections?: CartBundleSelection[];
  customization?: CartItemCustomization;
}

export const WhatsappBrandIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
    className={className}
  >
    <path d="M20.52 3.48A11.82 11.82 0 0 0 12.06 0C5.5 0 .16 5.33.16 11.9c0 2.1.55 4.14 1.59 5.95L0 24l6.33-1.66a11.86 11.86 0 0 0 5.73 1.46h.01c6.56 0 11.9-5.34 11.9-11.9 0-3.18-1.24-6.17-3.45-8.42ZM12.07 21.8h-.01a9.87 9.87 0 0 1-5.04-1.38l-.36-.21-3.76.99 1-3.66-.24-.38a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.89 9.91-9.89 2.64 0 5.13 1.03 7 2.9a9.82 9.82 0 0 1 2.9 7c0 5.46-4.44 9.89-9.89 9.89Zm5.43-7.41c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.22 3.08.15.2 2.1 3.21 5.09 4.5.71.31 1.27.49 1.7.63.71.23 1.36.2 1.88.12.57-.09 1.76-.72 2.01-1.42.25-.7.25-1.3.17-1.42-.07-.12-.27-.2-.57-.35Z" />
  </svg>
);

function readSavedGuestInfo(): DirectWhatsappCustomerInfo | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(GUEST_WA_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      return {
        name: typeof parsed.name === 'string' ? parsed.name : '',
        phone: typeof parsed.phone === 'string' ? parsed.phone : '',
        address: typeof parsed.address === 'string' ? parsed.address : '',
        district: typeof parsed.district === 'string' ? parsed.district : '',
      };
    }
  } catch {
    // ignore storage read error
  }
  return null;
}

function saveGuestInfo(info: DirectWhatsappCustomerInfo) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(GUEST_WA_STORAGE_KEY, JSON.stringify(info));
  } catch {
    // ignore storage write error
  }
}

export const DirectWhatsappOrderModal: React.FC<DirectWhatsappOrderModalProps> = ({
  isOpen,
  onClose,
  product,
  quantity,
  unitPrice,
  selectedColor,
  selectedSize,
  bundleSelections,
  customization,
}) => {
  const { user, deliveryDistricts, storeSettings, lang, t } = useStore();

  const activeDistricts = useMemo(
    () => deliveryDistricts.filter(d => d.isActive).sort((a, b) => a.position - b.position),
    [deliveryDistricts]
  );

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerDistrict, setCustomerDistrict] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [copiedNotice, setCopiedNotice] = useState(false);

  // Sync initial customer profile or saved guest details when modal opens
  useEffect(() => {
    if (!isOpen) return;
    const saved = readSavedGuestInfo();
    const resolved = resolveInitialWhatsappCustomerInfo(user, saved);
    setCustomerName(resolved.name || '');
    setCustomerPhone(resolved.phone || '');
    setCustomerAddress(resolved.address || '');
    const defaultDistrict =
      resolved.district ||
      (activeDistricts.length > 0 ? formatDistrictOptionValue(activeDistricts[0]) : '');
    setCustomerDistrict(defaultDistrict);
    setCopiedNotice(false);
  }, [isOpen, user, activeDistricts]);

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const productUrl = useMemo(() => {
    if (typeof window === 'undefined') return '';
    return `${window.location.origin}/#store`;
  }, []);

  const waPayload = useMemo(
    () =>
      buildDirectWhatsappOrderUrl({
        product,
        quantity,
        unitPrice,
        lang,
        storeSettings,
        selectedColor,
        selectedSize,
        bundleSelections,
        customization,
        customer: {
          name: customerName,
          phone: customerPhone,
          address: customerAddress,
          district: customerDistrict,
        },
        productUrl,
      }),
    [
      product,
      quantity,
      unitPrice,
      lang,
      storeSettings,
      selectedColor,
      selectedSize,
      bundleSelections,
      customization,
      customerName,
      customerPhone,
      customerAddress,
      customerDistrict,
      productUrl,
    ]
  );

  if (!isOpen) return null;

  const persistCurrentInfo = () => {
    saveGuestInfo({
      name: customerName.trim(),
      phone: customerPhone.trim(),
      address: customerAddress.trim(),
      district: customerDistrict.trim(),
    });
  };

  const handleCopyMessage = async () => {
    persistCurrentInfo();
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(waPayload.message);
        setCopiedNotice(true);
        setTimeout(() => setCopiedNotice(false), 2500);
      }
    } catch {
      // Clipboard fallback ignored silently
    }
  };

  const totalEstimate = unitPrice * Math.max(1, quantity);

  return (
    <div
      data-testid="whatsapp-order-modal"
      role="dialog"
      aria-modal="true"
      aria-label={t('হোয়াটসঅ্যাপে সরাসরি অর্ডার', 'Direct WhatsApp Order')}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
    >
      <div
        onClick={e => e.stopPropagation()}
        className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden my-auto"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#25D366]/15 text-[#15803D] dark:text-[#4ADE80] flex items-center justify-center shrink-0">
              <WhatsappBrandIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white truncate">
                {t('হোয়াটসঅ্যাপে সরাসরি অর্ডার করুন', 'Direct WhatsApp Order')}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {t(
                  'আপনার তথ্য পূরণ করুন — নিচের মেসেজটি অটোমেটিক তৈরি হয়ে হোয়াটসঅ্যাপে চলে যাবে।',
                  'Confirm your info below — your order message is pre-filled and ready to send.'
                )}
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="close-whatsapp-order-modal"
            onClick={onClose}
            aria-label={t('বন্ধ করুন', 'Close')}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-5 max-h-[75vh] overflow-y-auto">
          {/* Selected Product Summary Strip */}
          <div className="flex items-center gap-3.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/70">
            <img
              src={product.image}
              alt={product.name[lang]}
              referrerPolicy="no-referrer"
              onError={handleProductImageError}
              className="w-14 h-14 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
            />
            <div className="min-w-0 flex-1 space-y-0.5">
              <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                {product.name[lang]}
              </p>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                <span className="font-mono">{product.sku}</span>
                {selectedColor && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{translateVariantValue(selectedColor, lang)}</span>
                  </>
                )}
                {selectedSize && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{translateVariantValue(selectedSize, lang)}</span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {t(`পরিমাণ: ${quantity}`, `Qty: ${quantity}`)}
                </span>
              </div>
            </div>
            <div className="text-right shrink-0">
              <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                {t('সম্ভাব্য মোট', 'Est. Total')}
              </span>
              <span className="text-sm sm:text-base font-black text-emerald-700 dark:text-emerald-400 tabular-nums">
                ৳{totalEstimate.toLocaleString()}
              </span>
            </div>
          </div>

          {/* Customer Info Quick Inputs */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">
                {t('আপনার ডেলিভারি তথ্য (মেসেজে যুক্ত হবে)', 'Your Delivery Details (Pre-filled in message)')}
              </h4>
              {user && (
                <span className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">
                  {t('প্রোফাইল থেকে অটো-ফিলড', 'Auto-filled from account')}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-slate-600 dark:text-slate-300 font-semibold mb-1">
                  {t('আপনার নাম', 'Your Name')}
                </label>
                <div className="relative">
                  <User className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    data-testid="wa-customer-name"
                    value={customerName}
                    onChange={e => setCustomerName(e.target.value)}
                    onBlur={persistCurrentInfo}
                    placeholder={t('আপনার পুরো নাম লিখুন', 'Enter your full name')}
                    className="w-full pl-8 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-300 font-semibold mb-1">
                  {t('মোবাইল নম্বর', 'Phone Number')}
                </label>
                <div className="relative">
                  <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    data-testid="wa-customer-phone"
                    value={customerPhone}
                    onChange={e => setCustomerPhone(e.target.value)}
                    onBlur={persistCurrentInfo}
                    placeholder="017XXXXXXXX"
                    className="w-full pl-8 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-mono focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-300 font-semibold mb-1">
                  {t('জেলা', 'District')}
                </label>
                <select
                  data-testid="wa-customer-district"
                  value={customerDistrict}
                  onChange={e => setCustomerDistrict(e.target.value)}
                  onBlur={persistCurrentInfo}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                >
                  <option value="">{t('জেলা নির্বাচন করুন', 'Select district')}</option>
                  {activeDistricts.map(d => {
                    const optVal = formatDistrictOptionValue(d);
                    return (
                      <option key={d.id} value={optVal}>
                        {lang === 'bn' ? d.nameBn : d.nameEn} (৳{d.deliveryCharge})
                      </option>
                    );
                  })}
                </select>
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-300 font-semibold mb-1">
                  {t('সম্পূর্ণ ঠিকানা', 'Delivery Address')}
                </label>
                <div className="relative">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    data-testid="wa-customer-address"
                    value={customerAddress}
                    onChange={e => setCustomerAddress(e.target.value)}
                    onBlur={persistCurrentInfo}
                    placeholder={t('বাড়ি নং, রোড, এলাকা...', 'House, Road, Area...')}
                    className="w-full pl-8 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Pre-Filled Message Preview */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
              <span className="font-bold text-slate-700 dark:text-slate-300">
                {t('প্রি-ফিল্ড হোয়াটসঅ্যাপ মেসেজ প্রিভিউ', 'Pre-Filled WhatsApp Message Preview')}
              </span>
              <span className="font-mono">+{waPayload.phone}</span>
            </div>
            <pre
              data-testid="whatsapp-order-message-preview"
              className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-200 whitespace-pre-wrap break-words font-sans leading-relaxed max-h-52 overflow-y-auto"
            >
              {waPayload.message}
            </pre>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-4 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
          <button
            type="button"
            data-testid="whatsapp-order-copy-btn"
            onClick={handleCopyMessage}
            className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            {copiedNotice ? (
              <>
                <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>{t('মেসেজ কপি হয়েছে!', 'Message Copied!')}</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                <span>{t('মেসেজ কপি করুন', 'Copy Message')}</span>
              </>
            )}
          </button>

          <a
            href={waPayload.url}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="whatsapp-order-send-link"
            onClick={persistCurrentInfo}
            className="px-5 py-2.5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors shadow-sm whitespace-nowrap"
          >
            <WhatsappBrandIcon className="w-4 h-4 shrink-0" />
            <span>{t('হোয়াটসঅ্যাপে অর্ডার পাঠান', 'Send Order on WhatsApp')}</span>
            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
          </a>
        </div>
      </div>
    </div>
  );
};
