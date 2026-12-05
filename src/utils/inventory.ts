import { Language } from '../types/ecommerce';

/**
 * Resolves the storefront/admin UI language with English ('en') as the default
 * unless the user explicitly persisted Bengali ('bn').
 */
export function resolveDefaultLanguage(savedLang?: string | null): Language {
  return savedLang === 'bn' ? 'bn' : 'en';
}

export interface VariantLike {
  id?: string | number;
  color?: string;
  size?: string;
  stock?: number;
  [key: string]: any;
}

export interface OrderItemStockInput {
  quantity?: number;
  selectedColor?: string;
  selectedSize?: string;
  selectedVariant?: { id?: string | number } | null;
}

/**
 * Computes updated product total stock, cumulative salesCount, and updated variant stocks
 * after an order line item is completed/confirmed.
 */
export function deductVariantAndProductStock<TVariant extends VariantLike>(params: {
  currentStock: number;
  currentSalesCount: number;
  variants?: TVariant[] | null;
  item: OrderItemStockInput;
}): {
  stock: number;
  salesCount: number;
  variants: TVariant[] | null | undefined;
} {
  const qty = Math.max(1, Number(params.item.quantity) || 1);
  const currentStock = Math.max(0, Number(params.currentStock) || 0);
  const currentSalesCount = Math.max(0, Number(params.currentSalesCount) || 0);
  const newSales = currentSalesCount + qty;

  const normalize = (val?: string) => (val || '').trim().toLowerCase();
  const targetColor = normalize(params.item.selectedColor);
  const targetSize = normalize(params.item.selectedSize);

  let updatedVariants = params.variants;
  let variantMatched = false;
  let prevVariantsSum = 0;

  if (Array.isArray(params.variants) && params.variants.length > 0) {
    prevVariantsSum = params.variants.reduce((sum, v) => sum + Math.max(0, Number(v.stock) || 0), 0);

    updatedVariants = params.variants.map((v) => {
      const matchById = Boolean(
        params.item.selectedVariant?.id !== undefined &&
          params.item.selectedVariant?.id !== null &&
          String(v.id) === String(params.item.selectedVariant.id)
      );

      const vColor = normalize(v.color);
      const vSize = normalize(v.size);
      const hasVariantSpecifier = Boolean(targetColor || targetSize);
      const matchByColorAndSize =
        hasVariantSpecifier &&
        (!targetColor || vColor === targetColor) &&
        (!targetSize || vSize === targetSize);

      if (!variantMatched && (matchById || matchByColorAndSize)) {
        variantMatched = true;
        return {
          ...v,
          stock: Math.max(0, (Number(v.stock) || 0) - qty),
        };
      }
      return v;
    });
  }

  let newStock = Math.max(0, currentStock - qty);
  if (variantMatched && Array.isArray(updatedVariants) && updatedVariants.length > 0) {
    const nextVariantsSum = updatedVariants.reduce((sum, v) => sum + Math.max(0, Number(v.stock) || 0), 0);
    if (prevVariantsSum === currentStock) {
      newStock = nextVariantsSum;
    }
  }

  return {
    stock: newStock,
    salesCount: newSales,
    variants: updatedVariants,
  };
}

export interface SortableCategoryLike {
  id: string;
  slug: string;
  position?: number;
}

export interface SortableProductLike {
  id: string;
  category: string;
  position?: number;
}

/**
 * Sorts categories ascending by admin-defined position, preserving relative order on ties.
 */
export function sortCategoriesByPosition<T extends SortableCategoryLike>(categories: T[]): T[] {
  return categories
    .map((cat, index) => ({ cat, index }))
    .sort((a, b) => {
      const posA = Number(a.cat.position ?? 0);
      const posB = Number(b.cat.position ?? 0);
      if (posA !== posB) return posA - posB;
      return a.index - b.index;
    })
    .map(entry => entry.cat);
}

/**
 * Sorts products within a specific category by their admin-defined position ascending.
 */
export function sortProductsWithinCategory<T extends SortableProductLike>(
  products: T[],
  categorySlug: string
): T[] {
  const target = String(categorySlug || '').trim().toLowerCase();
  return products
    .filter(p => String(p.category || '').trim().toLowerCase() === target)
    .map((prod, index) => ({ prod, index }))
    .sort((a, b) => {
      const posA = Number(a.prod.position ?? 0);
      const posB = Number(b.prod.position ?? 0);
      if (posA !== posB) return posA - posB;
      return a.index - b.index;
    })
    .map(entry => entry.prod);
}

/**
 * Sorts all active products globally by:
 * 1) Category position order (as sorted in Admin), then
 * 2) Product position within that category.
 */
export function sortProductsByCategoryAndPosition<
  TProd extends SortableProductLike,
  TCat extends SortableCategoryLike
>(products: TProd[], categories: TCat[]): TProd[] {
  const sortedCategories = sortCategoriesByPosition(categories);
  const categoryRank = new Map<string, number>();
  sortedCategories.forEach((cat, idx) => {
    categoryRank.set(String(cat.slug || cat.id).trim().toLowerCase(), idx);
  });

  return products
    .map((prod, index) => ({ prod, index }))
    .sort((a, b) => {
      const keyA = String(a.prod.category || '').trim().toLowerCase();
      const keyB = String(b.prod.category || '').trim().toLowerCase();
      const rankA = categoryRank.has(keyA) ? categoryRank.get(keyA)! : Number.MAX_SAFE_INTEGER;
      const rankB = categoryRank.has(keyB) ? categoryRank.get(keyB)! : Number.MAX_SAFE_INTEGER;
      if (rankA !== rankB) return rankA - rankB;

      const posA = Number(a.prod.position ?? 0);
      const posB = Number(b.prod.position ?? 0);
      if (posA !== posB) return posA - posB;

      return a.index - b.index;
    })
    .map(entry => entry.prod);
}

export interface SortableGatewayLike {
  id: number;
  position?: number;
}

/**
 * Sorts payment gateways ascending by admin-defined position, then id.
 */
export function sortPaymentGatewaysByPosition<T extends SortableGatewayLike>(gateways: T[]): T[] {
  return gateways
    .map((gw, index) => ({ gw, index }))
    .sort((a, b) => {
      const posA = Number(a.gw.position ?? 0);
      const posB = Number(b.gw.position ?? 0);
      if (posA !== posB) return posA - posB;
      if (a.gw.id !== b.gw.id) return Number(a.gw.id) - Number(b.gw.id);
      return a.index - b.index;
    })
    .map(entry => entry.gw);
}

export interface DeliveryDistrictLike {
  id?: number;
  nameBn: string;
  nameEn: string;
  deliveryCharge: number;
  isActive?: boolean;
  position?: number;
}

/**
 * Sorts delivery districts ascending by admin-defined position, then id.
 */
export function sortDistrictsByPosition<T extends DeliveryDistrictLike>(districts: T[]): T[] {
  return districts
    .map((dist, index) => ({ dist, index }))
    .sort((a, b) => {
      const posA = Number(a.dist.position ?? 0);
      const posB = Number(b.dist.position ?? 0);
      if (posA !== posB) return posA - posB;
      const idA = Number(a.dist.id ?? 0);
      const idB = Number(b.dist.id ?? 0);
      if (idA !== idB) return idA - idB;
      return a.index - b.index;
    })
    .map(entry => entry.dist);
}

/**
 * Formats a district record into a bilingual select option value matching order snapshots.
 */
export function formatDistrictOptionValue(district: { nameBn: string; nameEn: string }): string {
  const bn = String(district.nameBn || '').trim();
  const en = String(district.nameEn || '').trim();
  if (bn && en && bn !== en) return `${bn} (${en})`;
  return bn || en;
}

/**
 * Resolves shipping charge from admin-managed districts list with safe fallback for legacy orders.
 */
export function resolveDistrictShippingFee(
  selectedDistrict: string,
  districts: DeliveryDistrictLike[] = []
): number {
  const target = String(selectedDistrict || '').trim().toLowerCase();
  if (target && Array.isArray(districts) && districts.length > 0) {
    const exact = districts.find(d => {
      const formatted = formatDistrictOptionValue(d).toLowerCase();
      const bn = String(d.nameBn || '').trim().toLowerCase();
      const en = String(d.nameEn || '').trim().toLowerCase();
      return target === formatted || target === bn || target === en;
    });
    if (exact) return Math.max(0, Number(exact.deliveryCharge) || 0);

    const fuzzy = districts.find(d => {
      const bn = String(d.nameBn || '').trim().toLowerCase();
      const en = String(d.nameEn || '').trim().toLowerCase();
      return (bn && (target.includes(bn) || bn.includes(target))) || (en && (target.includes(en) || en.includes(target)));
    });
    if (fuzzy) return Math.max(0, Number(fuzzy.deliveryCharge) || 0);
  }

  const isDhaka = target.includes('dhaka') || target.includes('ঢাকা');
  return isDhaka ? 60 : 120;
}

export interface SocialLoginSettingsLike {
  isSocialLoginEnabled?: boolean;
  isGoogleLoginEnabled?: boolean;
  isFacebookLoginEnabled?: boolean;
  isAppleLoginEnabled?: boolean;
}

/**
 * Computes effective customer social login visibility flags from admin store settings.
 */
export function getEnabledSocialProviders(settings?: SocialLoginSettingsLike | null): {
  anyEnabled: boolean;
  google: boolean;
  facebook: boolean;
  apple: boolean;
} {
  const master = settings?.isSocialLoginEnabled !== false;
  const google = master && settings?.isGoogleLoginEnabled !== false;
  const facebook = master && settings?.isFacebookLoginEnabled !== false;
  const apple = master && settings?.isAppleLoginEnabled !== false;
  return {
    anyEnabled: master && (google || facebook || apple),
    google,
    facebook,
    apple,
  };
}

/**
 * Normalizes a candidate entity identifier, returning '' for nullish or invalid sentinel strings
 * ('undefined', 'null', 'nan', whitespace-only).
 */
export function sanitizeEntityId(raw: unknown): string {
  if (raw === undefined || raw === null) return '';
  const trimmed = String(raw).trim();
  if (!trimmed) return '';
  const lower = trimmed.toLowerCase();
  if (lower === 'undefined' || lower === 'null' || lower === 'nan') return '';
  return trimmed;
}

/**
 * Resolves a non-empty string key for a React list item from candidate identifiers,
 * falling back deterministically to `${prefix}-idx-${index}`.
 */
export function getUniqueListKey(
  index: number,
  prefix: string,
  ...candidateKeys: unknown[]
): string {
  for (const candidate of candidateKeys) {
    const clean = sanitizeEntityId(candidate);
    if (clean) return clean;
  }
  return `${prefix}-idx-${index}`;
}

/**
 * Maps an array into `{ item, key, index }` entries guaranteed to have unique, non-nullish keys
 * within a single render pass even if items contain missing or duplicate IDs.
 */
export function assignUniqueListKeys<T>(
  items: readonly T[],
  prefix: string,
  getCandidateKeys: (item: T) => unknown[]
): Array<{ item: T; key: string; index: number }> {
  if (!Array.isArray(items)) return [];
  const seen = new Map<string, number>();

  return items.map((item, index) => {
    const base = getUniqueListKey(index, prefix, ...(item ? getCandidateKeys(item) : []));
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    const key = count === 0 ? base : `${base}__dup_${count}`;
    return { item, key, index };
  });
}

/**
 * Deduplicates an array of entities by a normalized key while keeping first occurrence order.
 * Items without a valid key are preserved cleanly without collapsing onto a shared `'undefined'` key.
 */
export function dedupeByKey<T>(
  items: readonly T[],
  getKey: (item: T) => unknown
): T[] {
  if (!Array.isArray(items)) return [];
  const seen = new Set<string>();
  const result: T[] = [];

  for (const item of items) {
    if (!item || typeof item !== 'object') continue;
    const key = sanitizeEntityId(getKey(item));
    if (key) {
      if (seen.has(key)) continue;
      seen.add(key);
    }
    result.push(item);
  }
  return result;
}

/**
 * Builds a clean, non-empty URL slug for a category, falling back cleanly when inputs are non-ASCII.
 */
export function buildCategorySlug(slug?: string, nameEn?: string, nameBn?: string): string {
  const fromSlug = String(slug || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (fromSlug) return fromSlug;

  const fromEn = String(nameEn || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (fromEn) return fromEn;

  const fromBn = String(nameBn || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (fromBn) return fromBn;

  return `cat-${Date.now()}`;
}
