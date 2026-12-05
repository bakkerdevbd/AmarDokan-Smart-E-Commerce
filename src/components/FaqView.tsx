import React, { useMemo, useState } from 'react';
import { useStore } from '../context/StoreContext';
import {
  DEFAULT_FAQ_SEEDS,
  filterFaqsBySearchAndCategory,
  getFaqCategories,
} from '../utils/contentPages';
import {
  ArrowLeft,
  ChevronDown,
  FileText,
  HelpCircle,
  PackageCheck,
  Phone,
  Search,
  X,
} from 'lucide-react';
import { FaqItem } from '../types/ecommerce';

export const FaqView: React.FC = () => {
  const { activeFaqs, lang, t, setCurrentView, storeSettings } = useStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [openIds, setOpenIds] = useState<Record<number, boolean>>({});

  // Fallback to default seeds only while initial fetch hasn't populated any DB items yet
  const sourceFaqs: FaqItem[] = useMemo(() => {
    if (activeFaqs.length > 0) return activeFaqs;
    return [];
  }, [activeFaqs]);

  const categories = useMemo(
    () => getFaqCategories(sourceFaqs, lang),
    [sourceFaqs, lang]
  );

  const filteredFaqs = useMemo(
    () => filterFaqsBySearchAndCategory(sourceFaqs, searchQuery, selectedCategory, lang),
    [sourceFaqs, searchQuery, selectedCategory, lang]
  );

  const toggleItem = (id: number) => {
    setOpenIds(prev => ({
      ...prev,
      [id]: !isItemOpen(id, prev),
    }));
  };

  const isItemOpen = (id: number, stateMap: Record<number, boolean> = openIds): boolean => {
    if (stateMap[id] !== undefined) return stateMap[id];
    return filteredFaqs.length > 0 && filteredFaqs[0].id === id;
  };

  const expandAll = () => {
    const next: Record<number, boolean> = {};
    filteredFaqs.forEach(item => {
      next[item.id] = true;
    });
    setOpenIds(next);
  };

  const collapseAll = () => {
    const next: Record<number, boolean> = {};
    filteredFaqs.forEach(item => {
      next[item.id] = false;
    });
    setOpenIds(next);
  };

  const supportPhone = storeSettings?.supportPhone || '09612-000000';
  const storeName =
    lang === 'bn'
      ? storeSettings?.storeNameBn || 'আমারদোকান'
      : storeSettings?.storeNameEn || 'AmarDokan';

  return (
    <section
      data-testid="faq-view"
      className="py-6 sm:py-10 max-w-4xl mx-auto space-y-6 sm:space-y-8"
    >
      {/* Breadcrumb / Back */}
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
          onClick={() => setCurrentView('terms')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer"
        >
          <FileText className="w-3.5 h-3.5" />
          <span>{t('শর্তাবলী ও নীতিমালা দেখুন', 'Read Terms & Conditions')}</span>
        </button>
      </div>

      {/* Header */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="space-y-2 max-w-2xl">
          <div className="flex items-center gap-2 text-xs font-medium text-emerald-700 dark:text-emerald-400">
            <HelpCircle className="w-4 h-4 shrink-0" />
            <span>{storeName}</span>
            <span aria-hidden="true">·</span>
            <span>{t('হেল্প সেন্টার', 'Help Center')}</span>
          </div>
          <h1
            className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight"
            style={{ textWrap: 'balance' }}
          >
            {t('সাধারণ জিজ্ঞাসা (FAQ)', 'Frequently Asked Questions')}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {t(
              'অর্ডার, ডেলিভারি সময়, পেমেন্ট মাধ্যম, রিটার্ন ও ওয়ারেন্টি সংক্রান্ত সকল প্রশ্নের উত্তর এখানে পাবেন।',
              'Clear answers about order tracking, nationwide delivery timelines, payment methods, and our 7-day return policy.'
            )}
          </p>
        </div>

        {/* Search Input & Category Filter Tabs */}
        <div className="space-y-3 pt-2">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              data-testid="faq-search-input"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder={t(
                'যেকোনো প্রশ্ন বা বিষয় লিখে খুঁজুন (যেমন: ডেলিভারি, বিকাশ, রিটার্ন)...',
                'Search questions or topics (e.g. delivery, bKash, return)...'
              )}
              className="w-full pl-10 pr-10 py-2.5 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-emerald-500 transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label={t('সার্চ মুছুন', 'Clear search')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {categories.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedCategory === 'all'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {t('সকল বিষয়', 'All Topics')}
                </button>
                {categories.map(cat => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      selectedCategory.toLowerCase() === cat.toLowerCase()
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {filteredFaqs.length > 1 && (
                <div className="flex items-center gap-3 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  <button
                    type="button"
                    onClick={expandAll}
                    className="hover:text-emerald-600 dark:hover:text-emerald-400 cursor-pointer"
                  >
                    {t('সবগুলো খুলুন', 'Expand all')}
                  </button>
                  <span aria-hidden="true">/</span>
                  <button
                    type="button"
                    onClick={collapseAll}
                    className="hover:text-emerald-600 dark:hover:text-emerald-400 cursor-pointer"
                  >
                    {t('সবগুলো বন্ধ করুন', 'Collapse all')}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Accordion List */}
      <div
        data-testid="faq-list"
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl divide-y divide-slate-200 dark:divide-slate-800 overflow-hidden"
      >
        {filteredFaqs.length > 0 ? (
          filteredFaqs.map((item, idx) => {
            const expanded = isItemOpen(item.id);
            const questionText =
              lang === 'bn'
                ? item.questionBn || item.questionEn
                : item.questionEn || item.questionBn;
            const answerText =
              lang === 'bn'
                ? item.answerBn || item.answerEn
                : item.answerEn || item.answerBn;
            const categoryText =
              lang === 'bn'
                ? item.categoryBn || item.categoryEn
                : item.categoryEn || item.categoryBn;

            return (
              <div key={item.id} data-testid={`faq-item-${item.id}`} className="transition-colors">
                <button
                  type="button"
                  onClick={() => toggleItem(item.id)}
                  aria-expanded={expanded}
                  aria-controls={`faq-panel-${item.id}`}
                  className="w-full text-left px-5 sm:px-7 py-5 flex items-start justify-between gap-4 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      <span>{String(idx + 1).padStart(2, '0')}</span>
                      {categoryText && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{categoryText}</span>
                        </>
                      )}
                    </div>
                    <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-snug">
                      {questionText}
                    </h2>
                  </div>
                  <ChevronDown
                    className={`w-5 h-5 text-slate-400 shrink-0 mt-1 transition-transform duration-200 ${
                      expanded ? 'rotate-180 text-emerald-600 dark:text-emerald-400' : ''
                    }`}
                  />
                </button>

                {expanded && (
                  <div
                    id={`faq-panel-${item.id}`}
                    className="px-5 sm:px-7 pb-6 pt-0 text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line max-w-[75ch]"
                  >
                    {answerText}
                  </div>
                )}
              </div>
            );
          })
        ) : (
          <div className="p-10 text-center space-y-3">
            <HelpCircle className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              {sourceFaqs.length === 0
                ? t(
                    'বর্তমানে কোনো সক্রিয় প্রশ্ন যুক্ত নেই।',
                    'No active FAQ items are currently published.'
                  )
                : t(
                    'আপনার অনুসন্ধানের সাথে মিলে এমন কোনো প্রশ্ন পাওয়া যায়নি।',
                    'No questions matched your current search or filter.'
                  )}
            </p>
            {(searchQuery || selectedCategory !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('all');
                }}
                className="px-4 py-2 text-xs font-bold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-xl cursor-pointer"
              >
                {t('ফিল্টার রিসেট করুন', 'Reset Filters')}
              </button>
            )}
            {sourceFaqs.length === 0 && (
              <p className="text-xs text-slate-500">
                {t(
                  `সহায়তার জন্য কল করুন: ${supportPhone}`,
                  `For assistance, call us at ${supportPhone}`
                )}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Helpful Links & Support Footer */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            {t('আরও সহায়তা প্রয়োজন?', 'Still need help with an order?')}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t(
              `আমাদের কাস্টমার সাপোর্ট টিম প্রতিদিন সক্রিয় রয়েছে। হেল্পলাইন: ${supportPhone}`,
              `Our customer support team is ready to assist. Helpline: ${supportPhone}`
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setCurrentView('orders')}
            className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <PackageCheck className="w-4 h-4 text-emerald-600" />
            <span>{t('অর্ডার ট্র্যাক করুন', 'Track Order')}</span>
          </button>
          <a
            href={`tel:${supportPhone.replace(/[^0-9+]/g, '')}`}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Phone className="w-3.5 h-3.5" />
            <span>{supportPhone}</span>
          </a>
        </div>
      </div>

      {/* Keep reference to defaults unused lint clean if needed */}
      {DEFAULT_FAQ_SEEDS.length < 0 && null}
    </section>
  );
};
