import {
  CouponConfig,
  CouponDiscountType,
  Language,
  OfferPopupConfig,
  StoreSettings,
} from '../types/ecommerce';

export function normalizeCouponCode(raw: unknown): string {
  return String(raw || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '');
}

export function generateRandomCouponCode(prefix = 'SAVE'): string {
  const cleanPrefix = normalizeCouponCode(prefix).slice(0, 6) || 'SAVE';
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${cleanPrefix}${suffix}`;
}

export function isValidOfferImageUrl(raw: unknown): boolean {
  const val = String(raw || '').trim();
  if (!val) return false;
  const lower = val.toLowerCase();
  if (lower.startsWith('javascript:') || lower.startsWith('vbscript:')) return false;
  if (val.startsWith('/')) return true;
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[a-z0-9+/=]+$/i.test(val)) return true;
  try {
    const parsed = new URL(val);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function isValidOfferActionUrl(raw: unknown): boolean {
  const val = String(raw || '').trim();
  if (!val) return true;
  const lower = val.toLowerCase();
  if (lower.startsWith('javascript:') || lower.startsWith('data:') || lower.startsWith('vbscript:')) {
    return false;
  }
  if (
    val.startsWith('#') ||
    val.startsWith('/') ||
    val.startsWith('category:') ||
    val.startsWith('product:')
  ) {
    return true;
  }
  try {
    const parsed = new URL(val);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function parseOptionalDate(raw: unknown): Date | null {
  if (!raw) return null;
  const dt = raw instanceof Date ? raw : new Date(String(raw));
  return Number.isNaN(dt.getTime()) ? null : dt;
}

function parseOptionalPositiveInt(raw: unknown): number | null {
  if (raw === undefined || raw === null || raw === '') return null;
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.round(n);
}

function sanitizeStringList(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return Array.from(
    new Set(
      raw
        .map(v => String(v || '').trim())
        .filter(Boolean)
    )
  );
}

export function sanitizeCouponPayload(
  raw: Record<string, any>
): { ok: true; data: Record<string, any> } | { ok: false; error: string } {
  const code = normalizeCouponCode(raw.code);
  if (!code || code.length < 2) {
    return { ok: false, error: 'Coupon code must be at least 2 alphanumeric characters.' };
  }

  const rawType = String(raw.discountType || 'percentage').trim().toLowerCase();
  const discountType: CouponDiscountType = (
    rawType === 'fixed' || rawType === 'free_shipping' ? rawType : 'percentage'
  );

  let discountValue = Math.max(0, Math.round(Number(raw.discountValue) || 0));
  if (discountType === 'percentage') {
    discountValue = Math.min(100, discountValue);
    if (discountValue <= 0) {
      return { ok: false, error: 'Percentage discount must be between 1 and 100.' };
    }
  } else if (discountType === 'fixed' && discountValue <= 0) {
    return { ok: false, error: 'Fixed discount amount must be greater than 0.' };
  }

  const startsAt = parseOptionalDate(raw.startsAt);
  const expiresAt = parseOptionalDate(raw.expiresAt);
  if (startsAt && expiresAt && expiresAt.getTime() < startsAt.getTime()) {
    return { ok: false, error: 'Expiry date must be after start date.' };
  }

  return {
    ok: true,
    data: {
      code,
      titleBn: String(raw.titleBn || '').trim(),
      titleEn: String(raw.titleEn || '').trim(),
      descriptionBn: String(raw.descriptionBn || '').trim(),
      descriptionEn: String(raw.descriptionEn || '').trim(),
      discountType,
      discountValue,
      maxDiscountAmount: discountType === 'percentage' ? parseOptionalPositiveInt(raw.maxDiscountAmount) : null,
      minOrderAmount: Math.max(0, Math.round(Number(raw.minOrderAmount) || 0)),
      usageLimit: parseOptionalPositiveInt(raw.usageLimit),
      perUserLimit: parseOptionalPositiveInt(raw.perUserLimit),
      firstOrderOnly: Boolean(raw.firstOrderOnly),
      applicableCategories: sanitizeStringList(raw.applicableCategories),
      applicableProductIds: sanitizeStringList(raw.applicableProductIds),
      allowedPaymentMethods: sanitizeStringList(raw.allowedPaymentMethods).map(s => s.toLowerCase()),
      startsAt,
      expiresAt,
      isPublic: raw.isPublic !== false,
      isActive: raw.isActive !== false,
      updatedAt: new Date(),
    },
  };
}

export interface CouponCartItemInput {
  productId: string;
  categoryId?: string;
  unitPrice: number;
  quantity: number;
}

export interface CouponEvaluationResult {
  valid: boolean;
  code: string;
  discountAmount: number;
  eligibleSubtotal: number;
  freeShipping: boolean;
  reason?: string;
  messageBn?: string;
  messageEn?: string;
  coupon?: Partial<CouponConfig>;
}

export function evaluateCouponDiscount(params: {
  coupon: Partial<CouponConfig> | null | undefined;
  items: CouponCartItemInput[];
  subtotal: number;
  shippingFee: number;
  paymentMethod?: string;
  customerPreviousOrderCount?: number;
  customerCouponUsageCount?: number;
  isCouponSystemEnabled?: boolean;
  now?: Date;
}): CouponEvaluationResult {
  const {
    coupon,
    items,
    subtotal,
    shippingFee,
    paymentMethod,
    customerPreviousOrderCount = 0,
    customerCouponUsageCount,
    isCouponSystemEnabled = true,
    now = new Date(),
  } = params;

  if (!isCouponSystemEnabled) {
    return {
      valid: false,
      code: '',
      discountAmount: 0,
      eligibleSubtotal: 0,
      freeShipping: false,
      reason: 'system_disabled',
      messageBn: 'কুপন সুবিধা বর্তমানে বন্ধ রয়েছে।',
      messageEn: 'Coupon promotions are currently disabled.',
    };
  }

  if (!coupon || !coupon.code) {
    return {
      valid: false,
      code: '',
      discountAmount: 0,
      eligibleSubtotal: 0,
      freeShipping: false,
      reason: 'not_found',
      messageBn: 'কুপন কোডটি সঠিক নয়।',
      messageEn: 'Invalid coupon code.',
    };
  }

  const code = normalizeCouponCode(coupon.code);
  if (coupon.isActive === false) {
    return {
      valid: false,
      code,
      discountAmount: 0,
      eligibleSubtotal: 0,
      freeShipping: false,
      reason: 'inactive',
      messageBn: 'এই কুপন কোডটি বর্তমানে নিষ্ক্রিয়।',
      messageEn: 'This coupon code is currently inactive.',
    };
  }

  const startsAt = parseOptionalDate(coupon.startsAt);
  if (startsAt && now.getTime() < startsAt.getTime()) {
    return {
      valid: false,
      code,
      discountAmount: 0,
      eligibleSubtotal: 0,
      freeShipping: false,
      reason: 'not_started',
      messageBn: 'এই কুপনটির মেয়াদ এখনো শুরু হয়নি।',
      messageEn: 'This coupon is not active yet.',
    };
  }

  const expiresAt = parseOptionalDate(coupon.expiresAt);
  if (expiresAt && now.getTime() > expiresAt.getTime()) {
    return {
      valid: false,
      code,
      discountAmount: 0,
      eligibleSubtotal: 0,
      freeShipping: false,
      reason: 'expired',
      messageBn: 'দুঃখিত, এই কুপনটির মেয়াদ শেষ হয়ে গেছে।',
      messageEn: 'This coupon code has expired.',
    };
  }

  const usageLimit = parseOptionalPositiveInt(coupon.usageLimit);
  const usedCount = Math.max(0, Number(coupon.usedCount) || 0);
  if (usageLimit && usedCount >= usageLimit) {
    return {
      valid: false,
      code,
      discountAmount: 0,
      eligibleSubtotal: 0,
      freeShipping: false,
      reason: 'usage_limit_reached',
      messageBn: 'এই কুপনটির সর্বোচ্চ ব্যবহারের সীমা পূর্ণ হয়েছে।',
      messageEn: 'This coupon has reached its maximum redemption limit.',
    };
  }

  if (coupon.firstOrderOnly && customerPreviousOrderCount > 0) {
    return {
      valid: false,
      code,
      discountAmount: 0,
      eligibleSubtotal: 0,
      freeShipping: false,
      reason: 'first_order_only',
      messageBn: 'এই কুপনটি শুধুমাত্র প্রথম অর্ডারের জন্য প্রযোজ্য।',
      messageEn: 'This coupon is valid for first-time orders only.',
    };
  }

  const perUserLimit = parseOptionalPositiveInt(coupon.perUserLimit);
  const couponRedemptions = customerCouponUsageCount ?? customerPreviousOrderCount;
  if (perUserLimit && couponRedemptions >= perUserLimit) {
    return {
      valid: false,
      code,
      discountAmount: 0,
      eligibleSubtotal: 0,
      freeShipping: false,
      reason: 'per_user_limit',
      messageBn: 'আপনি ইতিমধ্যে এই কুপনটির সর্বোচ্চ ব্যবহার করেছেন।',
      messageEn: 'You have reached the per-customer usage limit for this coupon.',
    };
  }

  const allowedPayments = sanitizeStringList(coupon.allowedPaymentMethods).map(p => p.toLowerCase());
  if (allowedPayments.length > 0 && paymentMethod) {
    if (!allowedPayments.includes(String(paymentMethod).trim().toLowerCase())) {
      return {
        valid: false,
        code,
        discountAmount: 0,
        eligibleSubtotal: 0,
        freeShipping: false,
        reason: 'payment_method_restricted',
        messageBn: 'নির্বাচিত পেমেন্ট মেথডের জন্য এই কুপন প্রযোজ্য নয়।',
        messageEn: 'This coupon is not valid for the selected payment method.',
      };
    }
  }

  const minOrderAmount = Math.max(0, Number(coupon.minOrderAmount) || 0);
  if (subtotal < minOrderAmount) {
    return {
      valid: false,
      code,
      discountAmount: 0,
      eligibleSubtotal: 0,
      freeShipping: false,
      reason: 'min_order_not_met',
      messageBn: `এই কুপন ব্যবহার করতে কমপক্ষে ৳${minOrderAmount.toLocaleString()} অর্ডার করতে হবে।`,
      messageEn: `Minimum order of ৳${minOrderAmount.toLocaleString()} required for this coupon.`,
    };
  }

  const allowedCats = sanitizeStringList(coupon.applicableCategories).map(c => c.toLowerCase());
  const allowedProds = sanitizeStringList(coupon.applicableProductIds);
  const hasScopeRestriction = allowedCats.length > 0 || allowedProds.length > 0;

  let eligibleSubtotal = subtotal;
  if (hasScopeRestriction) {
    eligibleSubtotal = items.reduce((sum, item) => {
      const catMatch =
        allowedCats.length > 0 &&
        Boolean(item.categoryId && allowedCats.includes(item.categoryId.trim().toLowerCase()));
      const prodMatch =
        allowedProds.length > 0 && allowedProds.includes(String(item.productId));
      if (catMatch || prodMatch) {
        return sum + Math.max(0, item.unitPrice) * Math.max(1, item.quantity);
      }
      return sum;
    }, 0);

    if (eligibleSubtotal <= 0) {
      return {
        valid: false,
        code,
        discountAmount: 0,
        eligibleSubtotal: 0,
        freeShipping: false,
        reason: 'item_not_eligible',
        messageBn: 'কার্টের পণ্যগুলো এই কুপনের আওতাভুক্ত নয়।',
        messageEn: 'No items in your cart qualify for this coupon.',
      };
    }
  }

  const discountType: CouponDiscountType =
    coupon.discountType === 'fixed' || coupon.discountType === 'free_shipping'
      ? coupon.discountType
      : 'percentage';
  const discountValue = Math.max(0, Number(coupon.discountValue) || 0);
  const maxCap = parseOptionalPositiveInt(coupon.maxDiscountAmount);

  let discountAmount = 0;
  let freeShipping = false;

  if (discountType === 'percentage') {
    let rawDiscount = Math.round((eligibleSubtotal * discountValue) / 100);
    if (maxCap !== null) {
      rawDiscount = Math.min(rawDiscount, maxCap);
    }
    discountAmount = Math.min(eligibleSubtotal, Math.max(0, rawDiscount));
  } else if (discountType === 'fixed') {
    discountAmount = Math.min(eligibleSubtotal, Math.max(0, discountValue));
  } else if (discountType === 'free_shipping') {
    freeShipping = true;
    discountAmount = Math.max(0, shippingFee);
  }

  return {
    valid: true,
    code,
    discountAmount,
    eligibleSubtotal,
    freeShipping,
    coupon,
    messageBn: freeShipping
      ? `কুপন ${code} সফলভাবে প্রয়োগ হয়েছে (ফ্রি ডেলিভারি)!`
      : `কুপন ${code} প্রয়োগ হয়েছে (৳${discountAmount.toLocaleString()} ছাড়)!`,
    messageEn: freeShipping
      ? `Coupon ${code} applied (Free Delivery)!`
      : `Coupon ${code} applied (৳${discountAmount.toLocaleString()} off)!`,
  };
}

export function sanitizeOfferPopupPayload(
  raw: Record<string, any>
): { ok: true; data: Record<string, any> } | { ok: false; error: string } {
  const imageUrl = String(raw.imageUrl || '').trim();
  if (imageUrl && !isValidOfferImageUrl(imageUrl)) {
    return { ok: false, error: 'Invalid offer popup image URL.' };
  }

  const titleBn = String(raw.titleBn || '').trim();
  const titleEn = String(raw.titleEn || '').trim();
  if (!titleBn && !titleEn && !imageUrl) {
    return { ok: false, error: 'Provide an offer title or upload an offer image.' };
  }

  const buttonUrl = String(raw.buttonUrl || '#store-sections').trim() || '#store-sections';
  if (!isValidOfferActionUrl(buttonUrl)) {
    return { ok: false, error: 'Invalid button target URL.' };
  }

  const startsAt = parseOptionalDate(raw.startsAt);
  const expiresAt = parseOptionalDate(raw.expiresAt);
  if (startsAt && expiresAt && expiresAt.getTime() < startsAt.getTime()) {
    return { ok: false, error: 'Offer expiry date must be after start date.' };
  }

  const delaySeconds = Math.min(60, Math.max(0, Math.round(Number(raw.delaySeconds) || 0)));
  const couponCode = normalizeCouponCode(raw.couponCode) || null;

  return {
    ok: true,
    data: {
      titleBn,
      titleEn,
      subtitleBn: String(raw.subtitleBn || '').trim(),
      subtitleEn: String(raw.subtitleEn || '').trim(),
      badgeBn: String(raw.badgeBn || '').trim(),
      badgeEn: String(raw.badgeEn || '').trim(),
      imageUrl,
      buttonTextBn: String(raw.buttonTextBn || 'অফারটি নিন').trim() || 'অফারটি নিন',
      buttonTextEn: String(raw.buttonTextEn || 'Get Offer').trim() || 'Get Offer',
      buttonUrl,
      couponCode,
      delaySeconds,
      showOncePerSession: raw.showOncePerSession !== false,
      startsAt,
      expiresAt,
      isActive: raw.isActive !== false,
      position: Math.max(1, Math.round(Number(raw.position) || 1)),
      updatedAt: new Date(),
    },
  };
}

export function isOfferPopupCurrentlyActive(
  offer: Partial<OfferPopupConfig> | null | undefined,
  now = new Date()
): boolean {
  if (!offer || !offer.isActive) return false;
  const startsAt = parseOptionalDate(offer.startsAt);
  if (startsAt && now.getTime() < startsAt.getTime()) return false;
  const expiresAt = parseOptionalDate(offer.expiresAt);
  if (expiresAt && now.getTime() > expiresAt.getTime()) return false;
  return true;
}

export function pickActiveOfferPopup(
  offers: OfferPopupConfig[],
  now = new Date()
): OfferPopupConfig | null {
  if (!Array.isArray(offers) || offers.length === 0) return null;
  const eligible = offers
    .filter(o => isOfferPopupCurrentlyActive(o, now))
    .sort((a, b) => Number(a.position ?? 1) - Number(b.position ?? 1) || Number(b.id) - Number(a.id));
  return eligible[0] || null;
}

export function resolveTrustBadgeConfig(
  settings: Partial<StoreSettings> | null | undefined,
  lang: Language
): {
  enabled: boolean;
  title: string;
  subtitle: string;
} {
  const enabled = settings?.isTrustBadgeEnabled !== false;
  const title =
    lang === 'bn'
      ? (settings?.trustBadgeTitleBn?.trim() || '১০০% নিরাপদ ও সুরক্ষিত চেকআউট গ্যারান্টি')
      : (settings?.trustBadgeTitleEn?.trim() || 'Guaranteed Safe Checkout');
  const subtitle =
    lang === 'bn'
      ? (settings?.trustBadgeSubtitleBn?.trim() || '২৫৬-বিট SSL এনক্রিপ্টেড পেমেন্ট · ১০০% জেনুইন পণ্য ও মানি-ব্যাক সুরক্ষা')
      : (settings?.trustBadgeSubtitleEn?.trim() || '256-Bit SSL Encrypted Payment · 100% Authentic Products & Buyer Protection');
  return { enabled, title, subtitle };
}
