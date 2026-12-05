import { LowStockAlert, Product, StoreSettings } from '../types/ecommerce';

export const DEFAULT_LOW_STOCK_THRESHOLD = 5;
export const MIN_LOW_STOCK_THRESHOLD = 1;
export const MAX_LOW_STOCK_THRESHOLD = 10000;

export type StockSeverity = 'out_of_stock' | 'low_stock' | 'healthy';

export function sanitizeLowStockThreshold(
  value: unknown,
  fallback = DEFAULT_LOW_STOCK_THRESHOLD
): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  const rounded = Math.floor(num);
  if (rounded < MIN_LOW_STOCK_THRESHOLD) return MIN_LOW_STOCK_THRESHOLD;
  if (rounded > MAX_LOW_STOCK_THRESHOLD) return MAX_LOW_STOCK_THRESHOLD;
  return rounded;
}

export function isLowStockAlertsEnabled(storeSettings?: StoreSettings | null): boolean {
  return storeSettings?.isLowStockAlertsEnabled !== false;
}

export function resolveLowStockThreshold(storeSettings?: StoreSettings | null): number {
  return sanitizeLowStockThreshold(storeSettings?.lowStockThreshold, DEFAULT_LOW_STOCK_THRESHOLD);
}

/**
 * Evaluates whether a product's stock falls strictly below the configured threshold.
 * Quantities <= 0 are flagged as 'out_of_stock'; quantities < threshold are 'low_stock'.
 */
export function evaluateProductStockAlert(
  stock: number,
  threshold: number
): { isLow: boolean; severity: StockSeverity; normalizedStock: number; normalizedThreshold: number } {
  const normalizedStock = Math.max(0, Math.floor(Number(stock) || 0));
  const normalizedThreshold = sanitizeLowStockThreshold(threshold);

  if (normalizedStock <= 0) {
    return {
      isLow: true,
      severity: 'out_of_stock',
      normalizedStock,
      normalizedThreshold,
    };
  }
  if (normalizedStock < normalizedThreshold) {
    return {
      isLow: true,
      severity: 'low_stock',
      normalizedStock,
      normalizedThreshold,
    };
  }
  return {
    isLow: false,
    severity: 'healthy',
    normalizedStock,
    normalizedThreshold,
  };
}

/**
 * Filters active (non-deleted) products whose stock is strictly below the threshold,
 * sorted with out-of-stock (0) items first, then ascending by stock quantity.
 */
export function getLowStockProducts(products: Product[], threshold: number): Product[] {
  const safeThreshold = sanitizeLowStockThreshold(threshold);
  return products
    .filter(p => !p.isDeleted && Math.max(0, Number(p.stock) || 0) < safeThreshold)
    .sort((a, b) => (Number(a.stock) || 0) - (Number(b.stock) || 0));
}

export function countActiveLowStockAlerts(alerts: LowStockAlert[]): number {
  return alerts.filter(a => !a.isResolved).length;
}

export function countUnreadLowStockAlerts(alerts: LowStockAlert[]): number {
  return alerts.filter(a => !a.isResolved && !a.isRead).length;
}
