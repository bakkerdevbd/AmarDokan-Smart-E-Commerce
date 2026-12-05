import React, { useState } from 'react';
import {
  Sparkles,
  Plus,
  Edit,
  Trash2,
  Eye,
  Upload,
  X,
  Save,
  Power,
  Tag,
  AlertCircle,
  Image as ImageIcon,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { OfferPopupConfig } from '../types/ecommerce';
import { OfferPopupModal } from './OfferPopupModal';

interface AdminOfferPopupPanelProps {
  showFeedback: (text: string, type?: 'success' | 'error' | 'info') => void;
}

const toLocalDateTimeInput = (iso?: string | null): string => {
  if (!iso) return '';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(dt.getHours())}:${pad(dt.getMinutes())}`;
};

export const AdminOfferPopupPanel: React.FC<AdminOfferPopupPanelProps> = ({ showFeedback }) => {
  const {
    offerPopups,
    addOfferPopup,
    updateOfferPopup,
    deleteOfferPopup,
    coupons,
    storeSettings,
    updateStoreSettings,
    lang,
    t,
  } = useStore();

  const isSystemEnabled = storeSettings?.isOfferPopupEnabled !== false;
  const [previewOffer, setPreviewOffer] = useState<OfferPopupConfig | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingOffer, setEditingOffer] = useState<OfferPopupConfig | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Modal fields
  const [badgeBn, setBadgeBn] = useState('সীমিত সময়ের অফার');
  const [badgeEn, setBadgeEn] = useState('Limited Time Offer');
  const [titleBn, setTitleBn] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [subtitleBn, setSubtitleBn] = useState('');
  const [subtitleEn, setSubtitleEn] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [buttonTextBn, setButtonTextBn] = useState('অফারটি নিন');
  const [buttonTextEn, setButtonTextEn] = useState('Get Offer');
  const [buttonUrl, setButtonUrl] = useState('#store-sections');
  const [couponCode, setCouponCode] = useState('');
  const [delaySeconds, setDelaySeconds] = useState<number>(2);
  const [position, setPosition] = useState<number>(1);
  const [showOncePerSession, setShowOncePerSession] = useState(true);
  const [startsAt, setStartsAt] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [isActive, setIsActive] = useState(true);

  const openAddModal = () => {
    setEditingOffer(null);
    setFormError(null);
    setBadgeBn('বিশেষ অফার');
    setBadgeEn('Flash Offer');
    setTitleBn('উৎসবের মেগা ডিসকাউন্ট — ২০% ছাড়!');
    setTitleEn('Mega Festive Offer — Extra 20% Off!');
    setSubtitleBn('আজই আপনার পছন্দের পণ্য অর্ডার করুন এবং বিশেষ ছাড় উপভোগ করুন।');
    setSubtitleEn('Shop your favorite essentials today and claim instant checkout savings.');
    setImageUrl('https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?auto=format&fit=crop&w=1000&q=80');
    setButtonTextBn('অফারটি নিন');
    setButtonTextEn('Get Offer');
    setButtonUrl('#store-sections');
    setCouponCode(coupons[0]?.code || '');
    setDelaySeconds(2);
    setPosition(offerPopups.length + 1);
    setShowOncePerSession(true);
    setStartsAt('');
    setExpiresAt('');
    setIsActive(true);
    setIsModalOpen(true);
  };

  const openEditModal = (offer: OfferPopupConfig) => {
    setEditingOffer(offer);
    setFormError(null);
    setBadgeBn(offer.badgeBn || '');
    setBadgeEn(offer.badgeEn || '');
    setTitleBn(offer.titleBn || '');
    setTitleEn(offer.titleEn || '');
    setSubtitleBn(offer.subtitleBn || '');
    setSubtitleEn(offer.subtitleEn || '');
    setImageUrl(offer.imageUrl || '');
    setButtonTextBn(offer.buttonTextBn || 'অফারটি নিন');
    setButtonTextEn(offer.buttonTextEn || 'Get Offer');
    setButtonUrl(offer.buttonUrl || '#store-sections');
    setCouponCode(offer.couponCode || '');
    setDelaySeconds(Number(offer.delaySeconds ?? 2));
    setPosition(Number(offer.position ?? 1));
    setShowOncePerSession(offer.showOncePerSession !== false);
    setStartsAt(toLocalDateTimeInput(offer.startsAt));
    setExpiresAt(toLocalDateTimeInput(offer.expiresAt));
    setIsActive(offer.isActive !== false);
    setIsModalOpen(true);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file.type)) {
      setFormError(t('শুধুমাত্র PNG, JPG, WEBP বা GIF ছবি আপলোড করুন।', 'Upload PNG, JPG, WEBP, or GIF images only.'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageUrl(reader.result);
        setFormError(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!titleBn.trim() && !titleEn.trim() && !imageUrl.trim()) {
      setFormError(t('অফারের শিরোনাম অথবা ছবি দিন।', 'Provide an offer title or upload an image.'));
      return;
    }

    setSaving(true);
    try {
      const payload: Partial<OfferPopupConfig> = {
        badgeBn: badgeBn.trim(),
        badgeEn: badgeEn.trim(),
        titleBn: titleBn.trim(),
        titleEn: titleEn.trim(),
        subtitleBn: subtitleBn.trim(),
        subtitleEn: subtitleEn.trim(),
        imageUrl: imageUrl.trim(),
        buttonTextBn: buttonTextBn.trim() || 'অফারটি নিন',
        buttonTextEn: buttonTextEn.trim() || 'Get Offer',
        buttonUrl: buttonUrl.trim() || '#store-sections',
        couponCode: couponCode.trim() || null,
        delaySeconds: Math.max(0, Number(delaySeconds) || 0),
        position: Math.max(1, Number(position) || 1),
        showOncePerSession,
        startsAt: startsAt ? new Date(startsAt).toISOString() : null,
        expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
        isActive,
      };

      const res = editingOffer
        ? await updateOfferPopup(editingOffer.id, payload)
        : await addOfferPopup(payload);

      if (!res.success) {
        setFormError(res.error || t('অফার পপ-আপ সংরক্ষণ ব্যর্থ হয়েছে।', 'Failed to save offer popup.'));
        return;
      }

      setIsModalOpen(false);
      showFeedback(
        editingOffer
          ? t('অফার পপ-আপ আপডেট হয়েছে!', 'Offer popup updated!')
          : t('নতুন অফার পপ-আপ যুক্ত হয়েছে!', 'New offer popup created!'),
        'success'
      );
    } finally {
      setSaving(false);
    }
  };

  const buildDraftPreviewOffer = (): OfferPopupConfig => ({
    id: editingOffer?.id || 0,
    badgeBn: badgeBn.trim(),
    badgeEn: badgeEn.trim(),
    titleBn: titleBn.trim(),
    titleEn: titleEn.trim(),
    subtitleBn: subtitleBn.trim(),
    subtitleEn: subtitleEn.trim(),
    imageUrl: imageUrl.trim(),
    buttonTextBn: buttonTextBn.trim() || 'অফারটি নিন',
    buttonTextEn: buttonTextEn.trim() || 'Get Offer',
    buttonUrl: buttonUrl.trim() || '#store-sections',
    couponCode: couponCode.trim() || null,
    delaySeconds: Number(delaySeconds) || 0,
    showOncePerSession,
    isActive: true,
    position: 1,
  });

  return (
    <div className="space-y-6">
      {/* Master Enable / Disable Control Card */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                {t('অফার পপ-আপ ম্যানেজমেন্ট', 'Promotional Offer Popups')}
              </h2>
              <span
                data-testid="offer-popup-system-status-badge"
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
                'বিভিন্ন ক্যাম্পেইন ও অফারের জন্য কাস্টম ছবি, লেখা, কুপন কোড ও "Get Offer" বাটন সহ পপ-আপ তৈরি ও নিয়ন্ত্রণ করুন।',
                'Upload offer images, edit text, link coupon codes, and customize the "Get Offer" popup modal shown to shoppers.'
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 self-end sm:self-center shrink-0">
          <button
            type="button"
            role="switch"
            aria-checked={isSystemEnabled}
            data-testid="toggle-offer-popup-system"
            aria-label={t('অফার পপ-আপ সিস্টেম চালু বা বন্ধ করুন', 'Toggle Offer Popup System')}
            onClick={async () => {
              const nextVal = !isSystemEnabled;
              await updateStoreSettings({ isOfferPopupEnabled: nextVal });
              showFeedback(
                nextVal
                  ? t('অফার পপ-আপ সিস্টেম চালু করা হয়েছে!', 'Offer popup system enabled!')
                  : t('অফার পপ-আপ সিস্টেম বন্ধ করা হয়েছে!', 'Offer popup system disabled!'),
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
            data-testid="add-offer-popup-btn"
            onClick={openAddModal}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t('নতুন অফার পপ-আপ', 'New Offer Popup')}</span>
          </button>
        </div>
      </div>

      {/* Offer Popups Grid */}
      {offerPopups.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-10 text-center text-xs text-slate-500 space-y-2">
          <Sparkles className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600" />
          <p>{t('কোনো অফার পপ-আপ তৈরি করা হয়নি।', 'No promotional offer popups configured yet.')}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {offerPopups.map(offer => (
            <div
              key={offer.id}
              data-testid={`offer-popup-card-${offer.id}`}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col justify-between shadow-xs"
            >
              <div>
                <div className="relative h-44 bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  {offer.imageUrl ? (
                    <img
                      src={offer.imageUrl}
                      alt={lang === 'bn' ? offer.titleBn : offer.titleEn}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-400">
                      <ImageIcon className="w-8 h-8" />
                    </div>
                  )}
                  <div className="absolute top-3 left-3 flex items-center gap-1.5">
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold ${
                        offer.isActive
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-900/80 text-slate-200'
                      }`}
                    >
                      {offer.isActive ? t('সক্রিয়', 'Active') : t('বন্ধ', 'Paused')}
                    </span>
                    {offer.couponCode && (
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-slate-950/80 text-emerald-300 inline-flex items-center gap-1">
                        <Tag className="w-2.5 h-2.5" />
                        <span>{offer.couponCode}</span>
                      </span>
                    )}
                  </div>
                </div>

                <div className="p-4 space-y-1.5">
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white line-clamp-1">
                    {lang === 'bn' ? (offer.titleBn || offer.titleEn) : (offer.titleEn || offer.titleBn)}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                    {lang === 'bn' ? (offer.subtitleBn || offer.subtitleEn) : (offer.subtitleEn || offer.subtitleBn)}
                  </p>
                  <div className="pt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                    <span className="px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 font-bold">
                      CTA: {lang === 'bn' ? offer.buttonTextBn : offer.buttonTextEn}
                    </span>
                    <span>· {t(`ডিলে: ${offer.delaySeconds}s`, `Delay: ${offer.delaySeconds}s`)}</span>
                  </div>
                </div>
              </div>

              <div className="px-4 py-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 bg-slate-50/50 dark:bg-slate-800/30">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    data-testid={`preview-offer-popup-${offer.id}`}
                    onClick={() => setPreviewOffer(offer)}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-800 hover:bg-emerald-600 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>{t('প্রিভিউ', 'Preview')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => updateOfferPopup(offer.id, { isActive: !offer.isActive })}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer border ${
                      offer.isActive
                        ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                        : 'bg-white dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <Power className="w-3 h-3" />
                    <span>{offer.isActive ? t('চালু', 'Active') : t('বন্ধ', 'Paused')}</span>
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEditModal(offer)}
                    aria-label={`Edit offer ${offer.titleEn || offer.titleBn}`}
                    className="p-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-emerald-500 cursor-pointer"
                  >
                    <Edit className="w-3.5 h-3.5" />
                  </button>

                  {confirmDeleteId === offer.id ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteOfferPopup(offer.id);
                          setConfirmDeleteId(null);
                          showFeedback(t('অফার পপ-আপ মুছে ফেলা হয়েছে।', 'Offer popup deleted.'), 'info');
                        }}
                        className="px-2 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-bold cursor-pointer"
                      >
                        {t('নিশ্চিত', 'Delete')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2 py-1 rounded-lg bg-slate-200 dark:bg-slate-700 text-[11px] font-bold cursor-pointer"
                      >
                        {t('না', 'No')}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(offer.id)}
                      aria-label={`Delete offer ${offer.titleEn || offer.titleBn}`}
                      className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Offer Modal */}
      {isModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={editingOffer ? t('অফার পপ-আপ সম্পাদনা', 'Edit Offer Popup') : t('নতুন অফার পপ-আপ', 'New Offer Popup')}
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-200 dark:border-slate-800 max-h-[92vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-base font-black text-slate-900 dark:text-white">
                {editingOffer ? t('অফার পপ-আপ এডিট করুন', 'Edit Offer Popup') : t('নতুন অফার পপ-আপ তৈরি করুন', 'Create Offer Popup')}
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewOffer(buildDraftPreviewOffer())}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-emerald-50 text-slate-700 dark:text-slate-200 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{t('লাইভ প্রিভিউ', 'Live Preview')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  aria-label={t('বন্ধ করুন', 'Close')}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-4 text-xs">
              {formError && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 flex items-center gap-2 font-semibold">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Offer Image Upload & URL */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <label className="font-bold text-slate-800 dark:text-slate-200">
                    {t('অফার পপ-আপ ছবি (আপলোড বা ইমেজ লিংক)', 'Offer Popup Image (Upload or URL)')}
                  </label>
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{t('ছবি আপলোড করুন', 'Upload Image')}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      className="hidden"
                      onChange={handleImageUpload}
                    />
                  </label>
                </div>

                <input
                  type="text"
                  data-testid="input-offer-image-url"
                  value={imageUrl}
                  onChange={e => setImageUrl(e.target.value)}
                  placeholder="https://.../offer-banner.jpg"
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl font-mono dark:text-white"
                />

                {imageUrl && (
                  <div className="relative h-36 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700">
                    <img src={imageUrl} alt="Offer preview" className="w-full h-full object-cover" />
                  </div>
                )}
              </div>

              {/* Badge & Titles */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {t('ব্যাজ টেক্সট (বাংলা)', 'Badge Label (Bengali)')}
                  </label>
                  <input
                    type="text"
                    value={badgeBn}
                    onChange={e => setBadgeBn(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {t('ব্যাজ টেক্সট (ইংরেজি)', 'Badge Label (English)')}
                  </label>
                  <input
                    type="text"
                    value={badgeEn}
                    onChange={e => setBadgeEn(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {t('অফার শিরোনাম (বাংলা)', 'Offer Title (Bengali)')}
                  </label>
                  <input
                    type="text"
                    data-testid="input-offer-title-bn"
                    value={titleBn}
                    onChange={e => setTitleBn(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {t('অফার শিরোনাম (ইংরেজি)', 'Offer Title (English)')}
                  </label>
                  <input
                    type="text"
                    data-testid="input-offer-title-en"
                    value={titleEn}
                    onChange={e => setTitleEn(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {t('অফার বিবরণ (বাংলা)', 'Offer Subtitle (Bengali)')}
                  </label>
                  <textarea
                    rows={2}
                    value={subtitleBn}
                    onChange={e => setSubtitleBn(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {t('অফার বিবরণ (ইংরেজি)', 'Offer Subtitle (English)')}
                  </label>
                  <textarea
                    rows={2}
                    value={subtitleEn}
                    onChange={e => setSubtitleEn(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl dark:text-white"
                  />
                </div>
              </div>

              {/* CTA Button Text & Action */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {t('বাটন টেক্সট (বাংলা)', 'Button Text (BN)')}
                  </label>
                  <input
                    type="text"
                    value={buttonTextBn}
                    onChange={e => setButtonTextBn(e.target.value)}
                    placeholder="অফারটি নিন"
                    className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl font-bold dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {t('বাটন টেক্সট (ইংরেজি)', 'Button Text (EN)')}
                  </label>
                  <input
                    type="text"
                    data-testid="input-offer-button-en"
                    value={buttonTextEn}
                    onChange={e => setButtonTextEn(e.target.value)}
                    placeholder="Get Offer"
                    className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl font-bold dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {t('লিংক করা কুপন কোড', 'Linked Coupon (Optional)')}
                  </label>
                  <select
                    value={couponCode}
                    onChange={e => setCouponCode(e.target.value)}
                    className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl font-mono font-bold dark:text-white"
                  >
                    <option value="">{t('কোনো কুপন নয়', 'No Linked Coupon')}</option>
                    {coupons.map(c => (
                      <option key={c.id} value={c.code}>
                        {c.code} ({c.discountType === 'percentage' ? `${c.discountValue}%` : `৳${c.discountValue}`})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {t('বাটন টার্গেট লিংক (#store-sections, /checkout, বা URL)', 'Target Action / URL')}
                  </label>
                  <input
                    type="text"
                    value={buttonUrl}
                    onChange={e => setButtonUrl(e.target.value)}
                    placeholder="#store-sections"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl font-mono dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {t('পপ-আপ ডিলে (সেকেন্ড)', 'Popup Delay (sec)')}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={60}
                    value={delaySeconds}
                    onChange={e => setDelaySeconds(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl font-mono dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {t('শুরু তারিখ', 'Starts At')}
                  </label>
                  <input
                    type="datetime-local"
                    value={startsAt}
                    onChange={e => setStartsAt(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl dark:text-white"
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
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl dark:text-white"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-5 pt-1">
                <label className="inline-flex items-center gap-2 font-bold text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showOncePerSession}
                    onChange={e => setShowOncePerSession(e.target.checked)}
                    className="rounded accent-emerald-600"
                  />
                  <span>{t('প্রতি ভিজিটে একবার দেখান', 'Show once per session')}</span>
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
                  data-testid="save-offer-popup-btn"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>{saving ? t('সংরক্ষণ হচ্ছে...', 'Saving...') : t('সংরক্ষণ করুন', 'Save Offer')}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Live Preview Modal */}
      {previewOffer && (
        <OfferPopupModal previewOffer={previewOffer} onClosePreview={() => setPreviewOffer(null)} />
      )}
    </div>
  );
};
