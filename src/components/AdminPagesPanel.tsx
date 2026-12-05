import React, { useEffect, useMemo, useState } from 'react';
import { useStore } from '../context/StoreContext';
import { FaqItem, LegalPageSection } from '../types/ecommerce';
import {
  DEFAULT_TERMS_PAGE,
  normalizeTermsSections,
  sortFaqItems,
} from '../utils/contentPages';
import { assignUniqueListKeys } from '../utils/inventory';
import {
  ArrowDown,
  ArrowUp,
  Edit,
  ExternalLink,
  FileText,
  HelpCircle,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';

interface AdminPagesPanelProps {
  showFeedback: (message: string, type: 'success' | 'error') => void;
}

export const AdminPagesPanel: React.FC<AdminPagesPanelProps> = ({ showFeedback }) => {
  const {
    faqs,
    termsPage,
    addFaq,
    updateFaq,
    deleteFaq,
    reorderFaqs,
    updateTermsPage,
    setCurrentView,
    lang,
    t,
  } = useStore();

  const [subTab, setSubTab] = useState<'faq' | 'terms'>('faq');

  // -------------------------------------------------------------------------
  // FAQ Management State
  // -------------------------------------------------------------------------
  const sortedFaqs = useMemo(() => sortFaqItems(faqs), [faqs]);
  const [isFaqFormOpen, setIsFaqFormOpen] = useState(false);
  const [editingFaq, setEditingFaq] = useState<FaqItem | null>(null);
  const [faqCategoryBn, setFaqCategoryBn] = useState('');
  const [faqCategoryEn, setFaqCategoryEn] = useState('');
  const [faqQuestionBn, setFaqQuestionBn] = useState('');
  const [faqQuestionEn, setFaqQuestionEn] = useState('');
  const [faqAnswerBn, setFaqAnswerBn] = useState('');
  const [faqAnswerEn, setFaqAnswerEn] = useState('');
  const [faqPosition, setFaqPosition] = useState<number>(1);
  const [faqIsActive, setFaqIsActive] = useState(true);
  const [savingFaq, setSavingFaq] = useState(false);
  const [confirmDeleteFaqId, setConfirmDeleteFaqId] = useState<number | null>(null);

  const openAddFaqForm = () => {
    setEditingFaq(null);
    setFaqCategoryBn('সাধারণ');
    setFaqCategoryEn('General');
    setFaqQuestionBn('');
    setFaqQuestionEn('');
    setFaqAnswerBn('');
    setFaqAnswerEn('');
    setFaqPosition(sortedFaqs.length + 1);
    setFaqIsActive(true);
    setIsFaqFormOpen(true);
  };

  const openEditFaqForm = (item: FaqItem) => {
    setEditingFaq(item);
    setFaqCategoryBn(item.categoryBn || '');
    setFaqCategoryEn(item.categoryEn || '');
    setFaqQuestionBn(item.questionBn || '');
    setFaqQuestionEn(item.questionEn || '');
    setFaqAnswerBn(item.answerBn || '');
    setFaqAnswerEn(item.answerEn || '');
    setFaqPosition(Number(item.position || 1));
    setFaqIsActive(item.isActive !== false);
    setIsFaqFormOpen(true);
  };

  const handleSaveFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!faqQuestionBn.trim() && !faqQuestionEn.trim()) {
      showFeedback(
        t('অন্তত বাংলা বা ইংরেজিতে প্রশ্ন লিখুন।', 'Please provide a question in Bengali or English.'),
        'error'
      );
      return;
    }
    if (!faqAnswerBn.trim() && !faqAnswerEn.trim()) {
      showFeedback(
        t('অন্তত বাংলা বা ইংরেজিতে উত্তর লিখুন।', 'Please provide an answer in Bengali or English.'),
        'error'
      );
      return;
    }

    setSavingFaq(true);
    const payload = {
      categoryBn: faqCategoryBn.trim() || faqCategoryEn.trim() || 'সাধারণ',
      categoryEn: faqCategoryEn.trim() || faqCategoryBn.trim() || 'General',
      questionBn: faqQuestionBn.trim() || faqQuestionEn.trim(),
      questionEn: faqQuestionEn.trim() || faqQuestionBn.trim(),
      answerBn: faqAnswerBn.trim() || faqAnswerEn.trim(),
      answerEn: faqAnswerEn.trim() || faqAnswerBn.trim(),
      position: Math.max(1, Number(faqPosition) || 1),
      isActive: faqIsActive,
    };

    const res = editingFaq
      ? await updateFaq(editingFaq.id, payload)
      : await addFaq(payload);
    setSavingFaq(false);

    if (!res.success) {
      showFeedback(res.error || t('FAQ সংরক্ষণ করা যায়নি।', 'Failed to save FAQ.'), 'error');
      return;
    }

    showFeedback(
      editingFaq
        ? t('FAQ সফলভাবে আপডেট হয়েছে!', 'FAQ updated successfully!')
        : t('নতুন FAQ যুক্ত হয়েছে!', 'FAQ item created!'),
      'success'
    );
    setIsFaqFormOpen(false);
    setEditingFaq(null);
  };

  const handleMoveFaq = async (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= sortedFaqs.length) return;
    const reordered = [...sortedFaqs];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIdx, 0, moved);
    await reorderFaqs(reordered.map(item => item.id));
    showFeedback(t('FAQ ক্রম আপডেট হয়েছে।', 'FAQ order updated.'), 'success');
  };

  // -------------------------------------------------------------------------
  // Terms & Conditions Management State
  // -------------------------------------------------------------------------
  const [termsTitleBn, setTermsTitleBn] = useState(DEFAULT_TERMS_PAGE.titleBn);
  const [termsTitleEn, setTermsTitleEn] = useState(DEFAULT_TERMS_PAGE.titleEn);
  const [termsSubtitleBn, setTermsSubtitleBn] = useState(DEFAULT_TERMS_PAGE.subtitleBn);
  const [termsSubtitleEn, setTermsSubtitleEn] = useState(DEFAULT_TERMS_PAGE.subtitleEn);
  const [termsUpdatedBn, setTermsUpdatedBn] = useState(DEFAULT_TERMS_PAGE.lastUpdatedTextBn);
  const [termsUpdatedEn, setTermsUpdatedEn] = useState(DEFAULT_TERMS_PAGE.lastUpdatedTextEn);
  const [termsActive, setTermsActive] = useState(true);
  const [termsSections, setTermsSections] = useState<LegalPageSection[]>(DEFAULT_TERMS_PAGE.sections);
  const [savingTerms, setSavingTerms] = useState(false);

  useEffect(() => {
    if (!termsPage) return;
    setTermsTitleBn(termsPage.titleBn || DEFAULT_TERMS_PAGE.titleBn);
    setTermsTitleEn(termsPage.titleEn || DEFAULT_TERMS_PAGE.titleEn);
    setTermsSubtitleBn(termsPage.subtitleBn || '');
    setTermsSubtitleEn(termsPage.subtitleEn || '');
    setTermsUpdatedBn(termsPage.lastUpdatedTextBn || '');
    setTermsUpdatedEn(termsPage.lastUpdatedTextEn || '');
    setTermsActive(termsPage.isActive !== false);
    const normalized = normalizeTermsSections(termsPage.sections);
    setTermsSections(normalized.length > 0 ? normalized : DEFAULT_TERMS_PAGE.sections);
  }, [termsPage]);

  const handleAddTermsSection = () => {
    const nextNum = termsSections.length + 1;
    setTermsSections(prev => [
      ...prev,
      {
        id: `sec-${Date.now()}`,
        position: nextNum,
        titleBn: `${nextNum}. নতুন শর্তাবলী ধারা`,
        titleEn: `${nextNum}. New Policy Section`,
        bodyBn: '',
        bodyEn: '',
      },
    ]);
  };

  const handleUpdateTermsSection = (
    index: number,
    field: keyof LegalPageSection,
    value: string
  ) => {
    setTermsSections(prev =>
      prev.map((sec, idx) => (idx === index ? { ...sec, [field]: value } : sec))
    );
  };

  const handleMoveTermsSection = (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= termsSections.length) return;
    setTermsSections(prev => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(targetIdx, 0, moved);
      return next.map((s, idx) => ({ ...s, position: idx + 1 }));
    });
  };

  const handleRemoveTermsSection = (index: number) => {
    if (termsSections.length <= 1) {
      showFeedback(
        t('অন্তত ১টি ধারা রাখতে হবে।', 'At least one section must remain.'),
        'error'
      );
      return;
    }
    setTermsSections(prev =>
      prev
        .filter((_, idx) => idx !== index)
        .map((s, idx) => ({ ...s, position: idx + 1 }))
    );
  };

  const handleSaveTerms = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!termsTitleBn.trim() && !termsTitleEn.trim()) {
      showFeedback(
        t('পেজের শিরোনাম প্রদান করুন।', 'Please provide a page title.'),
        'error'
      );
      return;
    }

    const validSections = normalizeTermsSections(
      termsSections.map((s, idx) => ({ ...s, position: idx + 1 }))
    );
    if (validSections.length === 0) {
      showFeedback(
        t('অন্তত একটি পূর্ণাঙ্গ ধারা যুক্ত করুন।', 'Add at least one section with title or content.'),
        'error'
      );
      return;
    }

    setSavingTerms(true);
    const res = await updateTermsPage({
      titleBn: termsTitleBn.trim() || termsTitleEn.trim(),
      titleEn: termsTitleEn.trim() || termsTitleBn.trim(),
      subtitleBn: termsSubtitleBn.trim() || termsSubtitleEn.trim(),
      subtitleEn: termsSubtitleEn.trim() || termsSubtitleBn.trim(),
      lastUpdatedTextBn: termsUpdatedBn.trim() || termsUpdatedEn.trim() || 'সর্বশেষ হালনাগাদ: ২০২৬',
      lastUpdatedTextEn: termsUpdatedEn.trim() || termsUpdatedBn.trim() || 'Last Updated: 2026',
      sections: validSections,
      isActive: termsActive,
    });
    setSavingTerms(false);

    if (!res.success) {
      showFeedback(
        res.error || t('শর্তাবলী সংরক্ষণ ব্যর্থ হয়েছে।', 'Failed to save Terms & Conditions.'),
        'error'
      );
      return;
    }

    showFeedback(
      t('শর্তাবলী ও নীতিমালা সফলভাবে সংরক্ষিত হয়েছে!', 'Terms & Conditions saved successfully!'),
      'success'
    );
  };

  return (
    <div data-testid="admin-pages-panel" className="space-y-6">
      {/* Header & Sub-tab Switcher */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <FileText className="w-5 h-5 text-emerald-600" />
            <span>{t('কন্টেন্ট পেজ ম্যানেজমেন্ট (FAQ ও শর্তাবলী)', 'Storefront Pages: FAQ & Terms')}</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {t(
              'স্টোরফ্রন্টের সাধারণ জিজ্ঞাসা (FAQ) এবং শর্তাবলী ও নীতিমালা (Terms & Conditions) পেজ এখান থেকে পরিচালনা করুন।',
              'Create, edit, reorder, and publish your storefront FAQ and Terms & Conditions pages.'
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
            <button
              type="button"
              data-testid="admin-pages-tab-faq"
              onClick={() => setSubTab('faq')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
                subTab === 'faq'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <HelpCircle className="w-3.5 h-3.5 text-emerald-600" />
              <span>{t('FAQ প্রশ্নোত্তর', 'FAQ Manager')}</span>
              <span className="text-[11px] text-slate-400 tabular-nums">({sortedFaqs.length})</span>
            </button>

            <button
              type="button"
              data-testid="admin-pages-tab-terms"
              onClick={() => setSubTab('terms')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
                subTab === 'terms'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <FileText className="w-3.5 h-3.5 text-emerald-600" />
              <span>{t('শর্তাবলী ও নীতিমালা', 'Terms & Conditions')}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setCurrentView(subTab === 'faq' ? 'faq' : 'terms')}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5 text-emerald-600" />
            <span>
              {subTab === 'faq'
                ? t('FAQ পেজ দেখুন', 'Preview FAQ')
                : t('Terms পেজ দেখুন', 'Preview Terms')}
            </span>
          </button>
        </div>
      </div>

      {/* ===================================================================
          SUB-TAB 1: FAQ MANAGEMENT
          =================================================================== */}
      {subTab === 'faq' && (
        <div className="space-y-5">
          {/* Action Bar */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-slate-600 dark:text-slate-300 flex items-center gap-2 tabular-nums">
              <span>
                {t('মোট প্রশ্ন:', 'Total FAQs:')} <strong>{sortedFaqs.length}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {t('সক্রিয়:', 'Published:')}{' '}
                <strong className="text-emerald-600 dark:text-emerald-400">
                  {sortedFaqs.filter(f => f.isActive).length}
                </strong>
              </span>
            </div>

            <button
              type="button"
              data-testid="admin-add-faq-btn"
              onClick={openAddFaqForm}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>{t('নতুন FAQ যুক্ত করুন', 'Add New FAQ')}</span>
            </button>
          </div>

          {/* Add / Edit FAQ Form */}
          {isFaqFormOpen && (
            <form
              data-testid="admin-faq-form"
              onSubmit={handleSaveFaq}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-emerald-200 dark:border-emerald-800/70 p-5 sm:p-6 space-y-4"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  {editingFaq
                    ? t('FAQ প্রশ্নোত্তর সম্পাদনা করুন', 'Edit FAQ Item')
                    : t('নতুন FAQ প্রশ্নোত্তর যুক্ত করুন', 'Create New FAQ Item')}
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setIsFaqFormOpen(false);
                    setEditingFaq(null);
                  }}
                  aria-label={t('বন্ধ করুন', 'Close form')}
                  className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {t('ক্যাটাগরি (বাংলা)', 'Category (Bengali)')}
                  </label>
                  <input
                    type="text"
                    data-testid="admin-faq-cat-bn"
                    value={faqCategoryBn}
                    onChange={e => setFaqCategoryBn(e.target.value)}
                    placeholder="যেমন: ডেলিভারি ও শিপিং"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {t('ক্যাটাগরি (ইংরেজি)', 'Category (English)')}
                  </label>
                  <input
                    type="text"
                    data-testid="admin-faq-cat-en"
                    value={faqCategoryEn}
                    onChange={e => setFaqCategoryEn(e.target.value)}
                    placeholder="e.g. Delivery & Shipping"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {t('প্রশ্ন (বাংলা)', 'Question (Bengali)')} *
                  </label>
                  <input
                    type="text"
                    data-testid="admin-faq-question-bn"
                    value={faqQuestionBn}
                    onChange={e => setFaqQuestionBn(e.target.value)}
                    placeholder="বাংলায় প্রশ্ন লিখুন..."
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {t('প্রশ্ন (ইংরেজি)', 'Question (English)')} *
                  </label>
                  <input
                    type="text"
                    data-testid="admin-faq-question-en"
                    value={faqQuestionEn}
                    onChange={e => setFaqQuestionEn(e.target.value)}
                    placeholder="Enter question in English..."
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {t('উত্তর (বাংলা)', 'Answer (Bengali)')} *
                  </label>
                  <textarea
                    rows={3}
                    data-testid="admin-faq-answer-bn"
                    value={faqAnswerBn}
                    onChange={e => setFaqAnswerBn(e.target.value)}
                    placeholder="বিস্তারিত উত্তর বাংলায় লিখুন..."
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {t('উত্তর (ইংরেজি)', 'Answer (English)')} *
                  </label>
                  <textarea
                    rows={3}
                    data-testid="admin-faq-answer-en"
                    value={faqAnswerEn}
                    onChange={e => setFaqAnswerEn(e.target.value)}
                    placeholder="Enter detailed answer in English..."
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="flex items-center gap-4">
                  <div className="w-28">
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      {t('অবস্থান (Sort)', 'Position')}
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={faqPosition}
                      onChange={e => setFaqPosition(Math.max(1, Number(e.target.value) || 1))}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white tabular-nums focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  <div className="pt-5 flex items-center gap-2.5">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={faqIsActive}
                      onClick={() => setFaqIsActive(prev => !prev)}
                      className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer shrink-0 ${
                        faqIsActive ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
                      }`}
                    >
                      <span
                        className={`w-4 h-4 rounded-full bg-white block transition-transform absolute top-1 ${
                          faqIsActive ? 'left-6' : 'left-1'
                        }`}
                      />
                    </button>
                    <span className="font-bold text-slate-700 dark:text-slate-200">
                      {faqIsActive ? t('সক্রিয় (Published)', 'Published') : t('খসড়া (Hidden)', 'Hidden')}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsFaqFormOpen(false);
                    setEditingFaq(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold cursor-pointer"
                >
                  {t('বাতিল', 'Cancel')}
                </button>
                <button
                  type="submit"
                  data-testid="admin-save-faq-btn"
                  disabled={savingFaq}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>
                    {savingFaq
                      ? t('সংরক্ষণ হচ্ছে...', 'Saving...')
                      : editingFaq
                      ? t('আপডেট করুন', 'Update FAQ')
                      : t('সংরক্ষণ করুন', 'Save FAQ')}
                  </span>
                </button>
              </div>
            </form>
          )}

          {/* FAQ List */}
          <div
            data-testid="admin-faq-list"
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-200 dark:divide-slate-800 overflow-hidden"
          >
            {sortedFaqs.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                {t('কোনো FAQ এখনো যোগ করা হয়নি। উপরের বাটনে ক্লিক করে নতুন প্রশ্ন যোগ করুন।', 'No FAQs created yet. Click Add New FAQ above to publish your first item.')}
              </div>
            ) : (
              assignUniqueListKeys(sortedFaqs, 'faq', f => [f.id]).map(({ item, key, index: idx }) => (
                <div
                  key={key}
                  data-testid={`admin-faq-row-${item.id}`}
                  className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                >
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      <span>#{idx + 1}</span>
                      <span aria-hidden="true">·</span>
                      <span>{lang === 'bn' ? item.categoryBn : item.categoryEn}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          item.isActive
                            ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                            : 'text-slate-400 font-semibold'
                        }
                      >
                        {item.isActive ? t('সক্রিয়', 'Published') : t('নিষ্ক্রিয়', 'Hidden')}
                      </span>
                    </div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                      {lang === 'bn' ? item.questionBn : item.questionEn}
                    </h4>
                    <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                      {lang === 'bn' ? item.answerBn : item.answerEn}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleMoveFaq(idx, -1)}
                      disabled={idx === 0}
                      aria-label={t('উপরে নিন', 'Move up')}
                      className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMoveFaq(idx, 1)}
                      disabled={idx === sortedFaqs.length - 1}
                      aria-label={t('নিচে নিন', 'Move down')}
                      className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={item.isActive}
                      data-testid={`admin-faq-toggle-${item.id}`}
                      aria-label={t('স্ট্যাটাস পরিবর্তন', 'Toggle active status')}
                      onClick={async () => {
                        const res = await updateFaq(item.id, { isActive: !item.isActive });
                        if (res.success) {
                          showFeedback(
                            !item.isActive
                              ? t('FAQ সক্রিয় করা হয়েছে।', 'FAQ published.')
                              : t('FAQ সাময়িকভাবে বন্ধ করা হয়েছে।', 'FAQ hidden.'),
                            'success'
                          );
                        }
                      }}
                      className={`w-10 h-5 rounded-full transition-colors relative cursor-pointer shrink-0 mx-1 ${
                        item.isActive ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
                      }`}
                    >
                      <span
                        className={`w-3.5 h-3.5 rounded-full bg-white block transition-transform absolute top-0.5 ${
                          item.isActive ? 'left-5.5' : 'left-1'
                        }`}
                      />
                    </button>

                    <button
                      type="button"
                      data-testid={`admin-faq-edit-${item.id}`}
                      onClick={() => openEditFaqForm(item)}
                      aria-label={t('সম্পাদনা করুন', 'Edit FAQ')}
                      className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </button>

                    {confirmDeleteFaqId === item.id ? (
                      <div className="flex items-center gap-1 text-[11px]">
                        <button
                          type="button"
                          data-testid={`admin-faq-confirm-delete-${item.id}`}
                          onClick={async () => {
                            const res = await deleteFaq(item.id);
                            setConfirmDeleteFaqId(null);
                            if (res.success) {
                              showFeedback(t('FAQ মুছে ফেলা হয়েছে।', 'FAQ deleted.'), 'success');
                            }
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white font-bold cursor-pointer"
                        >
                          {t('মুছুন', 'Confirm')}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteFaqId(null)}
                          className="px-2 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold cursor-pointer"
                        >
                          {t('না', 'No')}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        data-testid={`admin-faq-delete-${item.id}`}
                        onClick={() => setConfirmDeleteFaqId(item.id)}
                        aria-label={t('ডিলিট করুন', 'Delete FAQ')}
                        className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ===================================================================
          SUB-TAB 2: TERMS & CONDITIONS EDITOR
          =================================================================== */}
      {subTab === 'terms' && (
        <form data-testid="admin-terms-form" onSubmit={handleSaveTerms} className="space-y-5">
          {/* Page Header Configuration */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  {t('শর্তাবলী ও নীতিমালা পেজ হেডার', 'Terms & Conditions Header Settings')}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {t('শিরোনাম, বিবরণ, সর্বশেষ হালনাগাদের তারিখ ও প্রকাশনা অবস্থা নিয়ন্ত্রণ করুন।', 'Manage page title, subtitle, last updated text, and visibility.')}
                </p>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  role="switch"
                  aria-checked={termsActive}
                  data-testid="admin-terms-active-toggle"
                  onClick={() => setTermsActive(prev => !prev)}
                  className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer shrink-0 ${
                    termsActive ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                >
                  <span
                    className={`w-4 h-4 rounded-full bg-white block transition-transform absolute top-1 ${
                      termsActive ? 'left-6' : 'left-1'
                    }`}
                  />
                </button>
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  {termsActive ? t('প্রকাশিত (Published)', 'Published') : t('লুকানো (Draft)', 'Hidden')}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {t('পেজ শিরোনাম (বাংলা)', 'Page Title (Bengali)')} *
                </label>
                <input
                  type="text"
                  data-testid="admin-terms-title-bn"
                  value={termsTitleBn}
                  onChange={e => setTermsTitleBn(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {t('পেজ শিরোনাম (ইংরেজি)', 'Page Title (English)')} *
                </label>
                <input
                  type="text"
                  data-testid="admin-terms-title-en"
                  value={termsTitleEn}
                  onChange={e => setTermsTitleEn(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {t('সংক্ষিপ্ত বিবরণ (বাংলা)', 'Subtitle (Bengali)')}
                </label>
                <textarea
                  rows={2}
                  value={termsSubtitleBn}
                  onChange={e => setTermsSubtitleBn(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {t('সংক্ষিপ্ত বিবরণ (ইংরেজি)', 'Subtitle (English)')}
                </label>
                <textarea
                  rows={2}
                  value={termsSubtitleEn}
                  onChange={e => setTermsSubtitleEn(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {t('হালনাগাদের তথ্য (বাংলা)', 'Last Updated Notice (Bengali)')}
                </label>
                <input
                  type="text"
                  value={termsUpdatedBn}
                  onChange={e => setTermsUpdatedBn(e.target.value)}
                  placeholder="সর্বশেষ হালনাগাদ: ডিসেম্বর ২০২৬"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {t('হালনাগাদের তথ্য (ইংরেজি)', 'Last Updated Notice (English)')}
                </label>
                <input
                  type="text"
                  value={termsUpdatedEn}
                  onChange={e => setTermsUpdatedEn(e.target.value)}
                  placeholder="Last Updated: December 2026"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>
          </div>

          {/* Structured Sections List */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  {t('শর্তাবলী ধারা সমূহ', 'Policy Sections')} ({termsSections.length})
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {t('প্রতিটি ধারা আলাদাভাবে সম্পাদনা, উপরে-নিচে সাজানো বা নতুন ধারা যোগ করতে পারবেন।', 'Edit, reorder, add, or remove individual policy clauses.')}
                </p>
              </div>
              <button
                type="button"
                data-testid="admin-terms-add-section-btn"
                onClick={handleAddTermsSection}
                className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5 text-emerald-600" />
                <span>{t('নতুন ধারা যোগ করুন', 'Add Section')}</span>
              </button>
            </div>

            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {assignUniqueListKeys(termsSections, 'terms-sec', s => [s.id]).map(({ item: sec, key, index: idx }) => (
                <div
                  key={key}
                  data-testid={`admin-terms-section-${idx}`}
                  className="py-5 first:pt-2 last:pb-2 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                      {t(`ধারা #${idx + 1}`, `Section #${idx + 1}`)}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleMoveTermsSection(idx, -1)}
                        disabled={idx === 0}
                        aria-label={t('উপরে নিন', 'Move section up')}
                        className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveTermsSection(idx, 1)}
                        disabled={idx === termsSections.length - 1}
                        aria-label={t('নিচে নিন', 'Move section down')}
                        className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveTermsSection(idx)}
                        disabled={termsSections.length <= 1}
                        aria-label={t('ধারা মুছুন', 'Remove section')}
                        className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-30 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                        {t('ধারার শিরোনাম (বাংলা)', 'Section Title (Bengali)')}
                      </label>
                      <input
                        type="text"
                        data-testid={`admin-terms-sec-title-bn-${idx}`}
                        value={sec.titleBn}
                        onChange={e => handleUpdateTermsSection(idx, 'titleBn', e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                        {t('ধারার শিরোনাম (ইংরেজি)', 'Section Title (English)')}
                      </label>
                      <input
                        type="text"
                        data-testid={`admin-terms-sec-title-en-${idx}`}
                        value={sec.titleEn}
                        onChange={e => handleUpdateTermsSection(idx, 'titleEn', e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                        {t('বিবরণ (বাংলা)', 'Content (Bengali)')}
                      </label>
                      <textarea
                        rows={3}
                        data-testid={`admin-terms-sec-body-bn-${idx}`}
                        value={sec.bodyBn}
                        onChange={e => handleUpdateTermsSection(idx, 'bodyBn', e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                        {t('বিবরণ (ইংরেজি)', 'Content (English)')}
                      </label>
                      <textarea
                        rows={3}
                        data-testid={`admin-terms-sec-body-en-${idx}`}
                        value={sec.bodyEn}
                        onChange={e => handleUpdateTermsSection(idx, 'bodyEn', e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end">
              <button
                type="submit"
                data-testid="admin-save-terms-btn"
                disabled={savingTerms}
                className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-2 shadow-sm cursor-pointer disabled:opacity-60"
              >
                <Save className="w-4 h-4" />
                <span>
                  {savingTerms
                    ? t('সংরক্ষণ হচ্ছে...', 'Saving...')
                    : t('শর্তাবলী ও নীতিমালা সংরক্ষণ করুন', 'Save Terms & Conditions')}
                </span>
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
};
