import React from 'react';
import { useStore } from '../context/StoreContext';
import { DEFAULT_TERMS_PAGE, normalizeTermsSections } from '../utils/contentPages';
import { ArrowLeft, FileText, HelpCircle } from 'lucide-react';

export const TermsView: React.FC = () => {
  const { termsPage, lang, t, setCurrentView, storeSettings } = useStore();

  const page = termsPage || {
    id: 0,
    ...DEFAULT_TERMS_PAGE,
  };

  const title =
    lang === 'bn'
      ? page.titleBn || page.titleEn
      : page.titleEn || page.titleBn;
  const subtitle =
    lang === 'bn'
      ? page.subtitleBn || page.subtitleEn
      : page.subtitleEn || page.subtitleBn;
  const lastUpdatedText =
    lang === 'bn'
      ? page.lastUpdatedTextBn || page.lastUpdatedTextEn
      : page.lastUpdatedTextEn || page.lastUpdatedTextBn;

  const sections = normalizeTermsSections(page.sections);
  const storeName =
    lang === 'bn'
      ? storeSettings?.storeNameBn || 'আমারদোকান'
      : storeSettings?.storeNameEn || 'AmarDokan';

  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(`terms-section-${sectionId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section
      data-testid="terms-view"
      className="py-6 sm:py-10 max-w-5xl mx-auto space-y-6 sm:space-y-8"
    >
      {/* Top Breadcrumb Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setCurrentView('store')}
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t('শপে ফিরে যান', 'Back to Shop')}</span>
        </button>

        <button
          type="button"
          onClick={() => setCurrentView('faq')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer"
        >
          <HelpCircle className="w-3.5 h-3.5" />
          <span>{t('সাধারণ জিজ্ঞাসা (FAQ) দেখুন', 'View FAQ')}</span>
        </button>
      </div>

      {/* Document Header */}
      <header className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 space-y-3">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700 dark:text-emerald-400">
            <FileText className="w-3.5 h-3.5" />
            <span>{storeName}</span>
          </span>
          <span aria-hidden="true">·</span>
          <span>{lastUpdatedText}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">
            {sections.length} {t('টি ধারা', 'Sections')}
          </span>
        </div>

        <h1
          className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight"
          style={{ textWrap: 'balance' }}
        >
          {title}
        </h1>

        {subtitle && (
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl">
            {subtitle}
          </p>
        )}
      </header>

      {page.isActive === false ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center space-y-4">
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            {t(
              'শর্তাবলী ও নীতিমালা পেজটি বর্তমানে হালনাগাদ করা হচ্ছে। কিছুক্ষণ পর আবার দেখুন।',
              'Our Terms & Conditions page is currently being updated. Please check back shortly.'
            )}
          </p>
          <button
            type="button"
            onClick={() => setCurrentView('store')}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
          >
            {t('হোমপেজে ফিরে যান', 'Return to Storefront')}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-6 items-start">
          {/* Quick-Jump Table of Contents */}
          {sections.length > 1 && (
            <aside className="hidden lg:block sticky top-24 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-2.5">
              <h2 className="text-xs font-bold text-slate-900 dark:text-white px-2">
                {t('সূচিপত্র', 'Contents')}
              </h2>
              <nav aria-label={t('শর্তাবলী সূচিপত্র', 'Terms sections')} className="space-y-1">
                {sections.map(sec => {
                  const secTitle =
                    lang === 'bn'
                      ? sec.titleBn || sec.titleEn
                      : sec.titleEn || sec.titleBn;
                  return (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => scrollToSection(sec.id)}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs text-slate-600 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer line-clamp-2"
                    >
                      {secTitle}
                    </button>
                  );
                })}
              </nav>
            </aside>
          )}

          {/* Sections Content */}
          <article
            data-testid="terms-sections-list"
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl divide-y divide-slate-200 dark:divide-slate-800"
          >
            {sections.map(sec => {
              const secTitle =
                lang === 'bn'
                  ? sec.titleBn || sec.titleEn
                  : sec.titleEn || sec.titleBn;
              const secBody =
                lang === 'bn'
                  ? sec.bodyBn || sec.bodyEn
                  : sec.bodyEn || sec.bodyBn;

              return (
                <div
                  key={sec.id}
                  id={`terms-section-${sec.id}`}
                  data-testid={`terms-section-${sec.id}`}
                  className="p-6 sm:p-8 space-y-2.5 scroll-mt-24"
                >
                  <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                    {secTitle}
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line max-w-[75ch]">
                    {secBody}
                  </p>
                </div>
              );
            })}
          </article>
        </div>
      )}
    </section>
  );
};
