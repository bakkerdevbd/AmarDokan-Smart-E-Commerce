import React, { useState, useEffect } from 'react';
import { useStore } from '../context/StoreContext';
import {
  CreditCard,
  ShieldCheck,
  Truck,
  CheckCircle2,
  ArrowLeft,
  Banknote,
  Lock,
  Tag,
  X,
  Check,
  Layers,
  Sparkles
} from 'lucide-react';
import { PaymentMethod } from '../types/ecommerce';
import { GatewayLogo } from './PaymentLogos';
import { TrustCheckoutBadge } from './TrustCheckoutBadge';
import { handleProductImageError, resolveVariantGroupLabel, translateVariantValue } from '../utils/localization';
import { formatDistrictOptionValue, resolveDistrictShippingFee } from '../utils/inventory';

export const CheckoutView: React.FC = () => {
  const {
    cart,
    cartTotal,
    t,
    lang,
    createOrder,
    setCurrentView,
    activeGateways,
    activeDistricts,
    user,
    activePublicCoupons,
    appliedCoupon,
    applyCouponCode,
    removeCoupon,
    storeSettings,
  } = useStore();

  const defaultDistrictVal = activeDistricts[0]
    ? formatDistrictOptionValue(activeDistricts[0])
    : 'ঢাকা সিটি (Dhaka City)';

  const [formData, setFormData] = useState({
    name: user?.displayName || 'তানভীর আহমেদ',
    phone: user?.phone || '01712345678',
    email: user?.email || 'tanvir.ahmed@example.com',
    address: user?.address || 'বাড়ি ১২, রোড ৭, ধানমন্ডি',
    district: user?.district || defaultDistrictVal,
    notes: '',
  });

  useEffect(() => {
    if (user) {
      setFormData(prev => ({
        ...prev,
        name: user.displayName || prev.name,
        phone: user.phone || prev.phone,
        email: user.email || prev.email,
        address: user.address || prev.address,
        district: user.district || prev.district,
      }));
    }
  }, [user]);

  useEffect(() => {
    if (activeDistricts.length > 0) {
      const options = activeDistricts.map(d => formatDistrictOptionValue(d));
      if (!options.includes(formData.district)) {
        setFormData(prev => ({ ...prev, district: options[0] }));
      }
    }
  }, [activeDistricts]);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(() => {
    return activeGateways[0]?.code || 'bkash';
  });
  const [transactionId, setTransactionId] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [couponInput, setCouponInput] = useState(appliedCoupon?.code || '');
  const [couponError, setCouponError] = useState<string | null>(null);
  const [isApplyingCoupon, setIsApplyingCoupon] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const isCouponEnabled = storeSettings?.isCouponEnabled !== false;

  useEffect(() => {
    if (appliedCoupon?.code) {
      setCouponInput(appliedCoupon.code);
    }
  }, [appliedCoupon?.code]);

  // Sync default paymentMethod if activeGateways loads or is reordered
  useEffect(() => {
    if (activeGateways.length > 0 && !activeGateways.some(gw => gw.code === paymentMethod)) {
      setPaymentMethod(activeGateways[0].code);
    }
  }, [activeGateways]);

  // Re-evaluate coupon when district, paymentMethod, or newly synced coupon changes
  useEffect(() => {
    if (!appliedCoupon?.code || !isCouponEnabled) return;
    applyCouponCode(appliedCoupon.code, {
      district: formData.district,
      paymentMethod,
      customerPhone: formData.phone,
      customerEmail: formData.email,
    }).then(res => {
      if (res && !res.valid) {
        setCouponError(
          lang === 'bn'
            ? (res.messageBn || 'কুপন কোডটি প্রয়োগ করা যায়নি।')
            : (res.messageEn || 'Coupon could not be applied.')
        );
      } else if (res?.valid) {
        setCouponError(null);
      }
    }).catch(() => {});
  }, [formData.district, paymentMethod, appliedCoupon?.code]);

  const handleApplyCoupon = async (codeOverride?: string) => {
    const code = (codeOverride ?? couponInput).trim();
    if (!code) return;
    setCouponError(null);
    setIsApplyingCoupon(true);
    try {
      const res = await applyCouponCode(code, {
        district: formData.district,
        paymentMethod,
        customerPhone: formData.phone,
        customerEmail: formData.email,
      });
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

  const shippingFee = resolveDistrictShippingFee(formData.district, activeDistricts);
  const discount = isCouponEnabled && appliedCoupon ? Number(appliedCoupon.discountAmount || 0) : 0;
  const grandTotal = Math.max(0, cartTotal + shippingFee - discount);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setIsSubmitting(true);

    try {
      await createOrder({
        customerName: formData.name,
        customerPhone: formData.phone,
        customerEmail: formData.email,
        shippingAddress: `${formData.address}, ${formData.district}`,
        district: formData.district,
        paymentMethod,
        transactionId: transactionId || undefined,
        couponCode: isCouponEnabled && appliedCoupon ? appliedCoupon.code : undefined,
      });
    } catch (err: any) {
      console.error('Order creation error:', err);
      setSubmitError(
        err?.message ||
          t('অর্ডার সম্পন্ন করা যায়নি। অনুগ্রহ করে তথ্য যাচাই করে আবার চেষ্টা করুন।', 'Could not place order. Please review your details and try again.')
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (cart.length === 0) {
    return (
      <div className="py-16 text-center">
        <h2 className="text-xl font-bold text-slate-800 dark:text-white mb-2">
          {t('আপনার কার্ট খালি', 'Your Cart is Empty')}
        </h2>
        <button
          onClick={() => setCurrentView('store')}
          className="mt-4 px-6 py-2.5 bg-emerald-600 text-white rounded-lg text-xs font-semibold cursor-pointer"
        >
          {t('শপিং চালিয়ে যান', 'Continue Shopping')}
        </button>
      </div>
    );
  }

  // Selected gateway info
  const selectedGw = activeGateways.find(g => g.code === paymentMethod);
  const selectedGwName = lang === 'bn' 
    ? (selectedGw?.nameBn || selectedGw?.nameEn || paymentMethod) 
    : (selectedGw?.nameEn || selectedGw?.nameBn || paymentMethod);

  return (
    <div className="py-6 max-w-4xl mx-auto">
      {/* Back button */}
      <button
        type="button"
        onClick={() => setCurrentView('cart')}
        className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white mb-6 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>{t('কার্টে ফিরে যান', 'Back to Cart')}</span>
      </button>

      <h1 className="text-2xl font-black text-slate-900 dark:text-white mb-6 tracking-tight">
        {t('নিরাপদ চেকআউট ও পেমেন্ট', 'Secure Checkout & Payment')}
      </h1>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-8">
        {/* Customer & Delivery Form (7 Cols) */}
        <div className="md:col-span-7 space-y-6">
          <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Truck className="w-4 h-4 text-emerald-600" />
              <span>{t('১. ডেলিভারি তথ্য', '1. Delivery Details')}</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-slate-600 dark:text-slate-300 font-medium mb-1">
                  {t('পুরো নাম *', 'Full Name *')}
                </label>
                <input
                  required
                  type="text"
                  value={formData.name}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 font-medium"
                />
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-300 font-medium mb-1">
                  {t('মোবাইল নম্বর * (পেমেন্ট ও ওটিপির জন্য)', 'Phone Number * (For Payment & OTP)')}
                </label>
                <input
                  required
                  type="text"
                  value={formData.phone}
                  onChange={e => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 font-mono font-medium"
                />
              </div>
            </div>

            <div className="text-xs">
              <label className="block text-slate-600 dark:text-slate-300 font-medium mb-1">
                {t('ইমেইল অ্যাড্রেস * (ইনভয়েস পাঠানো হবে)', 'Email Address * (Invoice will be sent)')}
              </label>
              <input
                required
                type="email"
                value={formData.email}
                onChange={e => setFormData({ ...formData, email: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 font-medium"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-slate-600 dark:text-slate-300 font-medium mb-1">
                  {t('জেলা নির্বাচন করুন *', 'Select District *')}
                </label>
                <select
                  data-testid="checkout-district-select"
                  value={formData.district}
                  onChange={e => setFormData({ ...formData, district: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 font-medium"
                >
                  {activeDistricts.length > 0 ? (
                    activeDistricts.map(d => {
                      const optValue = formatDistrictOptionValue(d);
                      const label = lang === 'bn' ? d.nameBn : d.nameEn;
                      return (
                        <option key={d.id} value={optValue}>
                          {label} (৳{d.deliveryCharge} {lang === 'bn' ? 'ডেলিভারি' : 'Delivery'})
                        </option>
                      );
                    })
                  ) : (
                    <>
                      <option value="ঢাকা সিটি (Dhaka City)">
                        {lang === 'bn' ? 'ঢাকা সিটি (৳৬০ ডেলিভারি)' : 'Dhaka City (৳60 Delivery)'}
                      </option>
                      <option value="অন্যান্য জেলা (All Other Districts)">
                        {lang === 'bn' ? 'অন্যান্য জেলা (৳১২০ ডেলিভারি)' : 'Other Districts (৳120 Delivery)'}
                      </option>
                    </>
                  )}
                </select>
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-300 font-medium mb-1">
                  {t('সম্পূর্ণ ঠিকানা *', 'Full Street Address *')}
                </label>
                <input
                  required
                  type="text"
                  value={formData.address}
                  onChange={e => setFormData({ ...formData, address: e.target.value })}
                  placeholder={lang === 'bn' ? 'বাড়ি নং, রোড নং, এলাকা...' : 'House no, Road no, Area...'}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 font-medium"
                />
              </div>
            </div>
          </div>

          {/* Payment Method Selector with Crisp Authentic Logos & Full Language Sync */}
          <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-emerald-600" />
                <span>{t('২. পেমেন্ট মেথড নির্বাচন করুন', '2. Select Payment Gateway')}</span>
              </h2>
              <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                <Lock className="w-3.5 h-3.5" />
                <span>SSL Secured</span>
              </span>
            </div>

            {/* Gateways Grid with Authentic Logos */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {activeGateways.map(gw => {
                const isSelected = paymentMethod === gw.code;
                const gwTitle = lang === 'bn' ? (gw.nameBn || gw.nameEn) : (gw.nameEn || gw.nameBn);
                const gwDesc = lang === 'bn' 
                  ? (gw.descriptionBn || gw.descriptionEn || (gw.code === 'cod' ? 'ক্যাশ অন ডেলিভারি' : 'অনলাইন গেটওয়ে'))
                  : (gw.descriptionEn || gw.descriptionBn || (gw.code === 'cod' ? 'Cash on Delivery' : 'Online Gateway'));

                return (
                  <button
                    key={gw.code}
                    type="button"
                    onClick={() => setPaymentMethod(gw.code)}
                    className={`p-3 rounded-xl border text-left flex flex-col justify-between transition-all cursor-pointer relative ${
                      isSelected
                        ? 'border-emerald-600 bg-emerald-50/70 dark:bg-emerald-950/40 ring-2 ring-emerald-600 shadow-md'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-800/40 hover:bg-slate-50 dark:hover:bg-slate-800/80'
                    }`}
                  >
                    {/* Top row with Logo and Selection indicator */}
                    <div className="flex items-center justify-between gap-2 w-full mb-2">
                      <div className="min-h-[30px] flex-1 min-w-0 flex items-center justify-start shrink-0">
                        <GatewayLogo code={gw.code} size="sm" />
                      </div>
                      <div className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 border transition-all ${
                        isSelected 
                          ? 'bg-emerald-600 border-emerald-600 text-white shadow-xs' 
                          : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800'
                      }`}>
                        {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-white" />}
                      </div>
                    </div>

                    {/* Gateway Name & Info in user selected language */}
                    <div className="space-y-0.5">
                      <span className={`text-xs font-bold block leading-tight truncate ${
                        isSelected ? 'text-emerald-700 dark:text-emerald-300' : 'text-slate-900 dark:text-slate-100'
                      }`}>
                        {gwTitle}
                      </span>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 block truncate">
                        {gwDesc}
                      </span>
                    </div>

                    {gw.isSandbox ? (
                      <span className="mt-2 text-[9px] font-mono text-amber-700 dark:text-amber-300 bg-amber-100 dark:bg-amber-900/40 px-1.5 py-0.5 rounded self-start">
                        {lang === 'bn' ? 'টেস্ট মোড' : 'Test Mode'}
                      </span>
                    ) : (
                      <div className="mt-2 h-4" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Dynamic Gateway Flow Explanation Box */}
            {paymentMethod === 'cod' ? (
              <div className="p-3.5 rounded-xl bg-slate-100/70 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-xs space-y-1">
                <div className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-200">
                  <Banknote className="w-4 h-4 text-slate-600 dark:text-slate-400" />
                  <span>{t('ক্যাশ অন ডেলিভারি (Cash on Delivery)', 'Cash on Delivery (COD)')}</span>
                </div>
                <p className="text-slate-500 dark:text-slate-400 text-[11px] leading-relaxed">
                  {t(
                    'কোনো অনলাইন পেমেন্ট ছাড়াই সরাসরি অর্ডার কনফার্ম হবে। পণ্য হাতে পেয়ে যাচাই করে মূল্য পরিশোধ করুন।',
                    'Your order will be placed instantly without online prepayment. Inspect your package and pay cash to the courier upon delivery.'
                  )}
                </p>
              </div>
            ) : (
              <div className="p-3.5 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-xs space-y-1.5">
                <div className="flex items-center justify-between font-bold text-emerald-900 dark:text-emerald-200">
                  <span className="flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <span>{t('নিরাপদ অফিসিয়াল গেটওয়ে রিডাইরেকশন', 'Official Secure Gateway Redirect')}</span>
                  </span>
                  <span className="text-[10px] bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 px-2 py-0.5 rounded font-mono font-bold">
                    {paymentMethod.toUpperCase()} SESSION
                  </span>
                </div>
                <p className="text-emerald-800 dark:text-emerald-300 text-[11px] leading-relaxed">
                  {lang === 'bn' ? (
                    <>
                      নিচের বাটনে ক্লিক করলে আপনাকে সরাসরি <strong>{selectedGwName}</strong>-এর অফিসিয়াল পেমেন্ট পোর্টালে নিয়ে যাওয়া হবে। সেখানে পেমেন্ট সফলভাবে সম্পন্ন হওয়ার পরই কেবল আপনার অর্ডারটি কনফার্ম হবে এবং ইনভয়েস তৈরি হবে।
                    </>
                  ) : (
                    <>
                      Clicking proceed will redirect you directly to the official <strong>{selectedGwName}</strong> payment gateway portal. Only after successful payment verification will your order be confirmed and stock reserved.
                    </>
                  )}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Order Summary & Submit (5 Cols) */}
        <div className="md:col-span-5">
          <div className="sticky top-24 p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {t('অর্ডার সামারি', 'Order Summary')} ({cart.length} {t('পণ্য', 'items')})
            </h3>

            {/* Item list snapshot */}
            <div className="max-h-56 overflow-y-auto space-y-2.5 pr-1 divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {cart.map((item, index) => (
                <div key={`${item.product.id}-${index}`} className="pt-2 first:pt-0 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <img
                      src={item.product.image}
                      alt={item.product.name[lang]}
                      onError={handleProductImageError}
                      className="w-10 h-10 rounded object-cover shrink-0"
                    />
                    <div className="truncate">
                      <p className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                        {item.product.name[lang]}
                      </p>
                      {(item.selectedColor || item.selectedSize) && (
                        <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">
                          {[
                            item.selectedColor
                              ? `${resolveVariantGroupLabel(item.product.option1Label, 'কালার', 'Color', lang)}: ${translateVariantValue(item.selectedColor, lang, 'color')}`
                              : null,
                            item.selectedSize
                              ? `${resolveVariantGroupLabel(item.product.option2Label, 'সাইজ', 'Size', lang)}: ${translateVariantValue(item.selectedSize, lang, 'size')}`
                              : null,
                          ].filter(Boolean).join(' · ')}
                        </p>
                      )}
                      {item.appliedBulkTierLabel && (
                        <p className="text-[10px] text-amber-600 dark:text-amber-400 font-bold flex items-center gap-1">
                          <Sparkles className="w-2.5 h-2.5" />
                          <span>{item.appliedBulkTierLabel}</span>
                        </p>
                      )}
                      {item.bundleSelections && item.bundleSelections.length > 0 && (
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 space-y-0.5 mt-0.5">
                          <span className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 font-semibold">
                            <Layers className="w-2.5 h-2.5" />
                            {t('বান্ডেল:', 'Bundle:')}
                          </span>
                          {item.bundleSelections.map(sel => (
                            <div key={sel.productId} className="truncate pl-2">
                              • {sel.qty} × {lang === 'bn' ? (sel.titleBn || sel.nameBn || sel.titleEn || sel.nameEn) : (sel.titleEn || sel.nameEn || sel.titleBn || sel.nameBn)}
                            </div>
                          ))}
                        </div>
                      )}
                      {item.customization && (item.customization.mainImage || (item.customization.extraImages?.length ?? 0) > 0 || item.customization.noteText) && (
                        <div
                          data-testid="checkout-item-customization"
                          className="mt-1 p-1.5 rounded bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/60 dark:border-emerald-800/50 space-y-1"
                        >
                          {(item.customization.mainImage || (item.customization.extraImages?.length ?? 0) > 0) && (
                            <div className="flex flex-wrap items-center gap-1">
                              {item.customization.mainImage && (
                                <img
                                  src={item.customization.mainImage}
                                  alt="Custom Main"
                                  className="w-7 h-7 rounded object-cover border border-emerald-500"
                                />
                              )}
                              {item.customization.extraImages?.map((imgUrl, eIdx) => (
                                <img
                                  key={eIdx}
                                  src={imgUrl}
                                  alt={`Custom Extra ${eIdx + 1}`}
                                  className="w-7 h-7 rounded object-cover border border-slate-200 dark:border-slate-700"
                                />
                              ))}
                            </div>
                          )}
                          {item.customization.noteText && (
                            <p className="text-[10px] text-slate-700 dark:text-slate-300 truncate">
                              {t('নোট:', 'Note:')} {item.customization.noteText}
                            </p>
                          )}
                        </div>
                      )}
                      <p className="text-[11px] text-slate-400">
                        {item.quantity} × ৳{item.unitPrice.toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <span className="font-bold text-slate-900 dark:text-white tabular-nums shrink-0">
                    ৳{(item.unitPrice * item.quantity).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>

            {/* Promo / Coupon Input */}
            {isCouponEnabled && (
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
                <div className="flex items-center justify-between text-[11px] font-bold text-slate-700 dark:text-slate-200">
                  <span className="flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{t('কুপন কোড', 'Coupon Code')}</span>
                  </span>
                  {appliedCoupon && (
                    <button
                      type="button"
                      onClick={() => {
                        removeCoupon();
                        setCouponInput('');
                        setCouponError(null);
                      }}
                      className="text-rose-600 hover:underline flex items-center gap-0.5 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                      <span>{t('সরান', 'Remove')}</span>
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    data-testid="checkout-coupon-input"
                    value={couponInput}
                    onChange={e => setCouponInput(e.target.value.toUpperCase())}
                    placeholder={t('কুপন কোড', 'Promo code')}
                    className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono font-bold uppercase text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    type="button"
                    data-testid="checkout-apply-coupon-btn"
                    disabled={isApplyingCoupon || !couponInput.trim()}
                    onClick={() => handleApplyCoupon()}
                    className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-emerald-600 dark:bg-emerald-600 dark:hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
                  >
                    {isApplyingCoupon ? '...' : t('প্রয়োগ', 'Apply')}
                  </button>
                </div>
                {appliedCoupon && (
                  <p data-testid="checkout-coupon-applied" className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                    <Check className="w-3 h-3" />
                    <span>{appliedCoupon.code}</span>
                  </p>
                )}
                {couponError && (
                  <p className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">{couponError}</p>
                )}
                {activePublicCoupons.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {activePublicCoupons.slice(0, 3).map(cp => (
                      <button
                        key={cp.id}
                        type="button"
                        onClick={() => {
                          setCouponInput(cp.code);
                          handleApplyCoupon(cp.code);
                        }}
                        className="px-1.5 py-0.5 rounded border border-dashed border-emerald-400 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 text-[10px] font-mono font-bold hover:bg-emerald-100 cursor-pointer"
                      >
                        {cp.code}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Calculations */}
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
              <div className="flex justify-between">
                <span>{t('সাবটোটাল', 'Subtotal')}</span>
                <span className="font-semibold text-slate-900 dark:text-white tabular-nums">৳{cartTotal.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span>{t('ডেলিভারি চার্জ', 'Delivery Charge')}</span>
                <span className="font-semibold text-slate-900 dark:text-white tabular-nums">৳{shippingFee}</span>
              </div>
              <div className="flex justify-between text-emerald-600 font-medium">
                <span>
                  {t('ডিসকাউন্ট', 'Discount')}
                  {appliedCoupon?.code ? ` (${appliedCoupon.code})` : ''}
                </span>
                <span data-testid="checkout-discount-value" className="tabular-nums">-৳{discount.toLocaleString()}</span>
              </div>
              <div className="pt-2 border-t border-slate-200 dark:border-slate-700 flex justify-between text-base font-extrabold text-slate-900 dark:text-white">
                <span>{t('সর্বমোট পরিশোধযোগ্য', 'Grand Total')}</span>
                <span data-testid="checkout-grand-total" className="text-emerald-600 dark:text-emerald-400 tabular-nums">৳{grandTotal.toLocaleString()}</span>
              </div>
            </div>

            {submitError && (
              <div
                data-testid="checkout-submit-error"
                className="p-3 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-xs font-semibold text-rose-700 dark:text-rose-300"
              >
                {submitError}
              </div>
            )}

            {/* Place Order CTA */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="storefront-btn-primary w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl text-sm font-bold shadow-md shadow-emerald-600/20 transition-all cursor-pointer flex items-center justify-center gap-2"
            >
              {isSubmitting ? (
                <span>{t('টোকেন তৈরি ও গেটওয়ে কানেক্ট হচ্ছে...', 'Connecting to Gateway...')}</span>
              ) : paymentMethod === 'cod' ? (
                <>
                  <Banknote className="w-4 h-4" />
                  <span>{t('ক্যাশ অন ডেলিভারিতে অর্ডার নিশ্চিত করুন', 'Confirm COD Order')}</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  <span>
                    {lang === 'bn' 
                      ? `${selectedGwName}-এ পেমেন্ট করতে এগিয়ে যান`
                      : `Proceed to Pay with ${selectedGwName}`
                    }
                  </span>
                </>
              )}
            </button>

            <TrustCheckoutBadge className="mt-2" />

            <p className="text-[11px] text-center text-slate-400">
              {t('অর্ডার প্লেস করার পর আপনি একটি ট্র্যাকিং নম্বর ও ইনভয়েস পাবেন।', 'You will receive an order confirmation code and printable invoice.')}
            </p>
          </div>
        </div>
      </form>
    </div>
  );
};
