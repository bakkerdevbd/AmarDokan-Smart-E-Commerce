import React, { useEffect, useState } from 'react';
import { useStore } from '../context/StoreContext';
import {
  CheckCircle2,
  Package,
  Printer,
  MessageSquare,
  Send,
  ExternalLink
} from 'lucide-react';
import { handleProductImageError, resolveVariantGroupLabel, translateVariantValue } from '../utils/localization';

export const OrderSuccessView: React.FC = () => {
  const {
    lastPlacedOrder,
    setCurrentView,
    setViewingInvoiceOrder,
    getWhatsAppInvoiceLinks,
    t,
    lang
  } = useStore();

  const [whatsappData, setWhatsappData] = useState<{
    customerLink: string | null;
    adminLinks: Array<{ phone: string; cleanPhone: string; url: string }>;
    message: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    if (lastPlacedOrder) {
      getWhatsAppInvoiceLinks(lastPlacedOrder).then(res => {
        if (active && res) {
          setWhatsappData(res);
        }
      });
    }
    return () => {
      active = false;
    };
  }, [lastPlacedOrder, lang]);

  if (!lastPlacedOrder) {
    return (
      <div className="py-20 text-center">
        <p className="text-slate-500">{t('কোনো সাম্প্রতিক অর্ডার নেই।', 'No recent order found.')}</p>
        <button
          onClick={() => setCurrentView('store')}
          className="mt-4 px-4 py-2 bg-emerald-600 text-white rounded-lg text-xs cursor-pointer"
        >
          {t('হোমে ফিরে যান', 'Back to Home')}
        </button>
      </div>
    );
  }

  const ord = lastPlacedOrder;

  return (
    <div className="py-8 max-w-2xl mx-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
        {/* Success Icon */}
        <div className="text-center space-y-2">
          <div className="w-16 h-16 bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-3">
            <CheckCircle2 className="w-10 h-10" />
          </div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white">
            {t('আপনার অর্ডার সফলভাবে সম্পন্ন হয়েছে!', 'Order Successfully Placed!')}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t('ধন্যবাদ! আপনার অর্ডারের পূর্ণ বিবরণ নিচে দেওয়া হলো। ইনভয়েসটি হোয়াটসঅ্যাপে সেভ করুন।', 'Thank you! Complete order invoice breakdown is provided below.')}
          </p>
        </div>

        {/* WhatsApp Customer-Only Invoice Dispatch */}
        <div className="p-5 rounded-2xl bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-slate-800 dark:to-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 space-y-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-[#25D366] text-white flex items-center justify-center font-bold shadow-xs">
                <MessageSquare className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                  {t('আপনার হোয়াটসঅ্যাপে ইনভয়েস নিন', 'Receive Invoice on WhatsApp')}
                </h3>
                <span className="text-[10px] text-emerald-700 dark:text-emerald-400">
                  {t('আপনার নম্বরে সম্পূর্ণ ইনভয়েসটি এক ক্লিকে সংরক্ষণ করুন', 'Get your complete itemized receipt saved to your phone')}
                </span>
              </div>
            </div>
          </div>

          <div className="pt-1">
            {whatsappData?.customerLink ? (
              <a
                href={whatsappData.customerLink}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full p-3.5 bg-[#25D366] hover:bg-[#1EBE5D] text-white rounded-xl text-xs font-bold flex items-center justify-between shadow-md shadow-emerald-500/20 transition-transform active:scale-95"
              >
                <div className="flex items-center gap-2.5">
                  <Send className="w-4 h-4" />
                  <div className="text-left">
                    <span className="block text-sm font-extrabold leading-tight">
                      {t('আমার হোয়াটসঅ্যাপে ইনভয়েস পাঠান', 'Send Invoice to My WhatsApp')}
                    </span>
                    <span className="text-[11px] opacity-90 font-mono font-normal">
                      {ord.customerPhone}
                    </span>
                  </div>
                </div>
                <ExternalLink className="w-4 h-4 opacity-90" />
              </a>
            ) : (
              <div className="p-3 bg-slate-100 dark:bg-slate-800 text-slate-500 rounded-xl text-xs">
                {t('কাস্টমার ফোন নম্বর সংযুক্ত নেই', 'Customer phone number not available')}
              </div>
            )}
          </div>
        </div>

        {/* Order Details Card */}
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 space-y-3 text-xs">
          <div className="flex justify-between items-center pb-2.5 border-b border-slate-200 dark:border-slate-700">
            <span className="text-slate-500">{t('অর্ডার নম্বর', 'Order Number')}:</span>
            <span className="font-mono font-bold text-slate-900 dark:text-white text-sm">
              #{ord.orderNumber}
            </span>
          </div>

          <div className="flex justify-between items-center">
            <span className="text-slate-500">{t('গ্রাহকের নাম', 'Customer Name')}:</span>
            <span className="font-semibold text-slate-900 dark:text-white">{ord.customerName}</span>
          </div>

          <div className="flex justify-between items-center">
            <span className="text-slate-500">{t('ফোন নম্বর', 'Phone')}:</span>
            <span className="font-semibold text-slate-900 dark:text-white">{ord.customerPhone}</span>
          </div>

          <div className="flex justify-between items-center">
            <span className="text-slate-500">{t('ডেলিভারি ঠিকানা', 'Address')}:</span>
            <span className="font-semibold text-slate-900 dark:text-white text-right max-w-xs truncate">
              {ord.shippingAddress}
            </span>
          </div>

          <div className="flex justify-between items-center">
            <span className="text-slate-500">{t('পেমেন্ট মেথড', 'Payment Method')}:</span>
            <span className="font-bold text-emerald-600 uppercase">{ord.paymentMethod}</span>
          </div>

          {ord.transactionId && (
            <div className="flex justify-between items-center">
              <span className="text-slate-500">{t('ট্রানজেকশন আইডি', 'Transaction ID')}:</span>
              <span className="font-mono text-slate-700 dark:text-slate-300">{ord.transactionId}</span>
            </div>
          )}

          {ord.couponCode && (
            <div className="flex justify-between items-center">
              <span className="text-slate-500">{t('কুপন কোড', 'Coupon Code')}:</span>
              <span className="px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 font-mono font-bold text-emerald-700 dark:text-emerald-300">
                {ord.couponCode}
              </span>
            </div>
          )}

          {ord.discount > 0 && (
            <div className="flex justify-between items-center text-emerald-600 dark:text-emerald-400 font-semibold">
              <span>{t('ডিসকাউন্ট ছাড়', 'Discount Applied')}:</span>
              <span className="tabular-nums">-৳{ord.discount.toLocaleString()}</span>
            </div>
          )}

          <div className="flex justify-between items-center pt-2.5 border-t border-slate-200 dark:border-slate-700 text-sm font-extrabold text-slate-900 dark:text-white">
            <span>{t('সর্বমোট পরিশোধিত / প্রদেয়', 'Total Amount')}:</span>
            <span className="text-emerald-600 dark:text-emerald-400 tabular-nums">৳{ord.total.toLocaleString()}</span>
          </div>
        </div>

        {/* Items List */}
        <div className="mt-4">
          <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-3">
            {t('অর্ডারকৃত পণ্যসমূহ', 'Ordered Items')}
          </h3>
          <div className="space-y-2">
            {ord.items.map((item, idx) => (
              <div
                key={`${item.product.id}-${idx}`}
                className="flex items-center justify-between p-2.5 rounded-lg border border-slate-100 dark:border-slate-800 text-xs"
              >
                <div className="flex items-center gap-3">
                  <img
                    src={item.product.image}
                    alt={item.product.name[lang]}
                    onError={handleProductImageError}
                    className="w-10 h-10 rounded object-cover"
                  />
                  <div>
                    <p className="font-semibold text-slate-800 dark:text-slate-200">{item.product.name[lang]}</p>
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
                    {item.bundleSelections && item.bundleSelections.length > 0 && (
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 space-y-0.5">
                        {item.bundleSelections.map(sel => (
                          <div key={sel.productId}>
                            • {sel.qty} × {lang === 'bn' ? (sel.titleBn || sel.nameBn || sel.titleEn || sel.nameEn) : (sel.titleEn || sel.nameEn || sel.titleBn || sel.nameBn)}
                          </div>
                        ))}
                      </div>
                    )}
                    {item.customization && (item.customization.mainImage || (item.customization.extraImages?.length ?? 0) > 0 || item.customization.noteText) && (
                      <div
                        data-testid="order-success-customization"
                        className="mt-1.5 p-2 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-800/50 space-y-1"
                      >
                        {(item.customization.mainImage || (item.customization.extraImages?.length ?? 0) > 0) && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            {item.customization.mainImage && (
                              <img
                                src={item.customization.mainImage}
                                alt="Custom Main"
                                className="w-8 h-8 rounded object-cover border border-emerald-500"
                              />
                            )}
                            {item.customization.extraImages?.map((imgUrl, eIdx) => (
                              <img
                                key={eIdx}
                                src={imgUrl}
                                alt={`Custom Extra ${eIdx + 1}`}
                                className="w-8 h-8 rounded object-cover border border-slate-200 dark:border-slate-700"
                              />
                            ))}
                          </div>
                        )}
                        {item.customization.noteText && (
                          <p className="text-[11px] text-slate-700 dark:text-slate-300">
                            <span className="font-semibold">{t('কাস্টম নোট:', 'Custom Note:')}</span> {item.customization.noteText}
                          </p>
                        )}
                      </div>
                    )}
                    <p className="text-slate-400 text-[11px]">{item.quantity} × ৳{(item.unitPrice || item.product.price).toLocaleString()}</p>
                  </div>
                </div>
                <span className="font-bold tabular-nums">৳{((item.unitPrice || item.product.price) * item.quantity).toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>

        {/* CTA Actions */}
        <div className="pt-2 flex flex-col sm:flex-row items-center gap-3">
          <button
            onClick={() => setViewingInvoiceOrder(ord)}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-700 text-xs font-bold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 flex items-center justify-center gap-2 cursor-pointer shadow-xs"
          >
            <Printer className="w-4 h-4 text-emerald-600" />
            <span>{t('অফিশিয়াল ইনভয়েস প্রিন্ট / PDF', 'Official Invoice & Print')}</span>
          </button>

          <button
            onClick={() => setCurrentView('orders')}
            className="w-full sm:flex-1 py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold text-center cursor-pointer shadow-sm flex items-center justify-center gap-1.5"
          >
            <Package className="w-4 h-4" />
            <span>{t('অর্ডারের অবস্থা ট্র্যাক করুন', 'Track Order Status')}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
