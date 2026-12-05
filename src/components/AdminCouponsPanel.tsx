import React, { useState } from 'react';
import {
  Tag,
  Plus,
  Edit,
  Trash2,
  Copy,
  Check,
  Sparkles,
  X,
  Save,
  Calendar,
  AlertCircle,
  Power,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { CouponConfig, CouponDiscountType } from '../types/ecommerce';
import { generateRandomCouponCode, normalizeCouponCode } from '../utils/promotions';

interface AdminCouponsPanelProps {
  showFeedback: (text: string, type?: 'success' | 'error' | 'info') => void;
}

const toLocalDateTimeInput = (iso?: string | null): string => {
  if (!iso) return '';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(dt.getHours())}:${pad(dt.getMinutes())}`;
};

export const AdminCouponsPanel: React.FC<AdminCouponsPanelProps> = ({ showFeedback }) => {
  const {
    coupons,
    addCoupon,
    updateCoupon,
    deleteCoupon,
    categories,
    activeProducts,
    paymentGateways,
    storeSettings,
    updateStoreSettings,
    lang,
    t,
  } = useStore();

  const isSystemEnabled = storeSettings?.isCouponEnabled !== false;
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<CouponConfig | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Form states
  const [code, setCode] = useState('');
  const [titleBn, setTitleBn] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [descriptionBn, setDescriptionBn] = useState('');
  const [descriptionEn, setDescriptionEn] = useState('');
  const [discountType, setDiscountType] = useState<CouponDiscountType>('percentage');
  const [discountValue, setDiscountValue] = useState<number>(10);
  const [maxDiscountAmount, setMaxDiscountAmount] = useState<string>('');
  const [minOrderAmount, setMinOrderAmount] = useState<number>(0);
  const [usageLimit, setUsageLimit] = useState<string>('');
  const [perUserLimit, setPerUserLimit] = useState<string>('');
  const [firstOrderOnly, setFirstOrderOnly] = useState(false);
  const [applicableCategories, setApplicableCategories] = useState<string[]>([]);
  const [applicableProductIds, setApplicableProductIds] = useState<string[]>([]);
  const [allowedPaymentMethods, setAllowedPaymentMethods] = useState<string[]>([]);
  const [startsAt, setStartsAt] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [isActive, setIsActive] = useState(true);

  const openAddModal = () => {
    setEditingCoupon(null);
    setFormError(null);
    setCode(generateRandomCouponCode('SAVE'));
    setTitleBn('বিশেষ ডিসকাউন্ট কুপন');
    setTitleEn('Special Discount Coupon');
    setDescriptionBn('সর্বোচ্চ সাশ্রয়ের জন্য চেকআউটে কোডটি ব্যবহার করুন।');
    setDescriptionEn('Apply this code at checkout for instant savings.');
    setDiscountType('percentage');
    setDiscountValue(15);
    setMaxDiscountAmount('500');
    setMinOrderAmount(500);
    setUsageLimit('100');
    setPerUserLimit('2');
    setFirstOrderOnly(false);
    setApplicableCategories([]);
    setApplicableProductIds([]);
    setAllowedPaymentMethods([]);
    setStartsAt('');
    setExpiresAt('');
    setIsPublic(true);
    setIsActive(true);
    setIsModalOpen(true);
  };

  const openEditModal = (c: CouponConfig) => {
    setEditingCoupon(c);
    setFormError(null);
    setCode(c.code);
    setTitleBn(c.titleBn || '');
    setTitleEn(c.titleEn || '');
    setDescriptionBn(c.descriptionBn || '');
    setDescriptionEn(c.descriptionEn || '');
    setDiscountType(c.discountType || 'percentage');
    setDiscountValue(Number(c.discountValue || 0));
    setMaxDiscountAmount(c.maxDiscountAmount ? String(c.maxDiscountAmount) : '');
    setMinOrderAmount(Number(c.minOrderAmount || 0));
    setUsageLimit(c.usageLimit ? String(c.usageLimit) : '');
    setPerUserLimit(c.perUserLimit ? String(c.perUserLimit) : '');
    setFirstOrderOnly(Boolean(c.firstOrderOnly));
    setApplicableCategories(Array.isArray(c.applicableCategories) ? c.applicableCategories : []);
    setApplicableProductIds(Array.isArray(c.applicableProductIds) ? c.applicableProductIds : []);
    setAllowedPaymentMethods(Array.isArray(c.allowedPaymentMethods) ? c.allowedPaymentMethods : []);
    setStartsAt(toLocalDateTimeInput(c.startsAt));
    setExpiresAt(toLocalDateTimeInput(c.expiresAt));
    setIsPublic(c.isPublic !== false);
    setIsActive(c.isActive !== false);
    setIsModalOpen(true);
  };

  const toggleMulti = (list: string[], val: string, setter: (v: string[]) => void) => {
    setter(list.includes(val) ? list.filter(x => x !== val) : [...list, val]);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const cleanCode = normalizeCouponCode(code);
    if (cleanCode.length < 2) {
      setFormError(t('কুপন কোড কমপক্ষে ২ অক্ষরের হতে হবে।', 'Coupon code must be at least 2 characters.'));
      return;
    }

    setSaving(true);
    try {
      const payload: Partial<CouponConfig> = {
        code: cleanCode,
        titleBn: titleBn.trim(),
        titleEn: titleEn.trim(),
        descriptionBn: descriptionBn.trim(),
        descriptionEn: descriptionEn.trim(),
        discountType,
        discountValue: discountType === 'free_shipping' ? 0 : Math.max(0, Number(discountValue) || 0),
        maxDiscountAmount: discountType === 'percentage' && maxDiscountAmount ? Number(maxDiscountAmount) : null,
        minOrderAmount: Math.max(0, Number(minOrderAmount) || 0),
        usageLimit: usageLimit ? Number(usageLimit) : null,
        perUserLimit: perUserLimit ? Number(perUserLimit) : null,
        firstOrderOnly,
        applicableCategories,
        applicableProductIds,
        allowedPaymentMethods,
        startsAt: startsAt ? new Date(startsAt).toISOString() : null,
        expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
        isPublic,
        isActive,
      };

      const res = editingCoupon
        ? await updateCoupon(editingCoupon.id, payload)
        : await addCoupon(payload);

      if (!res.success) {
        setFormError(res.error || t('কুপন সংরক্ষণ ব্যর্থ হয়েছে।', 'Failed to save coupon.'));
        return;
      }

      setIsModalOpen(false);
      showFeedback(
        editingCoupon
          ? t('কুপন সফলভাবে আপডেট হয়েছে!', 'Coupon updated successfully!')
          : t('নতুন কুপন তৈরি হয়েছে!', 'Coupon created successfully!'),
        'success'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleCopy = (coupon: CouponConfig) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(coupon.code).catch(() => {});
    }
    setCopiedId(coupon.id);
    window.setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <div className="space-y-6">
      {/* Master Enable / Disable Control Card */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <Tag className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                {t('কুপন ও প্রোমো কোড সিস্টেম', 'Coupon & Promo Code System')}
              </h2>
              <span
                data-testid="coupon-system-status-badge"
                className={`text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                  isSystemEnabled
                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                }`}
              >
                {isSystemEnabled ? t('চালু (ON)', 'ON') : t('বন্ধ (OFF)', 'OFF')}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {t(
                'চালু থাকলে গ্রাহকরা কার্ট এবং চেকআউটে কুপন কোড প্রয়োগ করে ডিসকাউন্ট ও ফ্রি ডেলিভারি সুবিধা পাবেন।',
                'When enabled, shoppers can apply coupon codes in the Cart and Checkout for discounts or free delivery.'
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 self-end sm:self-center shrink-0">
          <button
            type="button"
            role="switch"
            aria-checked={isSystemEnabled}
            data-testid="toggle-coupon-system"
            aria-label={t('কুপন সিস্টেম চালু বা বন্ধ করুন', 'Toggle Coupon System')}
            onClick={async () => {
              const nextVal = !isSystemEnabled;
              await updateStoreSettings({ isCouponEnabled: nextVal });
              showFeedback(
                nextVal
                  ? t('কুপন সিস্টেম চালু করা হয়েছে!', 'Coupon system enabled!')
                  : t('কুপন সিস্টেম বন্ধ করা হয়েছে!', 'Coupon system disabled!'),
                'success'
              );
            }}
            className={`w-12 h-6 rounded-full transition-colors relative cursor-pointer shrink-0 ${
              isSystemEnabled ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
            }`}
          >
            <span
              className={`w-4 h-4 rounded-full bg-white block transition-transform absolute top-1 ${
                isSystemEnabled ? 'left-7' : 'left-1'
              }`}
            />
          </button>

          <button
            type="button"
            data-testid="add-coupon-btn"
            onClick={openAddModal}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t('নতুন কুপন', 'New Coupon')}</span>
          </button>
        </div>
      </div>

      {/* Coupons List */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
            {t('সকল কুপন তালিকা', 'All Promotional Coupons')} ({coupons.length})
          </h3>
          {!isSystemEnabled && (
            <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400">
              {t('সিস্টেম বর্তমানে বন্ধ আছে', 'System currently OFF on storefront')}
            </span>
          )}
        </div>

        {coupons.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500 space-y-2">
            <Tag className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600" />
            <p>{t('কোনো কুপন এখনো তৈরি করা হয়নি।', 'No coupons created yet.')}</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {coupons.map(coupon => {
              const isExpired = coupon.expiresAt && new Date(coupon.expiresAt).getTime() < Date.now();
              const usagePct = coupon.usageLimit
                ? Math.min(100, Math.round(((coupon.usedCount || 0) / coupon.usageLimit) * 100))
                : null;
              const discountSummary =
                coupon.discountType === 'free_shipping'
                  ? t('ফ্রি ডেলিভারি', 'Free Shipping')
                  : coupon.discountType === 'fixed'
                    ? t(`৳${coupon.discountValue} ছাড়`, `৳${coupon.discountValue} Off`)
                    : coupon.maxDiscountAmount
                      ? t(
                          `${coupon.discountValue}% ছাড় (সর্বোচ্চ ৳${coupon.maxDiscountAmount})`,
                          `${coupon.discountValue}% Off (Max ৳${coupon.maxDiscountAmount})`
                        )
                      : t(`${coupon.discountValue}% ছাড়`, `${coupon.discountValue}% Off`);

              return (
                <div
                  key={coupon.id}
                  data-testid={`coupon-row-${coupon.code}`}
                  className="p-4 sm:px-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                >
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-black px-2.5 py-1 rounded-lg bg-slate-900 dark:bg-emerald-950 text-white dark:text-emerald-300 border border-slate-700 dark:border-emerald-700 tracking-wider">
                        {coupon.code}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(coupon)}
                        aria-label={`Copy ${coupon.code}`}
                        className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-emerald-600 cursor-pointer"
                      >
                        {copiedId === coupon.id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                      <span className="text-xs font-extrabold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 rounded-md">
                        {discountSummary}
                      </span>
                      {coupon.isPublic && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300">
                          {t('পাবলিক চিপ', 'Public Chip')}
                        </span>
                      )}
                      {coupon.firstOrderOnly && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300">
                          {t('শুধু প্রথম অর্ডার', 'First Order Only')}
                        </span>
                      )}
                      {isExpired && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-rose-100 text-rose-700">
                          {t('মেয়াদ শেষ', 'Expired')}
                        </span>
                      )}
                    </div>

                    <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                      {lang === 'bn' ? (coupon.titleBn || coupon.titleEn) : (coupon.titleEn || coupon.titleBn)}
                      {coupon.minOrderAmount > 0 && (
                        <span className="text-slate-400 font-normal ml-2">
                          · {t(`সর্বনিম্ন অর্ডার ৳${coupon.minOrderAmount}`, `Min order ৳${coupon.minOrderAmount}`)}
                        </span>
                      )}
                    </p>

                    <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-500">
                      <span className="tabular-nums">
                        {t('ব্যবহৃত:', 'Used:')}{' '}
                        <strong className="text-slate-800 dark:text-slate-200">{coupon.usedCount || 0}</strong>
                        {coupon.usageLimit ? ` / ${coupon.usageLimit}` : ' / ∞'}
                      </span>
                      {usagePct !== null && (
                        <div className="w-24 h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                          <div
                            className="h-full bg-emerald-600 rounded-full"
                            style={{ width: `${usagePct}%` }}
                          />
                        </div>
                      )}
                      {coupon.expiresAt && (
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          <span>{new Date(coupon.expiresAt).toLocaleDateString()}</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Row Actions */}
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      data-testid={`toggle-coupon-active-${coupon.code}`}
                      onClick={async () => {
                        const res = await updateCoupon(coupon.id, { isActive: !coupon.isActive });
                        if (res.success) {
                          showFeedback(
                            !coupon.isActive
                              ? t(`কুপন ${coupon.code} সক্রিয় হয়েছে!`, `Coupon ${coupon.code} activated!`)
                              : t(`কুপন ${coupon.code} নিষ্ক্রিয় করা হয়েছে!`, `Coupon ${coupon.code} paused!`),
                            'info'
                          );
                        }
                      }}
                      className={`px-3 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer border transition-colors ${
                        coupon.isActive
                          ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <Power className="w-3 h-3" />
                      <span>{coupon.isActive ? t('সক্রিয়', 'Active') : t('বন্ধ', 'Paused')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => openEditModal(coupon)}
                      aria-label={`Edit coupon ${coupon.code}`}
                      className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </button>

                    {confirmDeleteId === coupon.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteCoupon(coupon.id);
                            setConfirmDeleteId(null);
                            showFeedback(t('কুপন মুছে ফেলা হয়েছে।', 'Coupon deleted.'), 'info');
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white text-[11px] font-bold cursor-pointer"
                        >
                          {t('নিশ্চিত', 'Delete')}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-700 text-[11px] font-bold cursor-pointer"
                        >
                          {t('বাতিল', 'No')}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(coupon.id)}
                        aria-label={`Delete coupon ${coupon.code}`}
                        className="p-2 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create / Edit Coupon Modal */}
      {isModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={editingCoupon ? t('কুপন সম্পাদনা', 'Edit Coupon') : t('নতুন কুপন তৈরি', 'Create Coupon')}
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-200 dark:border-slate-800 max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-base font-black text-slate-900 dark:text-white">
                {editingCoupon ? t('কুপন সম্পাদনা করুন', 'Edit Coupon') : t('নতুন কুপন যুক্ত করুন', 'Create New Coupon')}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                aria-label={t('বন্ধ করুন', 'Close')}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-4 text-xs">
              {formError && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 flex items-center gap-2 font-semibold">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Code + Generator */}
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {t('কুপন কোড *', 'Coupon Code *')}
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    data-testid="input-coupon-code"
                    value={code}
                    onChange={e => setCode(normalizeCouponCode(e.target.value))}
                    placeholder="EID20"
                    className="flex-1 px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl font-mono font-black uppercase tracking-wider dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() => setCode(generateRandomCouponCode('SAVE'))}
                    className="px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-emerald-600 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{t('অটো কোড', 'Generate')}</span>
                  </button>
                </div>
              </div>

              {/* Titles */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {t('শিরোনাম (বাংলা)', 'Title (Bengali)')}
                  </label>
                  <input
                    type="text"
                    value={titleBn}
                    onChange={e => setTitleBn(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {t('শিরোনাম (ইংরেজি)', 'Title (English)')}
                  </label>
                  <input
                    type="text"
                    value={titleEn}
                    onChange={e => setTitleEn(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl dark:text-white"
                  />
                </div>
              </div>

              {/* Discount Type & Amounts */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {t('ডিসকাউন্ট ধরন', 'Discount Type')}
                  </label>
                  <select
                    data-testid="select-coupon-type"
                    value={discountType}
                    onChange={e => setDiscountType(e.target.value as CouponDiscountType)}
                    className="w-full px-2.5 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl dark:text-white font-semibold"
                  >
                    <option value="percentage">{t('শতাংশ (%)', 'Percentage (%)')}</option>
                    <option value="fixed">{t('নির্দিষ্ট টাকা (৳)', 'Fixed Amount (৳)')}</option>
                    <option value="free_shipping">{t('ফ্রি ডেলিভারি', 'Free Shipping')}</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {discountType === 'percentage' ? t('হার (%)', 'Percent (%)') : t('পরিমাণ (৳)', 'Amount (৳)')}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={discountType === 'percentage' ? 100 : undefined}
                    disabled={discountType === 'free_shipping'}
                    data-testid="input-coupon-value"
                    value={discountType === 'free_shipping' ? 0 : discountValue}
                    onChange={e => setDiscountValue(Number(e.target.value))}
                    className="w-full px-2.5 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl font-mono font-bold dark:text-white disabled:opacity-50"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {t('সর্বোচ্চ ছাড় (৳)', 'Max Cap (৳)')}
                  </label>
                  <input
                    type="number"
                    min={0}
                    disabled={discountType !== 'percentage'}
                    value={discountType === 'percentage' ? maxDiscountAmount : ''}
                    onChange={e => setMaxDiscountAmount(e.target.value)}
                    placeholder="Optional"
                    className="w-full px-2.5 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl font-mono dark:text-white disabled:opacity-50"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {t('সর্বনিম্ন অর্ডার (৳)', 'Min Order (৳)')}
                  </label>
                  <input
                    type="number"
                    min={0}
                    data-testid="input-coupon-min-order"
                    value={minOrderAmount}
                    onChange={e => setMinOrderAmount(Number(e.target.value))}
                    className="w-full px-2.5 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl font-mono dark:text-white"
                  />
                </div>
              </div>

              {/* Limits & Dates */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {t('মোট ব্যবহার সীমা', 'Total Usage Limit')}
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={usageLimit}
                    onChange={e => setUsageLimit(e.target.value)}
                    placeholder="Unlimited"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl font-mono dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {t('প্রতি কাস্টমার সীমা', 'Per Customer Limit')}
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={perUserLimit}
                    onChange={e => setPerUserLimit(e.target.value)}
                    placeholder="Unlimited"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl font-mono dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {t('শুরু তারিখ', 'Starts At')}
                  </label>
                  <input
                    type="datetime-local"
                    value={startsAt}
                    onChange={e => setStartsAt(e.target.value)}
                    className="w-full px-2.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {t('মেয়াদ শেষ', 'Expires At')}
                  </label>
                  <input
                    type="datetime-local"
                    value={expiresAt}
                    onChange={e => setExpiresAt(e.target.value)}
                    className="w-full px-2.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl dark:text-white"
                  />
                </div>
              </div>

              {/* Category & Payment Method Scope */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2">
                  <span className="font-bold text-slate-800 dark:text-slate-200 block">
                    {t('নির্দিষ্ট ক্যাটাগরি (খালি থাকলে সবগুলোতে প্রযোজ্য)', 'Restrict to Categories (empty = all)')}
                  </span>
                  <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                    {categories.map(cat => {
                      const active = applicableCategories.includes(cat.id);
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => toggleMulti(applicableCategories, cat.id, setApplicableCategories)}
                          className={`px-2 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                            active
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          {cat.name[lang]}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2">
                  <span className="font-bold text-slate-800 dark:text-slate-200 block">
                    {t('অনুমোদিত পেমেন্ট মেথড (খালি = সবগুলো)', 'Allowed Payment Methods (empty = all)')}
                  </span>
                  <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                    {paymentGateways.map(gw => {
                      const active = allowedPaymentMethods.includes(gw.code);
                      return (
                        <button
                          key={gw.code}
                          type="button"
                          onClick={() => toggleMulti(allowedPaymentMethods, gw.code, setAllowedPaymentMethods)}
                          className={`px-2 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                            active
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          {lang === 'bn' ? gw.nameBn : gw.nameEn}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Product Scope (optional) */}
              {activeProducts.length > 0 && (
                <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2">
                  <span className="font-bold text-slate-800 dark:text-slate-200 block">
                    {t('নির্দিষ্ট পণ্যসমূহ (ঐচ্ছিক)', 'Restrict to Specific Products (optional)')}
                  </span>
                  <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                    {activeProducts.slice(0, 40).map(prod => {
                      const active = applicableProductIds.includes(prod.id);
                      return (
                        <button
                          key={prod.id}
                          type="button"
                          onClick={() => toggleMulti(applicableProductIds, prod.id, setApplicableProductIds)}
                          className={`px-2 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                            active
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          {prod.name[lang]}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Checkboxes */}
              <div className="flex flex-wrap items-center gap-5 pt-1">
                <label className="inline-flex items-center gap-2 font-bold text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={firstOrderOnly}
                    onChange={e => setFirstOrderOnly(e.target.checked)}
                    className="rounded accent-emerald-600"
                  />
                  <span>{t('শুধুমাত্র প্রথম অর্ডার', 'First order only')}</span>
                </label>
                <label className="inline-flex items-center gap-2 font-bold text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isPublic}
                    onChange={e => setIsPublic(e.target.checked)}
                    className="rounded accent-emerald-600"
                  />
                  <span>{t('কার্ট/চেকআউটে পাবলিক চিপ দেখান', 'Show public quick-apply chip')}</span>
                </label>
                <label className="inline-flex items-center gap-2 font-bold text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={e => setIsActive(e.target.checked)}
                    className="rounded accent-emerald-600"
                  />
                  <span>{t('সক্রিয় (Active)', 'Active')}</span>
                </label>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold cursor-pointer"
                >
                  {t('বাতিল', 'Cancel')}
                </button>
                <button
                  type="submit"
                  data-testid="save-coupon-btn"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>{saving ? t('সংরক্ষণ হচ্ছে...', 'Saving...') : t('সংরক্ষণ করুন', 'Save Coupon')}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
