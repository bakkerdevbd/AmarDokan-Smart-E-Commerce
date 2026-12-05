import {
  BulkDiscountConfig,
  BulkDiscountTier,
  BundleConfig,
  BundleItemEntry,
  Language,
  Product,
} from '../types/ecommerce';

export const DEFAULT_BUNDLE_CONFIG: BundleConfig = {
  enabled: false,
  items: [],
  fixedPrice: false,
  manualPrice: undefined,
  discountPercent: 0,
  discountAmount: undefined,
  allowCustomQuantity: true,
  useDefaultMin: false,
  eachMin: 1,
  eachMax: 10,
  allMin: 1,
  allMax: undefined,
  shippingFeeMode: 'whole_bundle',
  manageStock: false,
};

export const DEFAULT_BULK_DISCOUNT_CONFIG: BulkDiscountConfig = {
  enabled: false,
  titleBn: 'বাল্ক সেভিংস (বেশি কিনলে বেশি সাশ্রয়)',
  titleEn: 'Bulk Savings (Buy more save more)',
  tiers: [],
};

export function sanitizeBundleConfig(raw: any): BundleConfig | null {
  if (!raw || typeof raw !== 'object') return null;
  const rawItems = Array.isArray(raw.items) ? raw.items : [];
  const items: BundleItemEntry[] = rawItems
    .filter((it: any) => it && String(it.productId || '').trim() !== '')
    .map((it: any) => ({
      productId: String(it.productId).trim(),
      defaultQty: Math.max(1, Math.round(Number(it.defaultQty) || 1)),
      minQty: it.minQty !== undefined && it.minQty !== null && it.minQty !== ''
        ? Math.max(0, Math.round(Number(it.minQty)))
        : undefined,
      maxQty: it.maxQty !== undefined && it.maxQty !== null && it.maxQty !== ''
        ? Math.max(1, Math.round(Number(it.maxQty)))
        : undefined,
    }));

  const parseOptNum = (v: unknown) => {
    if (v === undefined || v === null || v === '') return undefined;
    const n = Number(v);
    return Number.isFinite(n) && n >= 0 ? Math.round(n) : undefined;
  };

  return {
    enabled: Boolean(raw.enabled),
    items,
    fixedPrice: Boolean(raw.fixedPrice),
    manualPrice: parseOptNum(raw.manualPrice),
    discountPercent: parseOptNum(raw.discountPercent),
    discountAmount: parseOptNum(raw.discountAmount),
    allowCustomQuantity: raw.allowCustomQuantity !== false,
    useDefaultMin: Boolean(raw.useDefaultMin),
    eachMin: parseOptNum(raw.eachMin),
    eachMax: parseOptNum(raw.eachMax),
    allMin: parseOptNum(raw.allMin),
    allMax: parseOptNum(raw.allMax),
    shippingFeeMode: raw.shippingFeeMode === 'per_item' ? 'per_item' : 'whole_bundle',
    manageStock: Boolean(raw.manageStock),
  };
}

export function sanitizeBulkDiscountConfig(raw: any): BulkDiscountConfig | null {
  if (!raw || typeof raw !== 'object') return null;
  const rawTiers = Array.isArray(raw.tiers) ? raw.tiers : [];
  const tiers: BulkDiscountTier[] = rawTiers
    .filter((t: any) => t && Number(t.minQty) >= 1 && Number(t.value) >= 0)
    .map((t: any, idx: number) => ({
      id: String(t.id || `tier-${idx + 1}`),
      minQty: Math.max(1, Math.round(Number(t.minQty) || 1)),
      discountType:
        t.discountType === 'percent_off' || t.discountType === 'amount_off'
          ? t.discountType
          : 'fixed_price',
      value: Math.max(0, Math.round(Number(t.value) || 0)),
      labelBn: typeof t.labelBn === 'string' ? t.labelBn.trim() : undefined,
      labelEn: typeof t.labelEn === 'string' ? t.labelEn.trim() : undefined,
    }))
    .sort((a: BulkDiscountTier, b: BulkDiscountTier) => a.minQty - b.minQty);

  return {
    enabled: Boolean(raw.enabled),
    titleBn: typeof raw.titleBn === 'string' && raw.titleBn.trim() ? raw.titleBn.trim() : DEFAULT_BULK_DISCOUNT_CONFIG.titleBn,
    titleEn: typeof raw.titleEn === 'string' && raw.titleEn.trim() ? raw.titleEn.trim() : DEFAULT_BULK_DISCOUNT_CONFIG.titleEn,
    tiers,
  };
}

export interface BundleCalculatedSummary {
  regularPrice: number;
  finalPrice: number;
  savingsAmount: number;
  savingsPercent: number;
  resolvedItems: Array<{
    productId: string;
    product?: Product;
    qty: number;
    minQty: number;
    maxQty: number;
    unitPrice: number;
    lineTotal: number;
  }>;
  totalSelectedQty: number;
}

/**
 * Calculates Smart Bundle regular price, discount (% or fixed amount or manual fixed price),
 * savings summary, and per-item quantity limits.
 */
export function calculateBundlePricing(params: {
  bundleConfig?: BundleConfig | null;
  catalogProducts: Product[];
  customQuantities?: Record<string, number>;
  fallbackPrice?: number;
}): BundleCalculatedSummary {
  const { bundleConfig, catalogProducts, customQuantities, fallbackPrice = 0 } = params;
  if (!bundleConfig || !Array.isArray(bundleConfig.items) || bundleConfig.items.length === 0) {
    return {
      regularPrice: Math.max(0, fallbackPrice),
      finalPrice: Math.max(0, fallbackPrice),
      savingsAmount: 0,
      savingsPercent: 0,
      resolvedItems: [],
      totalSelectedQty: 0,
    };
  }

  const productMap = new Map<string, Product>();
  for (const prod of catalogProducts) {
    productMap.set(String(prod.id), prod);
  }

  const resolvedItems = bundleConfig.items.map(entry => {
    const prod = productMap.get(String(entry.productId));
    const unitPrice = Math.max(0, Number(prod?.price ?? 0));
    const minQty = bundleConfig.useDefaultMin
      ? Math.max(1, entry.defaultQty)
      : Math.max(0, entry.minQty ?? bundleConfig.eachMin ?? 1);
    const maxQty = Math.max(minQty, entry.maxQty ?? bundleConfig.eachMax ?? 99);

    const requestedQty = customQuantities?.[entry.productId];
    const rawQty = bundleConfig.allowCustomQuantity && requestedQty !== undefined
      ? Math.round(Number(requestedQty))
      : entry.defaultQty;
    const qty = Math.min(maxQty, Math.max(minQty, rawQty));

    return {
      productId: entry.productId,
      product: prod,
      qty,
      minQty,
      maxQty,
      unitPrice,
      lineTotal: unitPrice * qty,
    };
  });

  const regularPrice = resolvedItems.reduce((sum, item) => sum + item.lineTotal, 0);
  const totalSelectedQty = resolvedItems.reduce((sum, item) => sum + item.qty, 0);

  let finalPrice = regularPrice;
  if (bundleConfig.fixedPrice && bundleConfig.manualPrice !== undefined && bundleConfig.manualPrice > 0) {
    // Scale proportionally only if customer changed custom quantities from default, else exact manualPrice
    const defaultTotal = bundleConfig.items.reduce((sum, entry) => {
      const prod = productMap.get(String(entry.productId));
      return sum + Math.max(0, Number(prod?.price ?? 0)) * Math.max(1, entry.defaultQty);
    }, 0);
    if (!customQuantities || defaultTotal <= 0 || regularPrice === defaultTotal) {
      finalPrice = Math.max(0, Math.round(bundleConfig.manualPrice));
    } else {
      const ratio = regularPrice / defaultTotal;
      finalPrice = Math.max(0, Math.round(bundleConfig.manualPrice * ratio));
    }
  } else {
    // Screenshot rule: "If you fill both, the amount will be used."
    const discAmount = Math.max(0, Number(bundleConfig.discountAmount) || 0);
    const discPercent = Math.min(100, Math.max(0, Number(bundleConfig.discountPercent) || 0));
    if (discAmount > 0) {
      finalPrice = Math.max(0, Math.round(regularPrice - discAmount));
    } else if (discPercent > 0) {
      finalPrice = Math.max(0, Math.round(regularPrice * (1 - discPercent / 100)));
    }
  }

  const savingsAmount = Math.max(0, regularPrice - finalPrice);
  const savingsPercent = regularPrice > 0 ? Math.round((savingsAmount / regularPrice) * 100) : 0;

  return {
    regularPrice,
    finalPrice,
    savingsAmount,
    savingsPercent,
    resolvedItems,
    totalSelectedQty,
  };
}

/**
 * Computes available stock for a bundle product:
 * - If manageStock === true, uses bundle's own stock.
 * - Otherwise derives bottleneck stock from component products.
 */
export function calculateBundleAvailableStock(params: {
  product: Pick<Product, 'stock' | 'productType' | 'bundleConfig'>;
  catalogProducts: Product[];
  customQuantities?: Record<string, number>;
}): number {
  const { product, catalogProducts, customQuantities } = params;
  const cfg = product.bundleConfig;
  if (product.productType !== 'bundle' || !cfg || !cfg.enabled || cfg.items.length === 0) {
    return Math.max(0, Number(product.stock) || 0);
  }
  if (cfg.manageStock) {
    return Math.max(0, Number(product.stock) || 0);
  }

  const productMap = new Map<string, Product>();
  for (const prod of catalogProducts) {
    productMap.set(String(prod.id), prod);
  }

  let minBundles = Infinity;
  for (const entry of cfg.items) {
    const qty = Math.max(1, customQuantities?.[entry.productId] ?? entry.defaultQty);
    const comp = productMap.get(String(entry.productId));
    if (!comp) return 0;
    const compStock = Math.max(0, Number(comp.stock) || 0);
    minBundles = Math.min(minBundles, Math.floor(compStock / qty));
  }

  return Number.isFinite(minBundles) ? Math.max(0, minBundles) : 0;
}

/**
 * Resolves the active Bulk Savings tier and discounted unit price for a given quantity.
 */
export function resolveBulkSavingsTier(params: {
  bulkConfig?: BulkDiscountConfig | null;
  quantity: number;
  baseUnitPrice: number;
  isBulkSystemEnabled?: boolean;
}): {
  matchedTier: BulkDiscountTier | null;
  unitPrice: number;
  savingsPerUnit: number;
} {
  const { bulkConfig, quantity, baseUnitPrice, isBulkSystemEnabled = true } = params;
  const safeBase = Math.max(0, Math.round(Number(baseUnitPrice) || 0));
  const qty = Math.max(1, Math.round(Number(quantity) || 1));

  if (!isBulkSystemEnabled || !bulkConfig || !bulkConfig.enabled || !Array.isArray(bulkConfig.tiers) || bulkConfig.tiers.length === 0) {
    return { matchedTier: null, unitPrice: safeBase, savingsPerUnit: 0 };
  }

  const sortedDesc = [...bulkConfig.tiers].sort((a, b) => b.minQty - a.minQty);
  const matched = sortedDesc.find(tier => qty >= Math.max(1, tier.minQty)) || null;
  if (!matched) {
    return { matchedTier: null, unitPrice: safeBase, savingsPerUnit: 0 };
  }

  let unitPrice = safeBase;
  if (matched.discountType === 'fixed_price') {
    unitPrice = Math.max(0, Math.round(matched.value));
  } else if (matched.discountType === 'percent_off') {
    const pct = Math.min(100, Math.max(0, matched.value));
    unitPrice = Math.max(0, Math.round(safeBase * (1 - pct / 100)));
  } else if (matched.discountType === 'amount_off') {
    unitPrice = Math.max(0, Math.round(safeBase - matched.value));
  }

  return {
    matchedTier: matched,
    unitPrice,
    savingsPerUnit: Math.max(0, safeBase - unitPrice),
  };
}

export interface BulkTierPreviewCard {
  id: string;
  minQty: number;
  title: string;
  unitPrice: number;
  isActive: boolean;
}

export function buildBulkSavingsPreviewCards(params: {
  bulkConfig?: BulkDiscountConfig | null;
  baseUnitPrice: number;
  currentQuantity: number;
  lang: Language;
  isBulkSystemEnabled?: boolean;
}): BulkTierPreviewCard[] {
  const { bulkConfig, baseUnitPrice, currentQuantity, lang, isBulkSystemEnabled = true } = params;
  if (!isBulkSystemEnabled || !bulkConfig || !bulkConfig.enabled || !Array.isArray(bulkConfig.tiers) || bulkConfig.tiers.length === 0) {
    return [];
  }

  const sortedAsc = [...bulkConfig.tiers].sort((a, b) => a.minQty - b.minQty);
  const activeRes = resolveBulkSavingsTier({
    bulkConfig,
    quantity: currentQuantity,
    baseUnitPrice,
    isBulkSystemEnabled,
  });

  return sortedAsc.map((tier, idx) => {
    const isLast = idx === sortedAsc.length - 1;
    const defaultTitle =
      lang === 'bn'
        ? isLast && tier.minQty >= 2
          ? `${tier.minQty} বা তার বেশি কিনুন`
          : `${tier.minQty}টি কিনুন`
        : isLast && tier.minQty >= 2
          ? `BUY ${tier.minQty} or more`
          : `BUY ${tier.minQty}`;
    const customTitle = lang === 'bn' ? tier.labelBn : tier.labelEn;
    const title = customTitle && customTitle.trim() ? customTitle.trim() : defaultTitle;

    const tierRes = resolveBulkSavingsTier({
      bulkConfig: { enabled: true, tiers: [tier] },
      quantity: tier.minQty,
      baseUnitPrice,
      isBulkSystemEnabled: true,
    });

    return {
      id: tier.id,
      minQty: tier.minQty,
      title,
      unitPrice: tierRes.unitPrice,
      isActive: activeRes.matchedTier?.id === tier.id,
    };
  });
}
