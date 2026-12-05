import React from 'react';
import { useStore } from '../context/StoreContext';
import {
  ShieldCheck,
  Truck,
  RotateCcw,
  Headphones,
} from 'lucide-react';
import { GatewayLogo } from './PaymentLogos';
import { resolveStorefrontContainerClass } from '../utils/localization';

export const Footer: React.FC = () => {
  const { lang, t, theme, setCurrentView, activeGateways, storeSettings } = useStore();
  const storeName = lang === 'bn'
    ? (storeSettings?.storeNameBn || 'আমারদোকান')
    : (storeSettings?.storeNameEn || 'AmarDokan');
  const storeSlogan = lang === 'bn'
    ? (storeSettings?.storeSloganBn || 'বাংলাদেশের আধুনিকতম ই-কমার্স ইকোসিস্টেম। দ্রুততম ডেলিভারি ও সুরক্ষিত পেমেন্ট সুবিধা।')
    : (storeSettings?.storeSloganEn || 'Next-generation Bangladeshi e-commerce platform built with high performance and secure payments.');
  const supportPhone = storeSettings?.supportPhone || '09612-000000';

  return (
    <footer className="bg-slate-900 text-slate-400 text-xs border-t border-slate-800 mt-3 sm:mt-4 lg:mt-5 pt-8 sm:pt-10 pb-20 min-[992px]:pb-8">
      <div className={`${resolveStorefrontContainerClass(theme.layoutMode)} mx-auto px-4 sm:px-6 transition-all duration-200`}>
        {/* Value Props Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-5 sm:gap-6 pb-8 sm:pb-10 border-b border-slate-800">
          <div className="flex items-start gap-3">
            <Truck className="w-5 h-5 text-emerald-400 shrink-0" />
            <div>
              <h4 className="text-white font-bold text-sm mb-1">{t('সারা দেশে ডেলিভারি', 'Nationwide Delivery')}</h4>
              <p className="text-slate-400">{t('ঢাকা সিটিতে ২৪ ঘণ্টা এবং বাইরে ৭২ ঘণ্টার মধ্যে ডেলিভারি।', '24h in Dhaka city, 72h nationwide.')}</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
            <div>
              <h4 className="text-white font-bold text-sm mb-1">{t('১০০% খাঁটি পণ্য', 'Authentic Products')}</h4>
              <p className="text-slate-400">{t('সরাসরি অফিসিয়াল ব্র্যান্ড ও উৎপাদনকারী থেকে সংগৃহীত।', 'Direct from verified makers and distributors.')}</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <RotateCcw className="w-5 h-5 text-emerald-400 shrink-0" />
            <div>
              <h4 className="text-white font-bold text-sm mb-1">{t('৭ দিনের রিটার্ন পলিসি', '7-Day Easy Returns')}</h4>
              <p className="text-slate-400">{t('পণ্য পছন্দ না হলে অথবা ত্রুটি থাকলে সহজ রিটার্ন।', 'No questions asked returns on defective items.')}</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Headphones className="w-5 h-5 text-emerald-400 shrink-0" />
            <div>
              <h4 className="text-white font-bold text-sm mb-1">{t('২৪/৭ হেল্পলাইন', '24/7 Support')}</h4>
              <p className="text-slate-400">
                {t(`যে কোনো প্রয়োজনে কল করুন: ${supportPhone}`, `Call our hotline: ${supportPhone}`)}
              </p>
            </div>
          </div>
        </div>

        {/* Links & Supported Gateways Grid (4 Columns: Brand 1/4, Links 1/4, Gateways 1/2 = 50% width!) */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 sm:gap-8 py-7 sm:py-8">
          {/* Column 1: Store Branding & Info (1 col = 25%) */}
          <div className="md:col-span-1">
            <div className="flex items-center gap-2 mb-3">
              {storeSettings?.logoUrl ? (
                <img
                  src={storeSettings.logoUrl}
                  alt={storeName}
                  className="w-7 h-7 rounded object-cover border border-slate-700"
                />
              ) : (
                <div className="w-7 h-7 rounded bg-emerald-600 text-white flex items-center justify-center font-bold text-sm">
                  {lang === 'bn' ? 'আ' : 'A'}
                </div>
              )}
              <span className="storefront-footer-heading text-base font-extrabold text-white tracking-tight">{storeName}</span>
            </div>
            <p className="text-slate-400 leading-relaxed mb-4">
              {storeSlogan}
            </p>
            <span className="text-emerald-400 font-semibold text-[11px] block">
              {t('ঢাকা, বাংলাদেশ', 'Dhaka, Bangladesh')} • {supportPhone}
            </span>
          </div>

          {/* Column 2: Quick Links (1 col = 25%) */}
          <div className="md:col-span-1">
            <h4 className="text-white font-bold mb-3">{t('গুরুত্বপূর্ণ লিংক', 'Quick Links')}</h4>
            <ul className="space-y-2 storefront-footer-text">
              <li>
                <button
                  type="button"
                  onClick={() => setCurrentView('store')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  {t('হোমপেজ / শপ', 'Storefront / Shop')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setCurrentView('orders')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  {t('অর্ডার ট্র্যাকিং ও ইনভয়েস', 'Track Orders & Invoices')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setCurrentView('wishlist')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  {t('পছন্দের তালিকা (Wishlist)', 'My Wishlist')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  data-testid="footer-faq-link"
                  onClick={() => setCurrentView('faq')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  {t('সাধারণ জিজ্ঞাসা (FAQ)', 'FAQ')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  data-testid="footer-terms-link"
                  onClick={() => setCurrentView('terms')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  {t('শর্তাবলী ও নীতিমালা (Terms & Conditions)', 'Terms & Conditions')}
                </button>
              </li>
            </ul>
          </div>

          {/* Column 3 & 4: Active Supported Payment Gateways (Takes 1/2 = 50% of the entire grid width!) */}
          <div className="md:col-span-2 bg-slate-800/40 p-5 rounded-2xl border border-slate-800">
            <div className="flex flex-col min-[992px]:flex-row min-[992px]:items-center min-[992px]:justify-between items-start gap-1.5 min-[992px]:gap-2 mb-2.5">
              <h4 className="text-white font-bold text-sm">
                {t('সুরক্ষিত পেমেন্ট গেটওয়ে সমূহ (Accepted Gateways)', 'Accepted Payment Gateways')}
              </h4>
              <span className="inline-block w-fit text-[10px] text-emerald-400 bg-emerald-950/60 px-2.5 py-0.5 rounded-full font-mono font-bold border border-emerald-800/50">
                100% Encrypted SSL
              </span>
            </div>
            <p className="text-slate-400 mb-4 text-[11px] leading-relaxed">
              {t(
                'আমাদের প্ল্যাটফর্মে সরাসরি মার্চেন্ট ভেরিফায়েড ও লাইসেন্সপ্রাপ্ত সক্রিয় পেমেন্ট পার্টনারসমূহ:',
                'Official merchant verified & licensed payment gateway partners active on our store:'
              )}
            </p>

            {/* Display ONLY gateways where isActive === true with generous 1/2 width space */}
            <div className="flex flex-wrap gap-2.5 items-center">
              {activeGateways.length > 0 ? (
                activeGateways.map(gw => (
                  <div
                    key={gw.code}
                    className="p-1.5 px-2.5 rounded-xl bg-white/95 border border-slate-700/60 hover:border-emerald-400 transition-all flex items-center justify-center shadow-sm"
                    title={lang === 'bn' ? gw.nameBn : gw.nameEn}
                  >
                    <GatewayLogo code={gw.code} size="sm" />
                  </div>
                ))
              ) : (
                <span className="text-slate-500 text-[11px]">
                  {t('বর্তমানে ক্যাশ অন ডেলিভারি চালু আছে', 'Cash on delivery currently active')}
                </span>
              )}
            </div>

            <div className="mt-4 pt-3 border-t border-slate-800 flex items-center gap-2 text-[11px] text-emerald-400">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>{t('বাংলাদেশ ব্যাংক অনুমোদিত গেটওয়ে ও ২৫৬-বিট এনক্রিপ্টেড পেমেন্ট প্রসেসিং', 'Bangladesh Bank certified & 256-bit encrypted checkout')}</span>
            </div>
          </div>

          {/* Newsletter Part - Commented out for future use per user request
          <div>
            <h4 className="text-white font-bold mb-3">{t('নিউজলেটার সাবস্ক্রিপশন', 'Newsletter')}</h4>
            <p className="text-slate-400 mb-3">{t('নতুন অফার ও কালেকশনের আপডেট পেতে ইমেইল লিখুন।', 'Subscribe for latest drops and exclusive discounts.')}</p>
            <div className="flex gap-2">
              <input
                type="email"
                placeholder="your.email@example.com"
                className="w-full px-3 py-2 bg-slate-800 rounded border border-slate-700 text-white placeholder:text-slate-500 focus:outline-none"
              />
              <button className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded font-bold">
                Join
              </button>
            </div>
          </div>
          */}
        </div>

        {/* Bottom copyright */}
        <div className="storefront-footer-text pt-8 border-t border-slate-800 text-center text-slate-500 text-[11px] flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>© 2026 {storeName}. All rights reserved.</span>
          <span>{t('নিরাপদ কেনাকাটা ও দ্রুততম ডেলিভারি সেবা।', 'Secure Shopping & Fast Nationwide Delivery.')}</span>
        </div>
      </div>
    </footer>
  );
};
