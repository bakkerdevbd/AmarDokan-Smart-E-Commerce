import React, { useEffect, useState } from 'react';
import { useStore } from '../context/StoreContext';
import {
  Printer,
  Download,
  X,
  CheckCircle2,
  Clock,
  ShieldCheck,
  QrCode,
  Phone,
  Mail,
  MapPin,
  MessageSquare
} from 'lucide-react';
import { Order } from '../types/ecommerce';
import { cleanupInvoicePrint, downloadInvoiceFile, prepareInvoicePrintSheet, printInvoiceDocument } from '../utils/invoicePrint';
import { handleProductImageError, resolveVariantGroupLabel, translateOrderStatus, translateVariantValue } from '../utils/localization';

interface InvoiceModalProps {
  order?: Order | null;
  onClose?: () => void;
}

export const InvoiceModal: React.FC<InvoiceModalProps> = ({ order: propOrder, onClose }) => {
  const {
    viewingInvoiceOrder,
    setViewingInvoiceOrder,
    getWhatsAppInvoiceLinks,
    storeSettings,
    t,
    lang
  } = useStore();

  const ord = propOrder || viewingInvoiceOrder;
  const [waLink, setWaLink] = useState<string | null>(null);
  const [printFeedback, setPrintFeedback] = useState<string | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);

  useEffect(() => {
    if (!ord) return;
    prepareInvoicePrintSheet(ord, storeSettings, lang);
    const onBeforePrint = () => document.body.classList.add('printing-invoice');
    const onAfterPrint = () => document.body.classList.remove('printing-invoice');
    window.addEventListener('beforeprint', onBeforePrint);
    window.addEventListener('afterprint', onAfterPrint);
    return () => {
      window.removeEventListener('beforeprint', onBeforePrint);
      window.removeEventListener('afterprint', onAfterPrint);
      cleanupInvoicePrint();
    };
  }, [ord, storeSettings, lang]);

  useEffect(() => {
    let active = true;
    if (ord) {
      getWhatsAppInvoiceLinks(ord)
        .then(links => {
          if (active) {
            setWaLink(links.customerLink || links.adminLinks?.[0]?.url || null);
          }
        })
        .catch(() => {
          if (active) setWaLink(null);
        });
    }
    return () => {
      active = false;
    };
  }, [ord, lang]);

  if (!ord) return null;

  const isBn = lang === 'bn';
  const storeName = isBn
    ? (storeSettings?.storeNameBn || storeSettings?.senderName || 'আমারদোকান (AmarDokan)')
    : (storeSettings?.storeNameEn || storeSettings?.senderName || 'AmarDokan Online Store');
  const storeSlogan = isBn
    ? (storeSettings?.storeSloganBn || 'বাংলাদেশের বিশ্বস্ত প্রিমিয়াম অনলাইন শপ')
    : (storeSettings?.storeSloganEn || 'Trusted Premium Online Store in Bangladesh');
  const supportPhone = storeSettings?.supportPhone || '09612-000000';

  const handleClose = () => {
    cleanupInvoicePrint();
    if (onClose) onClose();
    setViewingInvoiceOrder(null);
    setPrintFeedback(null);
  };

  const handlePrint = () => {
    const ok = printInvoiceDocument(ord, storeSettings, lang);
    setPrintFeedback(
      ok
        ? t('প্রিন্ট ডায়ালগ খোলা হয়েছে।', 'Print dialog opened.')
        : t('প্রিন্ট ডায়ালগ চালু করা যায়নি।', 'Could not open print dialog.')
    );
    setTimeout(() => setPrintFeedback(null), 4000);
  };

  const handleDownload = async () => {
    if (isDownloading) return;
    setIsDownloading(true);
    setPrintFeedback(t('ইনভয়েস PDF তৈরি হচ্ছে...', 'Generating Invoice PDF...'));
    try {
      const ok = await downloadInvoiceFile(ord, storeSettings, lang);
      setPrintFeedback(
        ok
          ? t('ইনভয়েস PDF সফলভাবে ডাউনলোড হয়েছে!', 'Invoice PDF downloaded successfully!')
          : t('PDF ডাউনলোড ব্যর্থ হয়েছে। আবার চেষ্টা করুন।', 'PDF download failed. Please try again.')
      );
    } finally {
      setIsDownloading(false);
      setTimeout(() => setPrintFeedback(null), 5000);
    }
  };

  const isPaid = ord.paymentStatus === 'paid' || ord.paymentStatus === 'verified';

  const orderDate = new Date(ord.createdAt || Date.now()).toLocaleDateString(isBn ? 'bn-BD' : 'en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const orderTime = new Date(ord.createdAt || Date.now()).toLocaleTimeString(isBn ? 'bn-BD' : 'en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6">
      {/* Main Invoice Card */}
      <div className="relative w-full max-w-4xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden my-auto">
        {/* Top Control Bar */}
        <div className="p-4 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-2 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Printer className="w-5 h-5 text-emerald-400" />
            <span className="font-bold text-sm">
              {t('অফিশিয়াল বিক্রয় ইনভয়েস ও রসিদ', 'Official Customer Sales Invoice')}
            </span>
            <span className="text-xs bg-slate-800 text-slate-300 px-2.5 py-0.5 rounded-full font-mono">
              #{ord.orderNumber}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              data-testid="invoice-print-btn"
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-sm"
            >
              <Printer className="w-4 h-4" />
              <span>{t('প্রিন্ট', 'Print')}</span>
            </button>

            <button
              type="button"
              onClick={handleDownload}
              disabled={isDownloading}
              data-testid="invoice-download-btn"
              className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-60 text-slate-100 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer border border-slate-700"
            >
              <Download className="w-4 h-4" />
              <span>{isDownloading ? t('ডাউনলোড হচ্ছে...', 'Downloading...') : t('ডাউনলোড PDF', 'Download PDF')}</span>
            </button>

            {waLink && (
              <a
                href={waLink}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 bg-[#25D366] hover:bg-[#1EBE5D] text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-sm"
              >
                <MessageSquare className="w-4 h-4" />
                <span>{t('হোয়াটসঅ্যাপে পাঠান', 'Send via WhatsApp')}</span>
              </a>
            )}

            <button
              type="button"
              onClick={handleClose}
              aria-label={t('বন্ধ করুন', 'Close')}
              className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {printFeedback && (
          <div className="px-6 py-2 bg-emerald-50 dark:bg-emerald-950/60 border-b border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-bold">
            {printFeedback}
          </div>
        )}

        {/* Invoice Preview Sheet */}
        <div id="printable-invoice" className="p-4 sm:p-10 text-slate-900 dark:text-white space-y-5 sm:space-y-6 bg-white dark:bg-slate-900">
          {/* Header: Brand & Meta */}
          <div className="flex flex-col sm:flex-row justify-between items-start gap-4 sm:gap-6 pb-5 sm:pb-6 border-b border-slate-200 dark:border-slate-800">
            <div>
              <div className="flex items-center gap-3">
                {storeSettings?.logoUrl ? (
                  <img
                    src={storeSettings.logoUrl}
                    alt={storeName}
                    onError={handleProductImageError}
                    className="w-11 h-11 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shadow-sm shrink-0"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center text-white font-black text-xl shadow-md">
                    {isBn ? 'আ' : 'A'}
                  </div>
                )}
                <div>
                  <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                    {storeName}
                  </h1>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {storeSlogan}
                  </p>
                </div>
              </div>

              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-3 space-y-0.5">
                <p className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>{t('বাড়ি ১২, রোড ৭, ধানমন্ডি, ঢাকা - ১২০৫, বাংলাদেশ', 'House 12, Road 7, Dhanmondi, Dhaka - 1205, Bangladesh')}</span>
                </p>
                <p className="flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>{t(`হেল্পলাইন ও সাপোর্ট: ${supportPhone}`, `Helpline & Support: ${supportPhone}`)}</span>
                </p>
                <p className="flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>{t('ইমেইল: billing@amardokan.com | ট্রেড লাইসেন্স নং: TRAD/DNCC/019283', 'Email: billing@amardokan.com | Trade License: TRAD/DNCC/019283')}</span>
                </p>
              </div>
            </div>

            <div className="text-left sm:text-right space-y-1">
              <div className="inline-block px-3 py-1 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 font-mono text-sm font-black rounded-lg uppercase tracking-wider">
                {t('ইনভয়েস', 'INVOICE')} #{ord.orderNumber}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {t('তারিখ:', 'Date:')} <strong>{orderDate}</strong> | {t('সময়:', 'Time:')} {orderTime}
              </p>

              {/* Payment Status Stamp */}
              <div className="pt-2">
                {isPaid ? (
                  <span className="inline-flex items-center gap-1 px-3 py-1 bg-emerald-100 text-emerald-800 border-2 border-emerald-600 rounded font-black text-xs uppercase tracking-widest">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{t('পরিশোধিত (PAID)', 'PAID')}</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-3 py-1 bg-amber-100 text-amber-900 border-2 border-amber-600 rounded font-black text-xs uppercase tracking-widest">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{t('ক্যাশ অন ডেলিভারি (বাকি)', 'CASH ON DELIVERY')}</span>
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Customer & Shipping Information */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 text-xs">
            <div>
              <span className="font-bold text-slate-400 uppercase tracking-wider text-[10px] block mb-1">
                {t('বিলিং ও গ্রাহক তথ্য:', 'Bill To (Customer Info):')}
              </span>
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                {ord.customerName}
              </p>
              <p className="text-slate-600 dark:text-slate-300 font-mono mt-0.5">{ord.customerPhone}</p>
              <p className="text-slate-500 dark:text-slate-400">{ord.customerEmail}</p>
            </div>

            <div className="sm:text-right">
              <span className="font-bold text-slate-400 uppercase tracking-wider text-[10px] block mb-1">
                {t('ডেলিভারি ঠিকানা ও মেথড:', 'Ship To & Payment Method:')}
              </span>
              <p className="font-semibold text-slate-800 dark:text-slate-200">
                {ord.shippingAddress}
              </p>
              <p className="text-slate-500 mt-0.5">{t('জেলা:', 'District:')} {ord.district}</p>
              <p className="text-slate-500 font-mono text-[11px] mt-1">
                {t('পেমেন্ট মেথড:', 'Payment Method:')} <strong className="uppercase text-emerald-600">{ord.paymentMethod}</strong>
                {ord.transactionId && <span> | TrxID: {ord.transactionId}</span>}
              </p>
            </div>
          </div>

          {/* Ordered Items Table */}
          <div className="overflow-x-auto -mx-1 px-1">
            <table className="w-full min-w-[520px] text-left text-xs border border-slate-200 dark:border-slate-800">
              <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 uppercase tracking-wider text-[10px] font-bold">
                <tr>
                  <th className="p-3 w-12 text-center border-b border-slate-200 dark:border-slate-700">#</th>
                  <th className="p-3 border-b border-slate-200 dark:border-slate-700">{t('পণ্যের বিবরণ', 'Item Description')}</th>
                  <th className="p-3 text-right border-b border-slate-200 dark:border-slate-700">{t('একক মূল্য', 'Unit Price')}</th>
                  <th className="p-3 text-center border-b border-slate-200 dark:border-slate-700">{t('পরিমাণ', 'Qty')}</th>
                  <th className="p-3 text-right border-b border-slate-200 dark:border-slate-700">{t('মোট টাকা', 'Total')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {ord.items.map((item, idx) => {
                  const effectivePrice = item.unitPrice || item.product.price;
                  const lineTotal = effectivePrice * item.quantity;
                  return (
                    <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                      <td className="p-3 text-center font-mono text-slate-400">{idx + 1}</td>
                      <td className="p-3">
                        <div className="flex items-center gap-2.5">
                          <img
                            src={item.product.image}
                            alt=""
                            onError={handleProductImageError}
                            className="w-8 h-8 rounded object-cover border border-slate-200 dark:border-slate-700"
                          />
                          <div>
                            <span className="font-bold text-slate-900 dark:text-white block">
                              {item.product.name[lang] || item.product.name.en}
                            </span>
                            <div className="flex flex-wrap items-center gap-1.5 mt-0.5 text-[10px] text-slate-500">
                              <span className="font-mono">SKU: {item.selectedVariant?.sku || item.product.sku}</span>
                              {item.selectedColor && (
                                <span className="font-semibold text-slate-700 dark:text-slate-300">
                                  • {resolveVariantGroupLabel(item.product.option1Label, 'কালার', 'Color', lang)}: {translateVariantValue(item.selectedColor, lang, 'color')}
                                </span>
                              )}
                              {item.selectedSize && (
                                <span className="font-bold text-emerald-700 dark:text-emerald-400">
                                  • {resolveVariantGroupLabel(item.product.option2Label, 'সাইজ', 'Size', lang)}: {translateVariantValue(item.selectedSize, lang, 'size')}
                                </span>
                              )}
                            </div>
                            {item.bundleSelections && item.bundleSelections.length > 0 && (
                              <div className="mt-1 text-[10px] text-slate-500 space-y-0.5">
                                {item.bundleSelections.map(sel => (
                                  <div key={sel.productId}>
                                    • {sel.qty} × {lang === 'bn' ? (sel.titleBn || sel.nameBn || sel.titleEn || sel.nameEn) : (sel.titleEn || sel.nameEn || sel.titleBn || sel.nameBn)}
                                  </div>
                                ))}
                              </div>
                            )}
                            {item.customization && (item.customization.mainImage || (item.customization.extraImages?.length ?? 0) > 0 || item.customization.noteText) && (
                              <div
                                data-testid="invoice-item-customization"
                                className="mt-1.5 p-2 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200/70 dark:border-emerald-800/50 space-y-1"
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
                                  <p className="text-[10px] text-slate-700 dark:text-slate-300">
                                    <span className="font-semibold">{t('কাস্টম নোট:', 'Custom Note:')}</span> {item.customization.noteText}
                                  </p>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="p-3 text-right font-mono tabular-nums">৳{effectivePrice.toLocaleString()}</td>
                      <td className="p-3 text-center font-mono font-bold">{item.quantity}</td>
                      <td className="p-3 text-right font-mono font-bold tabular-nums">৳{lineTotal.toLocaleString()}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Totals & Financial Breakdown */}
          <div className="flex flex-col sm:flex-row justify-between items-start gap-6 pt-2">
            {/* Payment Verification Info & QR */}
            <div className="w-full sm:w-1/2 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/20 text-xs space-y-2">
              <div className="flex items-center gap-2 font-bold text-slate-800 dark:text-slate-200">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>{t('পেমেন্ট সিকিউরিটি ও ভেরিফিকেশন তথ্য:', 'Payment Security & Verification:')}</span>
              </div>
              <div className="font-mono text-[11px] text-slate-500 space-y-1">
                <p>
                  {t('পেমেন্ট চ্যানেল:', 'Payment Channel:')}{' '}
                  <strong className="text-slate-700 dark:text-slate-300 uppercase">{ord.paymentMethod}</strong>
                </p>
                {ord.transactionId && (
                  <p>
                    {t('ট্রানজেকশন আইডি:', 'Transaction ID:')}{' '}
                    <strong className="text-emerald-700 dark:text-emerald-400">{ord.transactionId}</strong>
                  </p>
                )}
                <p>
                  {t('অর্ডার স্ট্যাটাস:', 'Order Status:')}{' '}
                  <strong className="text-slate-800 dark:text-slate-200">{translateOrderStatus(ord.orderStatus, lang)}</strong>
                </p>
              </div>
              <div className="pt-2 flex items-center gap-3">
                <div className="w-14 h-14 bg-white p-1 rounded border border-slate-300 flex items-center justify-center shrink-0">
                  <QrCode className="w-12 h-12 text-slate-800" />
                </div>
                <div className="text-[10px] text-slate-400">
                  <p>{t('এই কিউআর স্ক্যান করে যেকোনো সময় আপনার অর্ডারের লাইভ ডেলিভারি ট্র্যাকিং দেখুন।', 'Scan this QR to verify invoice authenticity and track live delivery status.')}</p>
                </div>
              </div>
            </div>

            {/* Calculations Box */}
            <div className="w-full sm:w-80 space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500">{t('সাবটোটাল:', 'Subtotal:')}</span>
                <span className="font-mono tabular-nums font-semibold">৳{ord.subtotal.toLocaleString()}</span>
              </div>

              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500">{t('ডেলিভারি চার্জ:', 'Shipping Fee:')}</span>
                <span className="font-mono tabular-nums font-semibold">৳{ord.shippingFee.toLocaleString()}</span>
              </div>

              {ord.discount > 0 && (
                <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800 text-emerald-600">
                  <span>
                    {t('ডিসকাউন্ট:', 'Discount:')}
                    {ord.couponCode ? ` (${ord.couponCode})` : ''}
                  </span>
                  <span className="font-mono tabular-nums font-semibold">-৳{ord.discount.toLocaleString()}</span>
                </div>
              )}

              <div className="flex justify-between py-2.5 text-base font-black text-slate-900 dark:text-white border-t-2 border-slate-900 dark:border-white">
                <span>{t('সর্বমোট:', 'Grand Total:')}</span>
                <span className="text-emerald-600 dark:text-emerald-400 font-mono">
                  ৳{ord.total.toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          {/* Terms & Return Policy */}
          <div className="text-[11px] text-slate-500 dark:text-slate-400 pt-4 border-t border-slate-200 dark:border-slate-800 leading-relaxed">
            <p className="font-bold text-slate-700 dark:text-slate-300 mb-1">
              {t('শর্তাবলী ও রিটার্ন পলিসি:', 'Terms & Return Policy:')}
            </p>
            <p>
              {t(
                '১. ডেলিভারি ম্যানের উপস্থিতিতে পণ্য যাচাই করে রিসিভ করুন। ২. কোনো ত্রুটি থাকলে রিসিভের ৭ দিনের মধ্যে অরিজিনাল ইনভয়েস সহ যোগাযোগ করলে সম্পূর্ণ বিনামূল্যে পরিবর্তন সুবিধা পাবেন। ৩. এটি একটি কম্পিউটার জেনারেটেড অফিশিয়াল ইনভয়েস।',
                '1. Please verify your parcel in the presence of the delivery agent. 2. Defective items qualify for free replacement within 7 days with the original invoice. 3. This is a computer-generated official invoice.'
              )}
            </p>
          </div>

          {/* Signature Lines */}
          <div className="grid grid-cols-2 pt-12 text-center text-xs text-slate-500">
            <div>
              <div className="w-40 border-t border-slate-400 mx-auto mb-1"></div>
              <span>{t('গ্রাহকের স্বাক্ষর', 'Customer Signature')}</span>
            </div>
            <div>
              <div className="w-40 border-t border-slate-400 mx-auto mb-1"></div>
              <span className="font-bold text-emerald-700 dark:text-emerald-400">
                {t('কর্তৃপক্ষের স্বাক্ষর ও সিল', 'Authorized Signature & Seal')}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
