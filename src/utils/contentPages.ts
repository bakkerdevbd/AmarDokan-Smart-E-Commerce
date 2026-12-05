import { FaqItem, Language, LegalPageConfig, LegalPageSection } from '../types/ecommerce';

export const DEFAULT_FAQ_SEEDS: Array<Omit<FaqItem, 'id' | 'createdAt' | 'updatedAt'>> = [
  {
    categoryBn: 'ডেলিভারি ও শিপিং',
    categoryEn: 'Delivery & Shipping',
    questionBn: 'ঢাকা এবং ঢাকার বাইরে ডেলিভারি পেতে কত সময় লাগে?',
    questionEn: 'How long does delivery take inside and outside Dhaka?',
    answerBn:
      'ঢাকা সিটির ভেতরে সাধারণত ২৪ থেকে ৪৮ ঘণ্টার মধ্যে এবং ঢাকার বাইরে জেলা পর্যায়ে ৪৮ থেকে ৭২ ঘণ্টার মধ্যে হোম ডেলিভারি সম্পন্ন হয়। অর্ডার কনফার্ম করার পর আপনি ট্র্যাকিং কোডসহ এসএমএস পাবেন।',
    answerEn:
      'Deliveries inside Dhaka City typically arrive within 24–48 hours, and nationwide district deliveries take 48–72 hours. Once confirmed, you will receive a tracking number via SMS and email.',
    isActive: true,
    position: 1,
  },
  {
    categoryBn: 'পেমেন্ট মাধ্যম',
    categoryEn: 'Payment Methods',
    questionBn: 'কোন কোন পেমেন্ট মাধ্যমে মূল্য পরিশোধ করা যায়?',
    questionEn: 'Which payment methods do you accept?',
    answerBn:
      'আমরা বিকাশ (bKash), নগদ (Nagad), রকেট (Rocket), বাংলা QR, SSLCommerz (ভিসা/মাস্টারকার্ড) এবং ক্যাশ অন ডেলিভারি (COD) সমর্থন করি। সব অনলাইন পেমেন্ট ২৫৬-বিট SSL এনক্রিপশনে সুরক্ষিত।',
    answerEn:
      'We accept bKash, Nagad, Rocket, Bangla QR, SSLCommerz (Visa/Mastercard), and Cash on Delivery (COD). All digital transactions are protected with 256-bit SSL encryption.',
    isActive: true,
    position: 2,
  },
  {
    categoryBn: 'রিটার্ন ও এক্সচেঞ্জ',
    categoryEn: 'Returns & Exchanges',
    questionBn: 'পণ্য হাতে পাওয়ার পর ত্রুটি থাকলে কি রিটার্ন বা পরিবর্তন করা যাবে?',
    questionEn: 'Can I return or exchange an item if there is a defect?',
    answerBn:
      'হ্যাঁ, ডেলিভারির ৭ দিনের মধ্যে যেকোনো ম্যানুফ্যাকচারিং ত্রুটি, ভুল সাইজ বা ভিন্ন পণ্য পেলে বিনামূল্যে রিটার্ন বা এক্সচেঞ্জ সুবিধা পাবেন। অনুগ্রহ করে আনবক্সিংয়ের সময় পণ্যের প্যাকেজিং ও ইনভয়েস সংরক্ষণ করুন।',
    answerEn:
      'Yes, you can request a free return or exchange within 7 days of delivery for manufacturing defects, wrong sizes, or damaged goods. Please keep the original packaging and invoice intact.',
    isActive: true,
    position: 3,
  },
  {
    categoryBn: 'অর্ডার ও ট্র্যাকিং',
    categoryEn: 'Orders & Tracking',
    questionBn: 'আমার অর্ডারের বর্তমান অবস্থা এবং ইনভয়েস কীভাবে দেখব?',
    questionEn: 'How do I track my order status and download my invoice?',
    answerBn:
      'উপরের মেনু বা ফুটারের "অর্ডার ট্র্যাকিং ও ইনভয়েস" অপশনে গিয়ে আপনার অর্ডার নম্বর (যেমন BD-123456) অথবা মোবাইল নম্বর দিয়ে সার্চ করলেই লাইভ কুরিয়ার স্ট্যাটাস ও প্রিন্টযোগ্য ইনভয়েস দেখতে পারবেন।',
    answerEn:
      'Visit "Track Orders & Invoices" from the top navigation or footer and enter your Order Number (e.g., BD-123456) or phone number to view live courier updates and print or download your PDF invoice.',
    isActive: true,
    position: 4,
  },
  {
    categoryBn: 'পণ্যের মান ও ওয়ারেন্টি',
    categoryEn: 'Authenticity & Warranty',
    questionBn: 'সকল পণ্য কি ১০০% অরিজিনাল এবং ওয়ারেন্টিযুক্ত?',
    questionEn: 'Are all products 100% authentic with official warranty?',
    answerBn:
      'আমরা প্রতিটি পণ্য সরাসরি অনুমোদিত পরিবেশক ও অফিসিয়াল ব্র্যান্ড থেকে সংগ্রহ করি। ইলেকট্রনিক্স ও গ্যাজেটস পণ্যে নির্ধারিত অফিসিয়াল ব্র্যান্ড ওয়ারেন্টি প্রযোজ্য থাকে।',
    answerEn:
      'Every product is sourced directly from authorized distributors and official brands. Electronics and gadgets include applicable official brand warranty coverage as noted on the product page.',
    isActive: true,
    position: 5,
  },
];

export const DEFAULT_TERMS_PAGE: Omit<LegalPageConfig, 'id' | 'updatedAt'> = {
  slug: 'terms',
  titleBn: 'শর্তাবলী ও নীতিমালা (Terms & Conditions)',
  titleEn: 'Terms & Conditions',
  subtitleBn:
    'আমাদের অনলাইন স্টোর থেকে কেনাকাটা ও সেবা গ্রহণের ক্ষেত্রে প্রযোজ্য নিয়মাবলী, ডেলিভারি ও রিফান্ড নীতিমালা।',
  subtitleEn:
    'The terms, ordering policies, delivery commitments, and return rules governing your purchases and use of our storefront.',
  lastUpdatedTextBn: 'সর্বশেষ হালনাগাদ: ডিসেম্বর ২০২৬',
  lastUpdatedTextEn: 'Last Updated: December 2026',
  isActive: true,
  sections: [
    {
      id: 'sec-1',
      position: 1,
      titleBn: '১. সাধারণ শর্তাবলী ও সম্মতি',
      titleEn: '1. General Overview & Acceptance',
      bodyBn:
        'এই ওয়েবসাইটে প্রবেশ এবং কোনো পণ্য অর্ডার করার মাধ্যমে আপনি আমাদের শর্তাবলী, প্রাইভেসি পলিসি এবং রিটার্ন নীতিমালার সাথে সম্মত হচ্ছেন। স্টোর কর্তৃপক্ষ পূর্ব ঘোষণা ছাড়াই যেকোনো সময় শর্তাবলী হালনাগাদ করার অধিকার সংরক্ষণ করে।',
      bodyEn:
        'By accessing this storefront and placing an order, you agree to be bound by these Terms & Conditions, our Return Policy, and applicable Bangladeshi e-commerce regulations. We reserve the right to update these terms as services evolve.',
    },
    {
      id: 'sec-2',
      position: 2,
      titleBn: '২. পণ্যের বিবরণ, স্টক ও মূল্য নির্ধারণ',
      titleEn: '2. Product Information, Stock & Pricing',
      bodyBn:
        'সকল পণ্যের মূল্য বাংলাদেশী টাকায় (৳ BDT) প্রদর্শিত হয়। আমরা পণ্যের সঠিক ছবি ও বিবরণ প্রদানে সচেষ্ট থাকি; তবে ডিসপ্লের পার্থক্যের কারণে রঙে সামান্য ভিন্নতা থাকতে পারে। কোনো পণ্য স্টক শেষ হয়ে গেলে অর্ডার নিশ্চিত হওয়ার পূর্বেই গ্রাহককে জানানো হয়।',
      bodyEn:
        'All prices are listed in Bangladeshi Taka (৳ BDT). While we strive for accurate product photography and specifications, minor color variations may occur due to screen calibration. If an item goes out of stock unexpectedly, you will be notified promptly before dispatch.',
    },
    {
      id: 'sec-3',
      position: 3,
      titleBn: '৩. অর্ডার নিশ্চিতকরণ ও পেমেন্ট নীতিমালা',
      titleEn: '3. Orders & Payment Policy',
      bodyBn:
        'গ্রাহক ক্যাশ অন ডেলিভারি (COD) অথবা অনুমোদিত অনলাইন পেমেন্ট গেটওয়ে (bKash, Nagad, Rocket, Bangla QR, SSLCommerz) ব্যবহার করে পেমেন্ট করতে পারবেন। অনলাইন পেমেন্টের ক্ষেত্রে লেনদেন ভেরিফাই হওয়ার পর অর্ডার প্রসেসিং শুরু হয়।',
      bodyEn:
        'Customers may pay via Cash on Delivery (COD) or verified digital payment gateways (bKash, Nagad, Rocket, Bangla QR, SSLCommerz). Digital payments undergo automated verification prior to dispatch.',
    },
    {
      id: 'sec-4',
      position: 4,
      titleBn: '৪. সারা দেশে ডেলিভারি ও শিপিং',
      titleEn: '4. Nationwide Shipping & Delivery',
      bodyBn:
        'চেকআউটের সময় নির্বাচিত জেলা অনুযায়ী নির্ধারিত ডেলিভারি চার্জ প্রযোজ্য হবে। ঢাকা সিটিতে ২৪–৪৮ ঘণ্টা এবং ঢাকার বাইরে ৪৮–৭২ ঘণ্টার মধ্যে কুরিয়ার পার্টনারের মাধ্যমে পার্সেল পৌঁছে দেওয়া হয়। প্রাকৃতিক দুর্যোগ বা অনিবার্য কারণে সময় কিছুটা পরিবর্তিত হতে পারে।',
      bodyEn:
        'Delivery charges are calculated automatically based on your selected district at checkout. Standard delivery takes 24–48 hours inside Dhaka City and 48–72 hours nationwide via our verified courier partners, subject to unforeseen weather or transit conditions.',
    },
    {
      id: 'sec-5',
      position: 5,
      titleBn: '৫. ৭ দিনের রিটার্ন, এক্সচেঞ্জ ও রিফান্ড নীতি',
      titleEn: '5. 7-Day Return, Exchange & Refund Policy',
      bodyBn:
        'ত্রুটিপূর্ণ, ক্ষতিগ্রস্ত বা ভুল পণ্য ডেলিভারি হলে রিসিভ করার ৭ দিনের মধ্যে আমাদের হেল্পলাইনে যোগাযোগ করে রিটার্ন বা এক্সচেঞ্জ করতে পারবেন। পণ্য অব্যবহৃত ও মূল ট্যাগসহ থাকতে হবে। রিফান্ড অনুমোদিত হলে ৩ থেকে ৫ কর্মদিবসের মধ্যে আপনার পেমেন্ট মাধ্যমে টাকা ফেরত দেওয়া হবে।',
      bodyEn:
        'If you receive a defective, damaged, or incorrect product, contact our helpline within 7 days of delivery for a free exchange or return. Items must remain unused with original packaging and tags intact. Approved refunds are processed within 3–5 business days to the original payment method.',
    },
    {
      id: 'sec-6',
      position: 6,
      titleBn: '৬. গ্রাহকের তথ্য সুরক্ষা ও অ্যাকাউন্ট নিরাপত্তা',
      titleEn: '6. Privacy & Account Security',
      bodyBn:
        'অর্ডার ডেলিভারি ও কাস্টমার সাপোর্টের প্রয়োজনে সংগৃহীত আপনার নাম, ঠিকানা, ফোন ও ইমেইল সর্বোচ্চ গোপনীয়তার সাথে সংরক্ষিত থাকে। তৃতীয় পক্ষের সাথে কোনো ধরনের বাণিজ্যিক উদ্দেশ্যে গ্রাহকের ব্যক্তিগত তথ্য শেয়ার করা হয় না।',
      bodyEn:
        'Your name, contact phone, email, and delivery address are collected solely for order fulfillment, courier coordination, and invoice generation. We never sell or share customer personal data with unauthorized third parties.',
    },
  ],
};

/**
 * Sorts FAQ items ascending by `position` then `id`.
 */
export function sortFaqItems<T extends { position?: number | null; id?: number | null }>(
  items: T[]
): T[] {
  return [...items].sort((a, b) => {
    const posDiff = Number(a.position ?? 999) - Number(b.position ?? 999);
    if (posDiff !== 0) return posDiff;
    return Number(a.id ?? 0) - Number(b.id ?? 0);
  });
}

/**
 * Returns only active FAQ items in sorted display order.
 */
export function filterActiveFaqs(items: FaqItem[]): FaqItem[] {
  return sortFaqItems(items.filter(item => item.isActive !== false));
}

/**
 * Extracts unique non-empty category labels for the given language from FAQ items.
 */
export function getFaqCategories(items: FaqItem[], lang: Language): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of sortFaqItems(items)) {
    const label = (lang === 'bn' ? item.categoryBn || item.categoryEn : item.categoryEn || item.categoryBn).trim();
    if (label && !seen.has(label.toLowerCase())) {
      seen.add(label.toLowerCase());
      result.push(label);
    }
  }
  return result;
}

/**
 * Filters active FAQs by search text (BN/EN question, answer, category) and category chip.
 */
export function filterFaqsBySearchAndCategory(
  items: FaqItem[],
  query: string,
  selectedCategory: string,
  lang: Language
): FaqItem[] {
  const active = filterActiveFaqs(items);
  const q = (query || '').trim().toLowerCase();
  const cat = (selectedCategory || '').trim().toLowerCase();

  return active.filter(item => {
    if (cat && cat !== 'all') {
      const itemCat = (lang === 'bn' ? item.categoryBn || item.categoryEn : item.categoryEn || item.categoryBn)
        .trim()
        .toLowerCase();
      if (itemCat !== cat) return false;
    }

    if (!q) return true;
    return (
      item.questionBn.toLowerCase().includes(q) ||
      item.questionEn.toLowerCase().includes(q) ||
      item.answerBn.toLowerCase().includes(q) ||
      item.answerEn.toLowerCase().includes(q) ||
      (item.categoryBn || '').toLowerCase().includes(q) ||
      (item.categoryEn || '').toLowerCase().includes(q)
    );
  });
}

/**
 * Normalizes and sorts Terms & Conditions sections deterministically.
 */
export function normalizeTermsSections(rawSections: unknown): LegalPageSection[] {
  if (!Array.isArray(rawSections)) return [];
  const normalized: LegalPageSection[] = [];
  rawSections.forEach((entry: any, idx: number) => {
    if (!entry || typeof entry !== 'object') return;
    const titleBn = String(entry.titleBn ?? '').trim();
    const titleEn = String(entry.titleEn ?? '').trim();
    const bodyBn = String(entry.bodyBn ?? '').trim();
    const bodyEn = String(entry.bodyEn ?? '').trim();
    if (!titleBn && !titleEn && !bodyBn && !bodyEn) return;

    const posNum = Number(entry.position);
    normalized.push({
      id: String(entry.id || `sec-${idx + 1}`).trim(),
      titleBn: titleBn || titleEn || `ধারা ${idx + 1}`,
      titleEn: titleEn || titleBn || `Section ${idx + 1}`,
      bodyBn: bodyBn || bodyEn,
      bodyEn: bodyEn || bodyBn,
      position: Number.isFinite(posNum) && posNum > 0 ? Math.round(posNum) : idx + 1,
    });
  });

  return normalized.sort((a, b) => a.position - b.position);
}

/**
 * Validates and sanitizes an FAQ create/update payload before DB persistence.
 */
export function sanitizeFaqPayload(
  raw: Record<string, any>,
  mode: 'create' | 'update'
): { ok: true; data: Record<string, any> } | { ok: false; error: string } {
  const data: Record<string, any> = {};

  if (mode === 'create' || raw.questionBn !== undefined || raw.questionEn !== undefined) {
    const qBn = String(raw.questionBn ?? '').trim();
    const qEn = String(raw.questionEn ?? '').trim();
    if (!qBn && !qEn) {
      return { ok: false, error: 'Question (Bengali or English) is required' };
    }
    data.questionBn = qBn || qEn;
    data.questionEn = qEn || qBn;
  }

  if (mode === 'create' || raw.answerBn !== undefined || raw.answerEn !== undefined) {
    const aBn = String(raw.answerBn ?? '').trim();
    const aEn = String(raw.answerEn ?? '').trim();
    if (!aBn && !aEn) {
      return { ok: false, error: 'Answer (Bengali or English) is required' };
    }
    data.answerBn = aBn || aEn;
    data.answerEn = aEn || aBn;
  }

  if (mode === 'create' || raw.categoryBn !== undefined || raw.categoryEn !== undefined) {
    const cBn = String(raw.categoryBn ?? '').trim();
    const cEn = String(raw.categoryEn ?? '').trim();
    data.categoryBn = cBn || cEn || 'সাধারণ';
    data.categoryEn = cEn || cBn || 'General';
  }

  if (raw.isActive !== undefined) {
    data.isActive = Boolean(raw.isActive);
  } else if (mode === 'create') {
    data.isActive = true;
  }

  if (raw.position !== undefined && raw.position !== null && raw.position !== '') {
    const pos = Number(raw.position);
    data.position = Number.isFinite(pos) ? Math.max(1, Math.round(pos)) : 1;
  } else if (mode === 'create') {
    data.position = 1;
  }

  return { ok: true, data };
}

/**
 * Validates and sanitizes a Legal Page (Terms & Conditions) update payload.
 */
export function sanitizeLegalPagePayload(
  raw: Record<string, any>
): { ok: true; data: Record<string, any> } | { ok: false; error: string } {
  const titleBn = String(raw.titleBn ?? '').trim();
  const titleEn = String(raw.titleEn ?? '').trim();
  if (!titleBn && !titleEn) {
    return { ok: false, error: 'Page title (Bengali or English) is required' };
  }

  const subtitleBn = String(raw.subtitleBn ?? '').trim();
  const subtitleEn = String(raw.subtitleEn ?? '').trim();
  const lastUpdatedTextBn = String(raw.lastUpdatedTextBn ?? '').trim();
  const lastUpdatedTextEn = String(raw.lastUpdatedTextEn ?? '').trim();

  const sections = normalizeTermsSections(raw.sections);
  if (sections.length === 0) {
    return { ok: false, error: 'At least one section is required for Terms & Conditions' };
  }

  return {
    ok: true,
    data: {
      titleBn: titleBn || titleEn,
      titleEn: titleEn || titleBn,
      subtitleBn: subtitleBn || subtitleEn,
      subtitleEn: subtitleEn || subtitleBn,
      lastUpdatedTextBn: lastUpdatedTextBn || lastUpdatedTextEn || 'সর্বশেষ হালনাগাদ: ২০২৬',
      lastUpdatedTextEn: lastUpdatedTextEn || lastUpdatedTextBn || 'Last Updated: 2026',
      sections: sections.map((s, idx) => ({ ...s, position: idx + 1 })),
      isActive: raw.isActive !== undefined ? Boolean(raw.isActive) : true,
    },
  };
}
