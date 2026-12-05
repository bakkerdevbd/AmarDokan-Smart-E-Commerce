import React, { useState } from 'react';
import { useStore } from '../context/StoreContext';
import {
  Package,
  Clock,
  CheckCircle,
  Truck,
  ArrowLeft,
  Printer,
  Search,
  UserCheck,
  LogIn,
  Shield,
  ExternalLink
} from 'lucide-react';

import { filterOrdersForUser, handleProductImageError, resolveVariantGroupLabel, translateOrderStatus, translateVariantValue } from '../utils/localization';
import { buildCourierTrackingUrl } from '../utils/courier';

export const OrdersTrackingView: React.FC = () => {
  const {
    orders,
    sessionOrderNumbers,
    setCurrentView,
    setViewingInvoiceOrder,
    user,
    setIsAuthModalOpen,
    setAuthModalMode,
    t,
    lang
  } = useStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [adminViewScope, setAdminViewScope] = useState<'my' | 'all'>('all');

  // Filter orders according to logged in user, guest session, or search query
  const displayedOrders = filterOrdersForUser({
    orders,
    user,
    searchQuery,
    adminViewScope,
    sessionOrderNumbers,
  });

  return (
    <div className="py-6 max-w-4xl mx-auto space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <button
          onClick={() => setCurrentView('store')}
          className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer self-start"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t('শপিংয়ে ফিরুন', 'Back to Store')}</span>
        </button>

        <div className="text-left sm:text-right">
          <h1 className="text-xl font-black text-slate-900 dark:text-white">
            {user
              ? t(`${user.displayName}-এর অর্ডারসমূহ`, `Orders of ${user.displayName}`)
              : t('আপনার অর্ডার ও ট্র্যাকিং', 'My Orders & Tracking')}
          </h1>
          <p className="text-xs text-slate-500">
            {user
              ? t(`লগইনকৃত অ্যাকাউন্ট: ${user.email}`, `Signed in as: ${user.email}`)
              : t('আপনার মোবাইল নম্বর বা অর্ডার নম্বর দিয়ে সার্চ করুন', 'Search by order number or customer phone')}
          </p>
        </div>
      </div>

      {/* Guest Login Suggestion Banner if not signed in */}
      {!user && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-slate-800 dark:to-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold shrink-0">
              <LogIn className="w-5 h-5" />
            </div>
            <div>
              <strong className="text-xs font-bold text-slate-900 dark:text-white block">
                {t('অ্যাকাউন্টে সাইন ইন করুন', 'Sign In to View All Your Past Orders')}
              </strong>
              <span className="text-[11px] text-slate-600 dark:text-slate-300">
                {t('আপনার সকল অর্ডার স্বয়ংক্রিয়ভাবে দেখতে এবং ট্র্যাক করতে লগইন করুন।', 'Easily access receipts, live shipping status and invoice downloads.')}
              </span>
            </div>
          </div>
          <button
            onClick={() => {
              setAuthModalMode('login');
              setIsAuthModalOpen(true);
            }}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer shadow-sm shrink-0 flex items-center gap-1.5"
          >
            <span>{t('লগইন / সাইন আপ', 'Sign In Now')}</span>
          </button>
        </div>
      )}

      {/* Search & Scope Filters */}
      <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-xs">
        <div className="relative w-full sm:w-80 flex items-center">
          <Search className="w-4 h-4 absolute left-3 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder={t('অর্ডার নং বা ফোন নম্বর দিয়ে খুঁজুন...', 'Search by Order # or Phone...')}
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-emerald-500 focus:outline-none dark:text-white"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 text-xs text-slate-400 hover:text-slate-600 dark:hover:text-white"
            >
              ✕
            </button>
          )}
        </div>

        {/* Admin toggle for all vs my orders */}
        {user?.role === 'admin' && (
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl text-xs font-bold">
            <button
              onClick={() => setAdminViewScope('all')}
              className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                adminViewScope === 'all'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {t('সকল স্টোর অর্ডার', 'All Store Orders')} ({orders.length})
            </button>
            <button
              onClick={() => setAdminViewScope('my')}
              className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                adminViewScope === 'my'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {t('আমার নিজস্ব অর্ডার', 'My Orders')}
            </button>
          </div>
        )}
      </div>

      {/* Orders List */}
      {displayedOrders.length === 0 ? (
        <div className="py-16 text-center rounded-2xl border border-dashed border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 space-y-3">
          <Package className="w-12 h-12 text-slate-400 mx-auto" />
          <h3 className="text-base font-bold text-slate-800 dark:text-white">
            {t('কোনো অর্ডার খুঁজে পাওয়া যায়নি', 'No Orders Found')}
          </h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            {user
              ? t('আপনার অ্যাকাউন্টে এখনো কোনো অর্ডার পাওয়া যায়নি। পছন্দের পণ্য নির্বাচন করে অর্ডার সম্পন্ন করুন।', 'No order records associated with your account yet.')
              : t('অনুগ্রহ করে সঠিক অর্ডার নম্বর বা কাস্টমার ফোন নম্বর দিয়ে সার্চ করুন।', 'Please search using the order number or phone number provided during checkout.')}
          </p>
          <button
            onClick={() => setCurrentView('store')}
            className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold cursor-pointer shadow-md shadow-emerald-600/20"
          >
            {t('পণ্য দেখুন ও শপিং শুরু করুন', 'Browse Store & Shop')}
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {displayedOrders.map(ord => (
            <div
              key={ord.id}
              className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4 shadow-sm"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <span className="font-mono font-bold text-sm text-slate-900 dark:text-white">
                    #{ord.orderNumber}
                  </span>
                  <span className="text-xs text-slate-400 ml-3">
                    {new Date(ord.createdAt).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-US', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 capitalize">
                    {translateOrderStatus(ord.orderStatus, lang)}
                  </span>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 uppercase">
                    {ord.paymentMethod} ({ord.paymentStatus === 'paid' ? t('পরিশোধিত', 'Paid') : t('বাকি / ক্যাশ', 'Pending')})
                  </span>
                </div>
              </div>

              {/* Items */}
              <div className="space-y-2">
                {ord.items.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between text-xs py-1.5 border-b border-slate-50 dark:border-slate-800/60 last:border-b-0">
                    <div className="flex items-center gap-2.5">
                      <img
                        src={item.product.image}
                        alt={item.product.name[lang]}
                        onError={handleProductImageError}
                        className="w-10 h-10 rounded-lg object-cover border border-slate-200 dark:border-slate-700"
                      />
                      <div>
                        <p className="font-semibold text-slate-800 dark:text-slate-200">{item.product.name[lang]}</p>
                        <div className="flex flex-wrap items-center gap-1.5 mt-0.5 text-slate-500 text-[11px]">
                          <span>{item.quantity} × ৳{(item.unitPrice || item.product.price).toLocaleString()}</span>
                          {item.selectedColor && (
                            <span className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 rounded text-slate-700 dark:text-slate-300 font-medium">
                              {resolveVariantGroupLabel(item.product.option1Label, 'কালার', 'Color', lang)}: {translateVariantValue(item.selectedColor, lang, 'color')}
                            </span>
                          )}
                          {item.selectedSize && (
                            <span className="px-1.5 py-0.5 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-bold rounded">
                              {resolveVariantGroupLabel(item.product.option2Label, 'সাইজ', 'Size', lang)}: {translateVariantValue(item.selectedSize, lang, 'size')}
                            </span>
                          )}
                        </div>
                        {item.customization && (item.customization.mainImage || (item.customization.extraImages?.length ?? 0) > 0 || item.customization.noteText) && (
                          <div className="mt-1.5 p-2 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-800/50 space-y-1">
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
                                <span className="font-semibold">{t('নোট:', 'Note:')}</span> {item.customization.noteText}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                    <span className="font-bold tabular-nums text-slate-900 dark:text-white">
                      ৳{((item.unitPrice || item.product.price) * item.quantity).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>

              {/* Courier Tracking Banner (if booked) */}
              {ord.courierTrackingCode && (
                <div className="p-3 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/70 dark:border-indigo-800/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <Truck className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                    <span className="font-bold text-slate-900 dark:text-white">
                      {ord.courierName || ord.courierCode || t('কুরিয়ার', 'Courier')}:
                    </span>
                    <span className="font-mono font-bold text-indigo-700 dark:text-indigo-300">
                      {ord.courierTrackingCode}
                    </span>
                    {ord.courierStatus && (
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                        {ord.courierStatus}
                      </span>
                    )}
                  </div>
                  {(() => {
                    const trackUrl = buildCourierTrackingUrl(ord.courierCode, ord.courierTrackingCode);
                    if (!trackUrl) return null;
                    return (
                      <a
                        href={trackUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-700 dark:text-indigo-300 hover:underline self-start sm:self-auto"
                      >
                        <span>{t('পার্সেল ট্র্যাক করুন', 'Track Parcel')}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    );
                  })()}
                </div>
              )}

              {/* Status Timeline & Invoice Print Action */}
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 text-slate-500">
                  <Truck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="line-clamp-1">{ord.shippingAddress} ({ord.customerPhone})</span>
                </div>

                <div className="flex items-center gap-3 shrink-0 self-end sm:self-auto">
                  <button
                    onClick={() => setViewingInvoiceOrder(ord)}
                    className="px-3.5 py-1.5 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>{t('ইনভয়েস প্রিন্ট', 'Print Invoice')}</span>
                  </button>
                  <div className="text-sm font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
                    ৳{ord.total.toLocaleString()}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
