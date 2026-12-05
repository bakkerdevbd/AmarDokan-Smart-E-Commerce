import React, { useState, useEffect } from 'react';
import { useStore } from '../context/StoreContext';
import { ASSET_IMAGES } from '../data/mockData';
import { ArrowRight, ShieldCheck, Zap, Sparkles, ChevronLeft, ChevronRight } from 'lucide-react';
import { Banner } from '../types/ecommerce';
import { isImageOnlyBanner, resolveBannerLinkAction } from '../utils/heroBanner';

export const HeroBanner: React.FC = () => {
  const { lang, t, activeBanners, setSelectedCategory } = useStore();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loadedImages, setLoadedImages] = useState<Record<string, boolean>>({});

  // Fallback default banner if no banners in database
  const defaultBanner: Banner = {
    id: 0,
    titleBn: 'সেরা মানের গ্যাজেট ও লাইফস্টাইল সংগ্রহ এক প্ল্যাটফর্মে',
    titleEn: 'Curated Electronics & Handcrafted Apparel For You',
    subtitleBn: 'বিকাশ, নগদ, রকেট, উপায় এবং বাংলা কিউআর পেমেন্টে সাথে সাথে অর্ডার করুন। ঢাকা সিটিতে ২৪ ঘণ্টার মধ্যে হোম ডেলিভারি!',
    subtitleEn: 'Instant checkout via bKash, Nagad, Rocket, Upay, Bangla QR & cards. Guaranteed 24h doorstep delivery across Dhaka.',
    badgeBn: 'প্রিমিয়াম ই-কমার্স এক্সপেরিয়েন্স',
    badgeEn: 'Premium Lifestyle & Gadget Studio',
    imageUrl: ASSET_IMAGES.heroBanner,
    linkUrl: '#store-sections',
    buttonTextBn: 'কালেকশন এক্সপ্লোর করুন',
    buttonTextEn: 'Explore Collections',
    imageOnly: false,
    isActive: true,
    position: 1,
  };

  const bannerList = activeBanners.length > 0 ? activeBanners : [defaultBanner];
  const safeIndex = bannerList.length > 0 ? currentIndex % bannerList.length : 0;
  const activeSlide = bannerList[safeIndex];
  const isActiveImageOnly = isImageOnlyBanner(activeSlide);
  const allImageOnly = bannerList.every(b => isImageOnlyBanner(b));

  // Auto-advance banner every 6 seconds with smooth animated transition
  useEffect(() => {
    if (bannerList.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentIndex(prev => (prev + 1) % bannerList.length);
    }, 6000);
    return () => clearInterval(interval);
  }, [bannerList.length]);

  const handleNext = () => {
    setCurrentIndex(prev => (prev + 1) % bannerList.length);
  };

  const handlePrev = () => {
    setCurrentIndex(prev => (prev - 1 + bannerList.length) % bannerList.length);
  };

  const handleBannerAction = (banner: Banner) => {
    const action = resolveBannerLinkAction(banner.linkUrl);
    if (!action) {
      if (!isImageOnlyBanner(banner)) {
        const el = document.getElementById('store-sections');
        el?.scrollIntoView({ behavior: 'smooth' });
      }
      return;
    }

    if (action.kind === 'hash') {
      const el = document.getElementById(action.hashId);
      el?.scrollIntoView({ behavior: 'smooth' });
    } else if (action.kind === 'category') {
      setSelectedCategory(action.categoryId);
    } else if (action.kind === 'internal') {
      window.location.href = action.path;
    } else if (action.kind === 'external') {
      window.location.assign(action.url);
    }
  };

  const markImageLoaded = (url: string) => {
    setLoadedImages(prev => (prev[url] ? prev : { ...prev, [url]: true }));
  };

  const containerHeightClass = allImageOnly
    ? 'h-[210px] sm:h-[320px] md:h-[380px] lg:h-[430px] xl:h-[450px]'
    : isActiveImageOnly
    ? 'h-[230px] sm:h-[340px] lg:h-[430px] xl:h-[450px]'
    : 'min-h-[450px] sm:min-h-[460px] lg:min-h-[430px] xl:min-h-[450px]';

  return (
    <div
      data-testid="hero-slider"
      data-active-slide={safeIndex}
      data-active-image-only={isActiveImageOnly ? 'true' : 'false'}
      className="relative rounded-2xl sm:rounded-3xl overflow-hidden bg-slate-950 text-white mt-2 mb-0 sm:mt-3 sm:mb-1 shadow-2xl border border-slate-800/80 group"
    >
      <div className={`relative w-full ${containerHeightClass} bg-slate-950 transition-all duration-500`}>
        {bannerList.map((banner, idx) => {
          const isActive = idx === safeIndex;
          const imgUrl = banner.imageUrl || ASSET_IMAGES.heroBanner;
          const isImgReady = Boolean(loadedImages[imgUrl]);
          const imageOnly = isImageOnlyBanner(banner);
          const linkAction = resolveBannerLinkAction(banner.linkUrl);
          const slideAlt =
            (lang === 'bn' ? banner.titleBn : banner.titleEn)?.trim() ||
            banner.titleEn?.trim() ||
            banner.titleBn?.trim() ||
            t('প্রোমোশনাল হিরো ব্যানার', 'Promotional Hero Banner');

          if (imageOnly) {
            const slideHeight = allImageOnly
              ? 'h-[210px] sm:h-[320px] md:h-[380px] lg:h-[430px] xl:h-[450px]'
              : 'h-[230px] sm:h-[340px] lg:h-[430px] xl:h-[450px]';

            const slideImg = (
              <img
                ref={el => {
                  if (el && el.complete && el.naturalWidth > 0 && !loadedImages[imgUrl]) {
                    markImageLoaded(imgUrl);
                  }
                }}
                src={imgUrl}
                alt={slideAlt}
                onLoad={() => markImageLoaded(imgUrl)}
                onError={() => markImageLoaded(imgUrl)}
                className={`w-full h-full object-cover object-center transition-all duration-700 ease-out ${
                  isImgReady ? 'opacity-100' : 'opacity-0'
                } ${isActive ? 'scale-100' : 'scale-105'}`}
              />
            );

            return (
              <div
                key={banner.id ?? idx}
                data-testid="hero-image-only-slide"
                aria-hidden={!isActive}
                className={`bg-slate-950 transition-opacity duration-700 ease-out overflow-hidden ${
                  isActive
                    ? `relative w-full ${slideHeight} opacity-100 z-10 pointer-events-auto`
                    : 'absolute inset-0 opacity-0 z-0 pointer-events-none'
                }`}
              >
                {linkAction ? (
                  <button
                    type="button"
                    tabIndex={isActive ? 0 : -1}
                    aria-label={slideAlt}
                    onClick={() => handleBannerAction(banner)}
                    className="block w-full h-full cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                  >
                    {slideImg}
                  </button>
                ) : (
                  <div className="w-full h-full">{slideImg}</div>
                )}
              </div>
            );
          }

          return (
            <div
              key={banner.id ?? idx}
              data-testid="hero-full-slide"
              aria-hidden={!isActive}
              className={`bg-slate-950 transition-opacity duration-700 ease-out ${
                isActive
                  ? 'relative w-full min-h-[450px] sm:min-h-[460px] lg:min-h-[430px] xl:min-h-[450px] opacity-100 z-10 pointer-events-auto'
                  : 'absolute inset-0 opacity-0 z-0 pointer-events-none'
              }`}
            >
              {/* Unified Full-Bleed Right Image Layer on Solid Dark Slate-950 (Eliminates White Seam/Load Flash) */}
              <div className="relative w-full min-h-[450px] sm:min-h-[460px] lg:min-h-[430px] xl:min-h-[450px] flex flex-col justify-between bg-slate-950">
                <div className="relative h-48 sm:h-60 lg:h-auto lg:absolute lg:inset-y-0 lg:right-0 lg:w-[56%] overflow-hidden bg-slate-950 order-2 lg:order-none">
                  <img
                    ref={el => {
                      if (el && el.complete && el.naturalWidth > 0 && !loadedImages[imgUrl]) {
                        markImageLoaded(imgUrl);
                      }
                    }}
                    src={imgUrl}
                    alt={slideAlt}
                    onLoad={() => markImageLoaded(imgUrl)}
                    onError={() => markImageLoaded(imgUrl)}
                    className={`w-full h-full object-cover object-center transition-all duration-700 ease-out ${
                      isImgReady ? 'opacity-100' : 'opacity-0'
                    } ${isActive ? 'scale-100' : 'scale-105'}`}
                  />
                  {/* Mobile top feather into dark background + Desktop single seamless horizontal dark fade */}
                  <div
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(180deg, #020617 0%, rgba(2,6,23,0.45) 35%, rgba(2,6,23,0.12) 100%)',
                    }}
                  />
                  <div
                    className="pointer-events-none hidden lg:block absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(90deg, #020617 0%, rgba(2,6,23,0.96) 18%, rgba(2,6,23,0.68) 44%, rgba(2,6,23,0.18) 76%, rgba(2,6,23,0.08) 100%)',
                    }}
                  />
                </div>

                {/* Left Content Panel */}
                <div
                  data-testid="hero-content-panel"
                  className="relative z-10 w-full flex-1 lg:w-[62%] lg:max-w-[62%] xl:w-[68%] xl:max-w-[68%] p-5 sm:p-8 lg:pl-14 lg:pr-8 lg:py-10 flex flex-col justify-center items-start text-left gap-5 bg-slate-950 lg:bg-transparent order-1 lg:order-none"
                >
                  <div className="w-full space-y-3 sm:space-y-3.5">
                    {/* Badge */}
                    {(banner.badgeBn || banner.badgeEn) && (
                      <div className="inline-flex items-center gap-2 text-[11px] sm:text-xs font-bold uppercase tracking-wider text-emerald-400 bg-emerald-950/80 border border-emerald-800/60 px-3 py-1 sm:px-3.5 sm:py-1.5 rounded-full">
                        <Sparkles className="w-3.5 h-3.5 shrink-0" />
                        <span>{lang === 'bn' ? banner.badgeBn : banner.badgeEn}</span>
                      </div>
                    )}

                    {/* Headline: width 650px & 42px on >=1200px, width 100% responsive below */}
                    <h1 className="storefront-hero-heading w-full xl:w-[650px] max-w-full text-2xl sm:text-[32px] xl:text-[42px] font-black tracking-tight leading-[1.24] sm:leading-[1.2] xl:leading-[1.16] text-white text-left">
                      {lang === 'bn' ? banner.titleBn : banner.titleEn}
                    </h1>

                    {/* Subtitle */}
                    {(banner.subtitleBn || banner.subtitleEn) && (
                      <p className="text-xs sm:text-sm text-slate-300 max-w-xl leading-relaxed text-left">
                        {lang === 'bn' ? banner.subtitleBn : banner.subtitleEn}
                      </p>
                    )}
                  </div>

                  {/* Trust Badges & CTA */}
                  <div className="w-full space-y-3.5">
                    <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-300">
                      <div className="flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4 text-emerald-400" />
                        <span>{t('১০০% আসল পণ্যের নিশ্চয়তা', '100% Genuine Guaranteed')}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Zap className="w-4 h-4 text-amber-400" />
                        <span>{t('দ্রুত ডেলিভারি', 'Express Shipping')}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        tabIndex={isActive ? 0 : -1}
                        onClick={() => handleBannerAction(banner)}
                        className="storefront-btn-primary px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs sm:text-sm font-bold shadow-xl shadow-emerald-600/30 transition-all flex items-center gap-2 cursor-pointer active:scale-95"
                      >
                        <span>
                          {lang === 'bn'
                            ? (banner.buttonTextBn || 'কালেকশন এক্সপ্লোর করুন')
                            : (banner.buttonTextEn || 'Explore Collections')}
                        </span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Slide Navigation Controls if multiple banners */}
      {bannerList.length > 1 && (
        <>
          <button
            type="button"
            data-testid="hero-prev-slide"
            onClick={handlePrev}
            className="absolute bottom-3 left-4 lg:bottom-auto lg:left-3 lg:top-1/2 lg:-translate-y-1/2 w-8 h-8 lg:w-10 lg:h-10 rounded-full bg-slate-900/85 hover:bg-slate-800 text-white border border-slate-700/80 flex items-center justify-center opacity-90 lg:opacity-0 lg:group-hover:opacity-100 transition-all z-20 cursor-pointer shadow-lg"
            aria-label={t('আগের স্লাইড', 'Previous slide')}
          >
            <ChevronLeft className="w-4 h-4 lg:w-5 lg:h-5" />
          </button>
          <button
            type="button"
            data-testid="hero-next-slide"
            onClick={handleNext}
            className="absolute bottom-3 left-14 lg:left-auto lg:bottom-auto lg:right-3 lg:top-1/2 lg:-translate-y-1/2 w-8 h-8 lg:w-10 lg:h-10 rounded-full bg-slate-900/85 hover:bg-slate-800 text-white border border-slate-700/80 flex items-center justify-center opacity-90 lg:opacity-0 lg:group-hover:opacity-100 transition-all z-20 cursor-pointer shadow-lg"
            aria-label={t('পরবর্তী স্লাইড', 'Next slide')}
          >
            <ChevronRight className="w-4 h-4 lg:w-5 lg:h-5" />
          </button>

          {/* Dots Indicator */}
          <div className="absolute bottom-3 right-4 sm:bottom-5 sm:right-8 flex items-center gap-2 z-20">
            {bannerList.map((b, idx) => (
              <button
                key={b.id || idx}
                type="button"
                data-testid={`hero-slide-dot-${idx}`}
                onClick={() => setCurrentIndex(idx)}
                className={`transition-all duration-300 rounded-full cursor-pointer h-2 sm:h-2.5 ${
                  safeIndex === idx
                    ? 'w-7 sm:w-8 bg-emerald-500 shadow-md shadow-emerald-500/50'
                    : 'w-2 sm:w-2.5 bg-slate-600/90 hover:bg-slate-400'
                }`}
                aria-label={`${t('স্লাইড', 'Slide')} ${idx + 1}`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
};
