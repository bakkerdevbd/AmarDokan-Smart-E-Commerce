import { Language, Order, UserProfile } from '../types/ecommerce';

const COLOR_DICTIONARY: Record<string, { bn: string; en: string }> = {
  'black': { bn: 'কালো', en: 'Black' },
  'white': { bn: 'সাদা', en: 'White' },
  'navy': { bn: 'নেভি ব্লু', en: 'Navy Blue' },
  'navy blue': { bn: 'নেভি ব্লু', en: 'Navy Blue' },
  'red': { bn: 'লাল', en: 'Red' },
  'green': { bn: 'সবুজ', en: 'Green' },
  'blue': { bn: 'নীল', en: 'Blue' },
  'grey': { bn: 'ধূসর', en: 'Grey' },
  'gray': { bn: 'ধূসর', en: 'Gray' },
  'yellow': { bn: 'হলুদ', en: 'Yellow' },
  'olive': { bn: 'জলপাই', en: 'Olive' },
  'maroon': { bn: 'মেরুন', en: 'Maroon' },
  'indigo': { bn: 'ইন্ডিগো', en: 'Indigo' },
  'brown': { bn: 'বাদামী', en: 'Brown' },
  'beige': { bn: 'বেইজ', en: 'Beige' },
  'silver': { bn: 'সিলভার', en: 'Silver' },
  'gold': { bn: 'সোনালী', en: 'Gold' },
  'pink': { bn: 'গোলাপি', en: 'Pink' },
  'purple': { bn: 'বেগুনি', en: 'Purple' },
  'orange': { bn: 'কমলা', en: 'Orange' },
  'কালো': { bn: 'কালো', en: 'Black' },
  'সাদা': { bn: 'সাদা', en: 'White' },
  'নেভি ব্লু': { bn: 'নেভি ব্লু', en: 'Navy Blue' },
  'লাল': { bn: 'লাল', en: 'Red' },
  'সবুজ': { bn: 'সবুজ', en: 'Green' },
  'নীল': { bn: 'নীল', en: 'Blue' },
  'ধূসর': { bn: 'ধূসর', en: 'Grey' },
  'হলুদ': { bn: 'হলুদ', en: 'Yellow' },
  'জলপাই': { bn: 'জলপাই', en: 'Olive' },
  'মেরুন': { bn: 'মেরুন', en: 'Maroon' },
  'বাদামী': { bn: 'বাদামী', en: 'Brown' },
};

const SIZE_DICTIONARY: Record<string, { bn: string; en: string }> = {
  'free size': { bn: 'ফ্রি সাইজ', en: 'Free Size' },
  'standard': { bn: 'স্ট্যান্ডার্ড', en: 'Standard' },
  'small': { bn: 'ছোট (S)', en: 'Small (S)' },
  'medium': { bn: 'মাঝারি (M)', en: 'Medium (M)' },
  'large': { bn: 'বড় (L)', en: 'Large (L)' },
};

/**
 * Translates bilingual parenthetical strings like "কালো (Black)" or dictionary keys
 * into the active UI language ('bn' | 'en').
 */
export function translateVariantValue(value: string | undefined, lang: Language, type: 'color' | 'size' = 'color'): string {
  if (!value) return '';
  const trimmed = value.trim();

  // Check "BN (EN)" format
  const parenMatch = trimmed.match(/^([^(]+)\(([^)]+)\)$/);
  if (parenMatch) {
    const first = parenMatch[1].trim();
    const second = parenMatch[2].trim();
    return lang === 'bn' ? first : second;
  }

  const lower = trimmed.toLowerCase();
  if (type === 'color' && COLOR_DICTIONARY[lower]) {
    return COLOR_DICTIONARY[lower][lang];
  }
  if (type === 'size' && SIZE_DICTIONARY[lower]) {
    return SIZE_DICTIONARY[lower][lang];
  }
  return trimmed;
}

export const FALLBACK_PRODUCT_IMAGE =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="400" height="400"><rect width="400" height="400" fill="#f1f5f9"/><g fill="none" stroke="#94a3b8" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"><path d="M130 140h140l18 170H112z"/><path d="M162 140a38 38 0 0 1 76 0"/></g><text x="200" y="355" text-anchor="middle" font-family="sans-serif" font-size="18" font-weight="600" fill="#64748b">AmarDokan</text></svg>`
  );

export function handleProductImageError(e: { currentTarget: HTMLImageElement }) {
  const img = e.currentTarget;
  if (img.dataset.fallbackApplied === '1') return;
  img.dataset.fallbackApplied = '1';
  img.src = FALLBACK_PRODUCT_IMAGE;
}

export function translateOrderStatus(status: string, lang: Language): string {
  const map: Record<string, { bn: string; en: string }> = {
    pending: { bn: 'অপেক্ষমান', en: 'Pending' },
    confirmed: { bn: 'নিশ্চিত', en: 'Confirmed' },
    processing: { bn: 'প্রক্রিয়াধীন', en: 'Processing' },
    shipped: { bn: 'ডেলিভারির পথে', en: 'Shipped' },
    delivered: { bn: 'ডেলিভার্ড', en: 'Delivered' },
    cancelled: { bn: 'বাতিল', en: 'Cancelled' },
  };
  const key = (status || '').toLowerCase();
  return map[key] ? map[key][lang] : status;
}

/**
 * Filters visible orders for the OrdersTrackingView according to user role,
 * manual search query, and session order IDs for guests.
 */
export function filterOrdersForUser(params: {
  orders: Order[];
  user: UserProfile | null;
  searchQuery: string;
  adminViewScope?: 'my' | 'all';
  sessionOrderNumbers?: string[];
}): Order[] {
  const { orders, user, searchQuery, adminViewScope = 'all', sessionOrderNumbers = [] } = params;
  const q = searchQuery.toLowerCase().trim();

  return orders.filter(ord => {
    if (q) {
      const matchNumber = ord.orderNumber.toLowerCase().includes(q);
      const matchPhone = ord.customerPhone.toLowerCase().includes(q);
      const matchEmail = (ord.customerEmail || '').toLowerCase().includes(q);
      return matchNumber || matchPhone || matchEmail;
    }

    if (user && user.role !== 'admin') {
      const emailMatch = Boolean(user.email && ord.customerEmail && ord.customerEmail.toLowerCase() === user.email.toLowerCase());
      const phoneMatch = Boolean(user.phone && ord.customerPhone && ord.customerPhone === user.phone);
      return emailMatch || phoneMatch;
    }

    if (user && user.role === 'admin') {
      if (adminViewScope === 'my') {
        const emailMatch = Boolean(user.email && ord.customerEmail && ord.customerEmail.toLowerCase() === user.email.toLowerCase());
        const phoneMatch = Boolean(user.phone && ord.customerPhone && ord.customerPhone === user.phone);
        return emailMatch || phoneMatch;
      }
      return true;
    }

    // Guest with no search: only show orders placed in this browser session
    return sessionOrderNumbers.includes(ord.orderNumber);
  });
}

export type AppView =
  | 'store'
  | 'admin'
  | 'cart'
  | 'checkout'
  | 'product-detail'
  | 'orders'
  | 'order-success'
  | 'wishlist'
  | 'payment-gateway'
  | 'faq'
  | 'terms';

export function resolveViewFromUrl(hashRaw: string, pathnameRaw: string): AppView {
  const hash = (hashRaw || '').replace('#', '').trim().toLowerCase();
  const path = (pathnameRaw || '').trim().toLowerCase();
  if (hash === 'admin' || path === '/admin' || path.startsWith('/admin/')) return 'admin';
  if (hash === 'orders' || path === '/orders') return 'orders';
  if (hash === 'cart' || path === '/cart') return 'cart';
  if (hash === 'checkout' || path === '/checkout') return 'checkout';
  if (hash === 'wishlist' || path === '/wishlist') return 'wishlist';
  if (hash === 'faq' || path === '/faq') return 'faq';
  if (
    hash === 'terms' ||
    hash === 'terms-and-conditions' ||
    path === '/terms' ||
    path === '/terms-and-conditions'
  ) {
    return 'terms';
  }
  if (hash === 'product-detail') return 'product-detail';
  if (hash === 'order-success') return 'order-success';
  if (hash === 'payment-gateway') return 'payment-gateway';
  return 'store';
}

export function resolveStorefrontContainerClass(layoutMode?: 'container' | 'full'): string {
  return layoutMode === 'full' ? 'max-w-full' : 'max-w-[1440px]';
}

export function resolveVariantGroupLabel(
  customLabel: { bn?: string; en?: string } | undefined,
  fallbackBn: string,
  fallbackEn: string,
  lang: Language
): string {
  const bn = customLabel?.bn?.trim();
  const en = customLabel?.en?.trim();
  if (lang === 'bn') {
    return bn || en || fallbackBn;
  }
  return en || bn || fallbackEn;
}

