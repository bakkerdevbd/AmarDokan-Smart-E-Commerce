import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Check,
  CheckCheck,
  Edit,
  Package,
  Plus,
  RefreshCw,
  Settings,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { LowStockAlert, Product } from '../types/ecommerce';
import {
  countActiveLowStockAlerts,
  countUnreadLowStockAlerts,
  isLowStockAlertsEnabled,
  resolveLowStockThreshold,
  sanitizeLowStockThreshold,
} from '../utils/lowStock';
import { handleProductImageError } from '../utils/localization';

function formatTriggerLabel(alert: LowStockAlert, lang: 'bn' | 'en'): string {
  if (alert.triggerSource === 'order' && alert.triggerOrderNumber) {
    return lang === 'bn'
      ? `অর্ডার #${alert.triggerOrderNumber} এর পর`
      : `After Order #${alert.triggerOrderNumber}`;
  }
  if (alert.triggerSource === 'order') {
    return lang === 'bn' ? 'অর্ডার স্টক কাটার পর' : 'Triggered by order';
  }
  if (alert.triggerSource === 'threshold_change') {
    return lang === 'bn' ? 'থ্রেশহোল্ড পরিবর্তনের পর' : 'Threshold updated';
  }
  if (alert.triggerSource === 'scan') {
    return lang === 'bn' ? 'ইনভেন্টরি স্ক্যান' : 'Inventory scan';
  }
  return lang === 'bn' ? 'ম্যানুয়াল স্টক আপডেট' : 'Stock updated';
}

interface AdminLowStockBellProps {
  onConfigureSettings: () => void;
  onEditProduct?: (product: Product) => void;
  onFeedback?: (msg: string, type?: 'success' | 'error') => void;
}

export const AdminLowStockBell: React.FC<AdminLowStockBellProps> = ({
  onConfigureSettings,
  onEditProduct,
  onFeedback,
}) => {
  const {
    lowStockAlerts,
    products,
    storeSettings,
    scanLowStockAlerts,
    markLowStockAlertRead,
    markAllLowStockAlertsRead,
    resolveLowStockAlert,
    restockFromLowStockAlert,
    lang,
    t,
  } = useStore();

  const [isOpen, setIsOpen] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [busyAlertId, setBusyAlertId] = useState<number | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const alertsEnabled = isLowStockAlertsEnabled(storeSettings);
  const threshold = resolveLowStockThreshold(storeSettings);
  const activeAlerts = useMemo(
    () =>
      lowStockAlerts
        .filter(a => !a.isResolved)
        .sort((a, b) => a.currentStock - b.currentStock),
    [lowStockAlerts]
  );
  const unreadCount = useMemo(
    () => (alertsEnabled ? countUnreadLowStockAlerts(lowStockAlerts) : 0),
    [lowStockAlerts, alertsEnabled]
  );
  const activeCount = useMemo(
    () => (alertsEnabled ? countActiveLowStockAlerts(lowStockAlerts) : 0),
    [lowStockAlerts, alertsEnabled]
  );

  // Close popover on outside click or Escape
  useEffect(() => {
    if (!isOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [isOpen]);

  const handleQuickRestock = async (alert: LowStockAlert, addQty = 10) => {
    setBusyAlertId(alert.id);
    const res = await restockFromLowStockAlert(alert.id, { addQty });
    setBusyAlertId(null);
    if (res.success) {
      onFeedback?.(
        lang === 'bn'
          ? `${alert.productNameBn} (+${addQty}) রিস্টক করা হয়েছে!`
          : `Restocked ${alert.productNameEn} (+${addQty})!`,
        'success'
      );
    } else {
      onFeedback?.(res.error || t('রিস্টক ব্যর্থ হয়েছে।', 'Failed to restock.'), 'error');
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        data-testid="admin-low-stock-bell-btn"
        onClick={() => setIsOpen(prev => !prev)}
        aria-label={t('লো-স্টক নোটিফিকেশন', 'Low-stock alerts')}
        aria-expanded={isOpen}
        className={`relative px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 border ${
          unreadCount > 0
            ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/50'
            : 'bg-slate-100 dark:bg-slate-800 border-transparent hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200'
        }`}
      >
        <Bell className="w-3.5 h-3.5 shrink-0" />
        <span className="hidden md:inline whitespace-nowrap">
          {t('স্টক অ্যালার্ট', 'Stock Alerts')}
        </span>
        {unreadCount > 0 && (
          <span
            data-testid="admin-low-stock-unread-badge"
            className="min-w-[18px] h-[18px] px-1 rounded-md bg-rose-600 text-white text-[10px] font-bold tabular-nums inline-flex items-center justify-center"
          >
            {unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div
          data-testid="admin-low-stock-drawer"
          className="absolute right-0 mt-2 w-[340px] sm:w-[400px] max-w-[calc(100vw-2rem)] bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xl z-50 overflow-hidden"
        >
          {/* Drawer Header */}
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h4 className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                {t('অটোমেটেড লো-স্টক অ্যালার্ট', 'Automated Low-Stock Alerts')}
              </h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                {alertsEnabled
                  ? t(
                      `থ্রেশহোল্ড: ${threshold} এর কম · ${activeCount}টি অ্যাক্টিভ`,
                      `Threshold: < ${threshold} units · ${activeCount} active`
                    )
                  : t('অ্যালার্ট বর্তমানে বন্ধ রয়েছে', 'Alerts currently paused')}
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {unreadCount > 0 && (
                <button
                  type="button"
                  data-testid="mark-all-low-stock-read-btn"
                  onClick={() => markAllLowStockAlertsRead()}
                  className="px-2 py-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 rounded-md transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-1"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span>{t('সব পঠিত', 'Mark all read')}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label={t('বন্ধ করুন', 'Close')}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-md cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Alerts List */}
          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
            {!alertsEnabled ? (
              <div className="p-6 text-center space-y-2">
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {t('লো-স্টক নোটিফিকেশন বন্ধ আছে।', 'Low-stock notifications are disabled.')}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    onConfigureSettings();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                >
                  {t('সেটিংস থেকে চালু করুন', 'Enable in Settings')}
                </button>
              </div>
            ) : activeAlerts.length === 0 ? (
              <div className="p-6 text-center space-y-1.5">
                <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                  {t('সব পণ্যের স্টক স্বাভাবিক আছে', 'All Inventory Healthy')}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {t(
                    `কোনো পণ্যের স্টক ${threshold} এর নিচে নেই।`,
                    `No active products are below ${threshold} units.`
                  )}
                </p>
              </div>
            ) : (
              activeAlerts.map(alert => {
                const isOut = alert.currentStock <= 0 || alert.severity === 'out_of_stock';
                const matchedProd = products.find(p => String(p.id) === String(alert.productId));
                return (
                  <div
                    key={alert.id}
                    data-testid={`bell-alert-item-${alert.productId}`}
                    className={`p-3.5 transition-colors ${
                      alert.isRead
                        ? 'bg-white dark:bg-slate-900'
                        : 'bg-amber-50/40 dark:bg-amber-950/15'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <img
                        src={alert.productImage || matchedProd?.image || ''}
                        alt={lang === 'bn' ? alert.productNameBn : alert.productNameEn}
                        referrerPolicy="no-referrer"
                        onError={handleProductImageError}
                        className="w-10 h-10 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                      />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {lang === 'bn' ? alert.productNameBn : alert.productNameEn}
                          </p>
                          <span
                            className={`text-[11px] font-bold tabular-nums shrink-0 ${
                              isOut
                                ? 'text-rose-600 dark:text-rose-400'
                                : 'text-amber-700 dark:text-amber-400'
                            }`}
                          >
                            {isOut
                              ? t('স্টক শেষ (0)', 'Out (0)')
                              : t(`${alert.currentStock} বাকি`, `${alert.currentStock} left`)}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-slate-500 dark:text-slate-400">
                          <span className="font-mono">{alert.sku}</span>
                          <span aria-hidden="true">·</span>
                          <span>{formatTriggerLabel(alert, lang)}</span>
                          {!alert.isRead && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-semibold text-rose-600 dark:text-rose-400">
                                {t('নতুন', 'Unread')}
                              </span>
                            </>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          <button
                            type="button"
                            data-testid={`bell-restock-btn-${alert.id}`}
                            disabled={busyAlertId === alert.id}
                            onClick={() => handleQuickRestock(alert, 10)}
                            className="px-2 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                          >
                            <Plus className="w-3 h-3" />
                            <span>{t('+১০ রিস্টক', '+10 Restock')}</span>
                          </button>

                          {matchedProd && onEditProduct && (
                            <button
                              type="button"
                              onClick={() => {
                                setIsOpen(false);
                                onEditProduct(matchedProd);
                              }}
                              className="px-2 py-1 rounded-md bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                            >
                              {t('এডিট', 'Edit')}
                            </button>
                          )}

                          {!alert.isRead && (
                            <button
                              type="button"
                              onClick={() => markLowStockAlertRead(alert.id)}
                              className="px-2 py-1 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                            >
                              {t('পঠিত', 'Mark Read')}
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => resolveLowStockAlert(alert.id)}
                            className="px-2 py-1 rounded-md text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 text-[11px] font-semibold cursor-pointer whitespace-nowrap ml-auto"
                          >
                            {t('বাতিল', 'Dismiss')}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Drawer Footer */}
          <div className="px-4 py-2.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 flex items-center justify-between gap-2 text-[11px]">
            <button
              type="button"
              disabled={isScanning}
              onClick={async () => {
                setIsScanning(true);
                await scanLowStockAlerts();
                setIsScanning(false);
              }}
              className="font-semibold text-slate-700 dark:text-slate-200 hover:text-emerald-600 dark:hover:text-emerald-400 inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin' : ''}`} />
              <span>{t('ইনভেন্টরি স্ক্যান', 'Scan Inventory')}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                onConfigureSettings();
              }}
              className="font-bold text-emerald-700 dark:text-emerald-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5" />
              <span>{t('থ্রেশহোল্ড সেটিংস', 'Configure Threshold')}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

interface AdminLowStockOverviewCardProps {
  onEditProduct: (product: Product) => void;
  onFeedback: (msg: string, type?: 'success' | 'error') => void;
}

export const AdminLowStockOverviewCard: React.FC<AdminLowStockOverviewCardProps> = ({
  onEditProduct,
  onFeedback,
}) => {
  const {
    lowStockAlerts,
    products,
    storeSettings,
    updateStoreSettings,
    scanLowStockAlerts,
    markLowStockAlertRead,
    markAllLowStockAlertsRead,
    resolveLowStockAlert,
    restockFromLowStockAlert,
    lang,
    t,
  } = useStore();

  const alertsEnabled = isLowStockAlertsEnabled(storeSettings);
  const currentThreshold = resolveLowStockThreshold(storeSettings);
  const [thresholdInput, setThresholdInput] = useState(String(currentThreshold));
  const [savingThreshold, setSavingThreshold] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [restockQtyByAlert, setRestockQtyByAlert] = useState<Record<number, string>>({});
  const [busyAlertId, setBusyAlertId] = useState<number | null>(null);

  useEffect(() => {
    setThresholdInput(String(currentThreshold));
  }, [currentThreshold]);

  const activeAlerts = useMemo(
    () =>
      lowStockAlerts
        .filter(a => !a.isResolved)
        .sort((a, b) => a.currentStock - b.currentStock || b.id - a.id),
    [lowStockAlerts]
  );

  const unreadCount = useMemo(
    () => countUnreadLowStockAlerts(lowStockAlerts),
    [lowStockAlerts]
  );

  const handleSaveThreshold = async () => {
    const safeVal = sanitizeLowStockThreshold(thresholdInput, currentThreshold);
    setThresholdInput(String(safeVal));
    setSavingThreshold(true);
    const res = await updateStoreSettings({ lowStockThreshold: safeVal });
    setSavingThreshold(false);
    if (res.success) {
      onFeedback(
        lang === 'bn'
          ? `লো-স্টক থ্রেশহোল্ড ${safeVal} সেট করে ইনভেন্টরি আপডেট করা হয়েছে!`
          : `Low-stock threshold updated to ${safeVal} units and inventory scanned!`,
        'success'
      );
    } else {
      onFeedback(res.error || t('থ্রেশহোল্ড সংরক্ষণ ব্যর্থ হয়েছে।', 'Failed to save threshold.'), 'error');
    }
  };

  const handleRestock = async (alert: LowStockAlert) => {
    const rawQty = restockQtyByAlert[alert.id] ?? '10';
    const addQty = Math.max(1, Math.floor(Number(rawQty) || 10));
    setBusyAlertId(alert.id);
    const res = await restockFromLowStockAlert(alert.id, { addQty });
    setBusyAlertId(null);
    if (res.success) {
      onFeedback(
        lang === 'bn'
          ? `${alert.productNameBn} (+${addQty}) সফলভাবে রিস্টক হয়েছে!`
          : `Restocked ${alert.productNameEn} (+${addQty} units)!`,
        'success'
      );
    } else {
      onFeedback(res.error || t('রিস্টক ব্যর্থ হয়েছে।', 'Failed to restock product.'), 'error');
    }
  };

  return (
    <div
      data-testid="overview-low-stock-panel"
      className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden"
    >
      {/* Top Toolbar */}
      <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
              activeAlerts.length > 0 && alertsEnabled
                ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400'
                : 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400'
            }`}
          >
            <AlertTriangle className="w-4.5 h-4.5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                {t('অটোমেটেড লো-স্টক নোটিফিকেশন', 'Automated Low-Stock Alerts')}
              </h3>
              <span className="text-xs text-slate-400" aria-hidden="true">·</span>
              <span className="text-xs font-semibold tabular-nums text-slate-600 dark:text-slate-300">
                {alertsEnabled
                  ? t(`${activeAlerts.length}টি অ্যালার্ট (${unreadCount} অপঠিত)`, `${activeAlerts.length} active (${unreadCount} unread)`)
                  : t('বন্ধ (Paused)', 'Paused')}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {t(
                `যেকোনো পণ্যের পরিমাণ ${currentThreshold} এর নিচে নামলেই স্বয়ংক্রিয়ভাবে সতর্কতা তৈরি হয়।`,
                `Automatically triggers an alert whenever any active product drops below ${currentThreshold} units.`
              )}
            </p>
          </div>
        </div>

        {/* Inline Configurable Threshold + Scan Action */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1">
            <label htmlFor="overview-threshold-input" className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap">
              {t('থ্রেশহোল্ড:', 'Threshold:')}
            </label>
            <input
              id="overview-threshold-input"
              data-testid="overview-threshold-input"
              type="number"
              min={1}
              max={10000}
              value={thresholdInput}
              onChange={e => setThresholdInput(e.target.value)}
              className="w-16 px-1.5 py-0.5 text-xs font-mono font-bold tabular-nums bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-slate-900 dark:text-white text-center focus:outline-none focus:border-emerald-500"
            />
            <button
              type="button"
              data-testid="overview-threshold-save-btn"
              disabled={savingThreshold}
              onClick={handleSaveThreshold}
              className="px-2.5 py-1 rounded-md bg-slate-900 dark:bg-emerald-600 hover:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              {savingThreshold ? '...' : t('আপডেট', 'Update')}
            </button>
          </div>

          {unreadCount > 0 && alertsEnabled && (
            <button
              type="button"
              onClick={() => markAllLowStockAlertsRead()}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <CheckCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>{t('সব পঠিত', 'Mark All Read')}</span>
            </button>
          )}

          <button
            type="button"
            data-testid="overview-scan-low-stock-btn"
            disabled={isScanning}
            onClick={async () => {
              setIsScanning(true);
              await scanLowStockAlerts();
              setIsScanning(false);
            }}
            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin' : ''}`} />
            <span>{t('স্ক্যান করুন', 'Scan Now')}</span>
          </button>
        </div>
      </div>

      {/* Table / Empty Body */}
      {!alertsEnabled ? (
        <div className="px-5 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs bg-slate-50/70 dark:bg-slate-800/30">
          <span className="text-slate-600 dark:text-slate-300">
            {t(
              'অটোমেটেড লো-স্টক অ্যালার্ট বন্ধ করা আছে। স্টক সতর্কতা পেতে নিচের বাটনে ক্লিক করে চালু করুন।',
              'Automated low-stock alerts are paused. Enable them to receive real-time alerts when inventory runs low.'
            )}
          </span>
          <button
            type="button"
            onClick={() => updateStoreSettings({ isLowStockAlertsEnabled: true })}
            className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer whitespace-nowrap self-start sm:self-auto"
          >
            {t('অ্যালার্ট চালু করুন', 'Enable Alerts')}
          </button>
        </div>
      ) : activeAlerts.length === 0 ? (
        <div
          data-testid="overview-low-stock-empty"
          className="px-5 py-8 text-center space-y-1.5"
        >
          <div className="w-9 h-9 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 mx-auto flex items-center justify-center">
            <Package className="w-4.5 h-4.5" />
          </div>
          <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
            {t('কোনো লো-স্টক পণ্য নেই', 'All Products Healthy')}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {t(
              `সব অ্যাক্টিভ পণ্যে কমপক্ষে ${currentThreshold}টি করে স্টক রয়েছে।`,
              `Every active product currently has ${currentThreshold} or more units in stock.`
            )}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 dark:bg-slate-800/70 text-[11px] text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-2.5 px-4 font-bold">{t('পণ্য ও SKU', 'Product & SKU')}</th>
                <th className="py-2.5 px-4 font-bold text-right">{t('বর্তমান স্টক', 'Stock Qty')}</th>
                <th className="py-2.5 px-4 font-bold">{t('স্ট্যাটাস ও উৎস', 'Status & Trigger')}</th>
                <th className="py-2.5 px-4 font-bold text-right">{t('রিস্টক ও অ্যাকশন', 'Quick Restock & Actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {activeAlerts.map(alert => {
                const isOut = alert.currentStock <= 0 || alert.severity === 'out_of_stock';
                const matchedProd = products.find(p => String(p.id) === String(alert.productId));
                const addQtyVal = restockQtyByAlert[alert.id] ?? '10';
                return (
                  <tr
                    key={alert.id}
                    data-testid={`overview-low-stock-row-${alert.productId}`}
                    className={`transition-colors ${
                      alert.isRead
                        ? 'hover:bg-slate-50/70 dark:hover:bg-slate-800/40'
                        : 'bg-amber-50/35 dark:bg-amber-950/15 hover:bg-amber-50/60 dark:hover:bg-amber-950/25'
                    }`}
                  >
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3 min-w-[200px]">
                        <img
                          src={alert.productImage || matchedProd?.image || ''}
                          alt={lang === 'bn' ? alert.productNameBn : alert.productNameEn}
                          referrerPolicy="no-referrer"
                          onError={handleProductImageError}
                          className="w-9 h-9 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="font-bold text-slate-900 dark:text-white truncate max-w-[240px]">
                            {lang === 'bn' ? alert.productNameBn : alert.productNameEn}
                          </p>
                          <p className="text-[11px] text-slate-500 font-mono">{alert.sku}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <span
                        className={`text-sm font-black font-mono tabular-nums ${
                          isOut ? 'text-rose-600 dark:text-rose-400' : 'text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        {alert.currentStock}
                      </span>
                      <span className="text-[11px] text-slate-400 font-mono tabular-nums ml-1">
                        / {alert.threshold}
                      </span>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`text-xs font-bold ${
                              isOut ? 'text-rose-600 dark:text-rose-400' : 'text-amber-700 dark:text-amber-400'
                            }`}
                          >
                            {isOut ? t('স্টক আউট', 'Out of Stock') : t('কম স্টক', 'Low Stock')}
                          </span>
                          {!alert.isRead && (
                            <>
                              <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
                              <span className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                                {t('নতুন অ্যালার্ট', 'New')}
                              </span>
                            </>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {formatTriggerLabel(alert, lang)}
                        </p>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1.5 flex-wrap">
                        <div className="inline-flex items-center border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden bg-white dark:bg-slate-800">
                          <span className="px-1.5 text-[11px] text-slate-400 font-mono">+</span>
                          <input
                            type="number"
                            min={1}
                            max={10000}
                            aria-label={t('রিস্টক পরিমাণ', 'Restock quantity')}
                            data-testid={`overview-restock-qty-${alert.productId}`}
                            value={addQtyVal}
                            onChange={e =>
                              setRestockQtyByAlert(prev => ({ ...prev, [alert.id]: e.target.value }))
                            }
                            className="w-12 py-1 text-xs font-mono font-bold tabular-nums text-center bg-transparent text-slate-900 dark:text-white focus:outline-none"
                          />
                          <button
                            type="button"
                            data-testid={`overview-restock-btn-${alert.productId}`}
                            disabled={busyAlertId === alert.id}
                            onClick={() => handleRestock(alert)}
                            className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-[11px] font-bold cursor-pointer whitespace-nowrap"
                          >
                            {busyAlertId === alert.id ? '...' : t('রিস্টক', 'Restock')}
                          </button>
                        </div>

                        {matchedProd && (
                          <button
                            type="button"
                            onClick={() => onEditProduct(matchedProd)}
                            className="px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                          >
                            <Edit className="w-3 h-3" />
                            <span>{t('এডিট', 'Edit')}</span>
                          </button>
                        )}

                        {!alert.isRead && (
                          <button
                            type="button"
                            title={t('পঠিত চিহ্নিত করুন', 'Mark as read')}
                            onClick={() => markLowStockAlertRead(alert.id)}
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-emerald-600 dark:hover:text-emerald-400 cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                        )}

                        <button
                          type="button"
                          data-testid={`overview-dismiss-btn-${alert.id}`}
                          title={t('অ্যালার্ট ডিসমিস করুন', 'Dismiss alert')}
                          onClick={() => resolveLowStockAlert(alert.id)}
                          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
