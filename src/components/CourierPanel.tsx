import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  PackageCheck,
  Plus,
  RefreshCw,
  Send,
  ShieldCheck,
  Trash2,
  Truck,
  Wallet,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { CourierProviderConfig } from '../types/ecommerce';
import {
  buildCourierTrackingUrl,
  BUILTIN_COURIER_CODES,
  calculateCourierCodAmount,
  COURIER_ADAPTER_REGISTRY,
  filterActiveCourierProviders,
  resolveDefaultActiveCourier,
  sortCourierProvidersByPosition,
} from '../utils/courier';
import { assignUniqueListKeys } from '../utils/inventory';

interface CourierPanelProps {
  showFeedback: (text: string, type?: 'success' | 'error' | 'info') => void;
}

export const CourierPanel: React.FC<CourierPanelProps> = ({ showFeedback }) => {
  const {
    courierProviders,
    courierShipments,
    orders,
    fetchCouriers,
    fetchCourierShipments,
    addCourierProvider,
    updateCourierProvider,
    deleteCourierProvider,
    checkCourierBalance,
    dispatchOrderToCourier,
    bulkDispatchToCourier,
    syncCourierShipmentStatus,
    lang,
    t,
  } = useStore();

  const sortedCouriers = useMemo(
    () => sortCourierProvidersByPosition(courierProviders),
    [courierProviders]
  );

  const activeCouriers = useMemo(
    () => filterActiveCourierProviders(sortedCouriers),
    [sortedCouriers]
  );

  const [selectedCourierId, setSelectedCourierId] = useState<number | null>(null);
  const selectedCourier: CourierProviderConfig | null = useMemo(() => {
    if (sortedCouriers.length === 0) return null;
    const found = sortedCouriers.find(c => c.id === selectedCourierId);
    if (found) return found;
    return resolveDefaultActiveCourier(sortedCouriers) || sortedCouriers[0];
  }, [sortedCouriers, selectedCourierId]);

  // Credential form states (never prefilled with raw server secrets)
  const [adapterType, setAdapterType] = useState('steadfast');
  const [nameBn, setNameBn] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [baseUrl, setBaseUrl] = useState('');
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [apiSecretInput, setApiSecretInput] = useState('');
  const [showApiKey, setShowApiKey] = useState(false);
  const [showApiSecret, setShowApiSecret] = useState(false);
  const [merchantId, setMerchantId] = useState('');
  const [username, setUsername] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [isDefault, setIsDefault] = useState(false);
  const [isSavingConfig, setIsSavingConfig] = useState(false);
  const [togglingCourierId, setTogglingCourierId] = useState<number | null>(null);

  // Balance state
  const [isCheckingBalance, setIsCheckingBalance] = useState(false);
  const [balanceResult, setBalanceResult] = useState<{
    amount?: number;
    error?: string;
  } | null>(null);

  // Dispatch queue state
  const [dispatchCourierCode, setDispatchCourierCode] = useState<string>('');
  const [selectedOrderIds, setSelectedOrderIds] = useState<string[]>([]);
  const [dispatchNotes, setDispatchNotes] = useState<Record<string, string>>({});
  const [dispatchCodOverrides, setDispatchCodOverrides] = useState<Record<string, string>>({});
  const [dispatchingOrderId, setDispatchingOrderId] = useState<string | null>(null);
  const [isBulkDispatching, setIsBulkDispatching] = useState(false);
  const [syncingShipmentId, setSyncingShipmentId] = useState<number | null>(null);

  // Add New Extensible Courier Modal
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newPresetKey, setNewPresetKey] = useState<string>('custom_webhook');
  const [newCode, setNewCode] = useState(`courier-${Date.now().toString().slice(-3)}`);
  const [newAdapterType, setNewAdapterType] = useState('custom_webhook');
  const [newNameBn, setNewNameBn] = useState(COURIER_ADAPTER_REGISTRY.custom_webhook.nameBn);
  const [newNameEn, setNewNameEn] = useState(COURIER_ADAPTER_REGISTRY.custom_webhook.nameEn);
  const [newBaseUrl, setNewBaseUrl] = useState(COURIER_ADAPTER_REGISTRY.custom_webhook.defaultBaseUrl);
  const [newApiKey, setNewApiKey] = useState('');
  const [newApiSecret, setNewApiSecret] = useState('');
  const [newMerchantId, setNewMerchantId] = useState('');
  const [isAddingCourier, setIsAddingCourier] = useState(false);

  useEffect(() => {
    if (!selectedCourier) return;
    setAdapterType(selectedCourier.adapterType || 'custom_webhook');
    setNameBn(selectedCourier.nameBn || '');
    setNameEn(selectedCourier.nameEn || '');
    setBaseUrl(selectedCourier.baseUrl || '');
    setMerchantId(selectedCourier.merchantId || '');
    setUsername(selectedCourier.username || '');
    setIsActive(selectedCourier.isActive);
    setIsDefault(selectedCourier.isDefault);
    setApiKeyInput('');
    setApiSecretInput('');
    setShowApiKey(false);
    setShowApiSecret(false);
    setBalanceResult(null);
  }, [selectedCourier?.id]);

  useEffect(() => {
    if (!selectedCourier) return;
    setIsActive(selectedCourier.isActive);
    setIsDefault(selectedCourier.isDefault);
  }, [selectedCourier?.isActive, selectedCourier?.isDefault]);

  useEffect(() => {
    if (activeCouriers.length === 0) {
      if (dispatchCourierCode !== '') setDispatchCourierCode('');
      return;
    }
    if (selectedCourier?.isActive && selectedCourier.code) {
      const existsInActive = activeCouriers.some(c => c.code === selectedCourier.code);
      if (existsInActive && !dispatchCourierCode) {
        setDispatchCourierCode(selectedCourier.code);
        return;
      }
    }
    const currentStillActive = activeCouriers.some(c => c.code === dispatchCourierCode);
    if (!currentStillActive) {
      const fallback = resolveDefaultActiveCourier(activeCouriers);
      setDispatchCourierCode(fallback?.code || activeCouriers[0].code);
    }
  }, [activeCouriers, selectedCourier?.id, selectedCourier?.isActive, dispatchCourierCode]);

  const readyToShipOrders = useMemo(
    () =>
      orders.filter(
        o =>
          o.orderStatus !== 'cancelled' &&
          o.orderStatus !== 'delivered' &&
          !o.courierTrackingCode
      ),
    [orders]
  );

  const handleToggleCourierActive = async (partner: CourierProviderConfig) => {
    if (togglingCourierId === partner.id) return;
    const nextActive = !partner.isActive;
    setTogglingCourierId(partner.id);
    try {
      const res = await updateCourierProvider(partner.id, { isActive: nextActive });
      if (!res.success) {
        showFeedback(res.error || t('কুরিয়ার স্ট্যাটাস পরিবর্তন ব্যর্থ হয়েছে।', 'Failed to update courier status.'), 'error');
        return;
      }
      if (selectedCourier?.id === partner.id) {
        setIsActive(nextActive);
      }
      if (nextActive) {
        setDispatchCourierCode(partner.code);
      }
      showFeedback(
        nextActive
          ? t(`${partner.nameBn} সক্রিয় (Enabled) করা হয়েছে।`, `${partner.nameEn} enabled for parcel dispatch.`)
          : t(`${partner.nameBn} নিষ্ক্রিয় (Disabled) করা হয়েছে।`, `${partner.nameEn} disabled.`),
        nextActive ? 'success' : 'info'
      );
    } finally {
      setTogglingCourierId(null);
    }
  };

  const handleSaveCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourier) return;
    setIsSavingConfig(true);
    try {
      const res = await updateCourierProvider(selectedCourier.id, {
        adapterType,
        nameBn: nameBn.trim() || selectedCourier.nameBn,
        nameEn: nameEn.trim() || selectedCourier.nameEn,
        baseUrl: baseUrl.trim(),
        merchantId: merchantId.trim() || null,
        username: username.trim() || null,
        isActive,
        isDefault,
        ...(apiKeyInput.trim() ? { apiKey: apiKeyInput.trim() } : {}),
        ...(apiSecretInput.trim() ? { apiSecret: apiSecretInput.trim() } : {}),
      });
      if (!res.success) {
        showFeedback(res.error || t('কুরিয়ার সেটিংস সংরক্ষণ ব্যর্থ হয়েছে।', 'Failed to save courier settings.'), 'error');
        return;
      }
      setApiKeyInput('');
      setApiSecretInput('');
      showFeedback(
        t('কুরিয়ার API কী সার্ভার-সাইডে সুরক্ষিতভাবে সংরক্ষিত হয়েছে!', 'Courier API credentials saved securely on server!'),
        'success'
      );
    } finally {
      setIsSavingConfig(false);
    }
  };

  const handleClearSecret = async (field: 'apiKey' | 'apiSecret') => {
    if (!selectedCourier) return;
    const res = await updateCourierProvider(
      selectedCourier.id,
      field === 'apiKey' ? { clearApiKey: true } : { clearApiSecret: true }
    );
    if (res.success) {
      showFeedback(
        field === 'apiKey'
          ? t('সার্ভার থেকে API Key মুছে ফেলা হয়েছে।', 'API Key cleared from server.')
          : t('সার্ভার থেকে Secret Key মুছে ফেলা হয়েছে।', 'Secret Key cleared from server.'),
        'info'
      );
    } else {
      showFeedback(res.error || t('কী মুছতে ব্যর্থ হয়েছে।', 'Failed to clear secret.'), 'error');
    }
  };

  const handleCheckBalance = async () => {
    if (!selectedCourier) return;
    setIsCheckingBalance(true);
    setBalanceResult(null);
    try {
      const res = await checkCourierBalance(selectedCourier.code);
      if (res.success) {
        setBalanceResult({ amount: res.currentBalance ?? 0 });
      } else {
        setBalanceResult({
          error:
            res.error ||
            t('ব্যালেন্স চেক করতে API Key ও Secret Key দিন।', 'Configure API Key & Secret Key to check balance.'),
        });
      }
    } finally {
      setIsCheckingBalance(false);
    }
  };

  const activeDispatchPartner = useMemo(
    () =>
      activeCouriers.find(c => c.code === dispatchCourierCode) ||
      resolveDefaultActiveCourier(activeCouriers),
    [activeCouriers, dispatchCourierCode]
  );

  const handleDispatchSingle = async (orderId: string) => {
    const activePartner = activeDispatchPartner;
    if (!activePartner) {
      showFeedback(
        t('কোনো সক্রিয় কুরিয়ার নেই। পার্সেল পাঠাতে অন্তত একটি কুরিয়ার সক্রিয় (Enable) করুন।', 'No active courier partner. Please enable at least one courier first.'),
        'error'
      );
      return;
    }

    setDispatchingOrderId(orderId);
    try {
      const rawCod = dispatchCodOverrides[orderId];
      const codNum = rawCod !== undefined && rawCod !== '' ? Number(rawCod) : undefined;
      const res = await dispatchOrderToCourier({
        courierCode: activePartner.code,
        orderId,
        codAmount: codNum,
        note: dispatchNotes[orderId],
      });
      if (!res.success) {
        showFeedback(res.error || t('কুরিয়ার বুকিং ব্যর্থ হয়েছে।', 'Courier dispatch failed.'), 'error');
        return;
      }
      setSelectedOrderIds(prev => prev.filter(id => id !== orderId));
      showFeedback(
        res.isSimulated
          ? t(
              `${activePartner.nameBn} সিমুলেশন বুকিং সম্পন্ন! ট্র্যাকিং: ${res.shipment?.trackingCode} (লাইভ বুকিংয়ের জন্য API Key সেভ করুন)`,
              `Sandbox parcel booked for ${activePartner.nameEn}! Tracking: ${res.shipment?.trackingCode}`
            )
          : t(
              `${activePartner.nameBn} বুকিং সম্পন্ন! ট্র্যাকিং কোড: ${res.shipment?.trackingCode}`,
              `Dispatched via ${activePartner.nameEn}! Tracking: ${res.shipment?.trackingCode}`
            ),
        'success'
      );
    } finally {
      setDispatchingOrderId(null);
    }
  };

  const handleBulkDispatch = async () => {
    const activePartner = activeDispatchPartner;
    if (!activePartner || selectedOrderIds.length === 0) return;

    setIsBulkDispatching(true);
    try {
      const res = await bulkDispatchToCourier({
        courierCode: activePartner.code,
        orderIds: selectedOrderIds,
      });
      if (!res.success) {
        showFeedback(res.error || t('বাল্ক ডিসপ্যাচ ব্যর্থ হয়েছে।', 'Bulk dispatch failed.'), 'error');
        return;
      }
      setSelectedOrderIds([]);
      showFeedback(
        t(
          `${res.count || 0}টি অর্ডার ${activePartner.nameBn}-এ পাঠানো হয়েছে!`,
          `Dispatched ${res.count || 0} orders to ${activePartner.nameEn}!`
        ),
        'success'
      );
    } finally {
      setIsBulkDispatching(false);
    }
  };

  const handleSyncStatus = async (shipmentId: number) => {
    setSyncingShipmentId(shipmentId);
    try {
      const res = await syncCourierShipmentStatus(shipmentId);
      if (!res.success) {
        showFeedback(res.error || t('স্ট্যাটাস সিঙ্ক করা যায়নি।', 'Failed to sync status.'), 'error');
        return;
      }
      showFeedback(
        res.isSimulated
          ? t('সিমুলেশন পার্সেল স্ট্যাটাস রিফ্রেশ হয়েছে।', 'Simulated shipment refreshed.')
          : t(
              `লাইভ স্ট্যাটাস আপডেট হয়েছে: ${res.shipment?.deliveryStatus}`,
              `Live status synced: ${res.shipment?.deliveryStatus}`
            ),
        'success'
      );
    } finally {
      setSyncingShipmentId(null);
    }
  };

  const applyNewPreset = (presetKey: string) => {
    setNewPresetKey(presetKey);
    const preset = COURIER_ADAPTER_REGISTRY[presetKey];
    if (preset) {
      setNewCode(preset.code === 'custom' ? `courier-${Date.now().toString().slice(-3)}` : preset.code);
      setNewAdapterType(preset.adapterType);
      setNewNameBn(preset.nameBn);
      setNewNameEn(preset.nameEn);
      setNewBaseUrl(preset.defaultBaseUrl);
    }
  };

  const handleCreatePartner = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsAddingCourier(true);
    try {
      const res = await addCourierProvider({
        code: newCode.trim().toLowerCase(),
        adapterType: newAdapterType,
        nameBn: newNameBn.trim(),
        nameEn: newNameEn.trim(),
        baseUrl: newBaseUrl.trim(),
        merchantId: newMerchantId.trim() || undefined,
        apiKey: newApiKey.trim() || undefined,
        apiSecret: newApiSecret.trim() || undefined,
        isActive: true,
        isDefault: false,
      });
      if (!res.success) {
        showFeedback(res.error || t('নতুন কুরিয়ার যুক্ত করা যায়নি।', 'Failed to add courier partner.'), 'error');
        return;
      }
      if (res.provider) setSelectedCourierId(res.provider.id);
      setNewApiKey('');
      setNewApiSecret('');
      setNewMerchantId('');
      setIsAddModalOpen(false);
      showFeedback(t('নতুন কুরিয়ার পার্টনার সফলভাবে যুক্ত হয়েছে!', 'New courier partner added!'), 'success');
    } finally {
      setIsAddingCourier(false);
    }
  };

  const handleDeletePartner = async (partner: CourierProviderConfig) => {
    const res = await deleteCourierProvider(partner.id);
    if (!res.success) {
      showFeedback(res.error || t('মুছে ফেলা যায়নি।', 'Delete failed.'), 'error');
      return;
    }
    setSelectedCourierId(null);
    showFeedback(t(`${partner.nameBn} মুছে ফেলা হয়েছে।`, `${partner.nameEn} removed.`), 'info');
  };

  return (
    <div className="space-y-6" data-testid="admin-courier-panel">
      {/* Header & Extensible Partner Registry Bar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Truck className="w-4 h-4 text-emerald-600" />
              <span>{t('কুরিয়ার পার্টনার ও API ম্যানেজমেন্ট', 'Courier Delivery Partners & API Management')}</span>
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>
                {t(
                  'সার্ভার-সাইড সিক্রেট সুরক্ষা সক্রিয়: API_KEY ও API_SECRET শুধুমাত্র ব্যাকএন্ড সার্ভারে সংরক্ষিত থাকে। প্রতিটি পার্টনার এখান থেকেই Enable/Disable করা যায়।',
                  'Server-side secret protection active: API_KEY & API_SECRET stay strictly on backend. Enable or disable any courier partner instantly.'
                )}
              </span>
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[11px] font-bold px-2.5 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/60">
              {t(`সক্রিয়: ${activeCouriers.length}/${sortedCouriers.length}`, `Active: ${activeCouriers.length}/${sortedCouriers.length}`)}
            </span>
            <button
              type="button"
              onClick={() => {
                fetchCouriers();
                fetchCourierShipments();
              }}
              className="px-3 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{t('রিফ্রেশ', 'Refresh')}</span>
            </button>
            <button
              type="button"
              data-testid="add-courier-partner-btn"
              onClick={() => setIsAddModalOpen(true)}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>{t('কাস্টম কুরিয়ার যোগ করুন', 'Add Custom Courier')}</span>
            </button>
          </div>
        </div>

        {/* Extensible Partner Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3" data-testid="courier-partner-cards">
          {assignUniqueListKeys(sortedCouriers, 'courier-card', c => [c.id, c.code]).map(({ item: partner, key }) => {
            const isSelected = selectedCourier?.id === partner.id;
            const isReadyLive = (partner.hasApiKey && partner.hasApiSecret) || partner.hasEnvFallback || (partner.hasApiKey && partner.adapterType !== 'steadfast');
            const isToggling = togglingCourierId === partner.id;
            return (
              <div
                key={key}
                className={`p-4 rounded-xl border transition-all space-y-2.5 ${
                  isSelected
                    ? 'border-emerald-600 bg-emerald-50/60 dark:bg-emerald-950/30 ring-2 ring-emerald-500/20'
                    : partner.isActive
                    ? 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 hover:border-emerald-400'
                    : 'border-slate-200/80 dark:border-slate-800/80 bg-slate-50/30 dark:bg-slate-900/40 opacity-80 hover:opacity-100 hover:border-slate-300'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    data-testid={`courier-card-${partner.code}`}
                    onClick={() => {
                      setSelectedCourierId(partner.id);
                      if (partner.isActive) setDispatchCourierCode(partner.code);
                    }}
                    className="text-left flex-1 min-w-0 cursor-pointer focus:outline-none"
                  >
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <strong className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                        {lang === 'bn' ? partner.nameBn : partner.nameEn}
                      </strong>
                      {partner.isDefault && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-600 text-white font-bold">
                          {t('ডিফল্ট', 'Default')}
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] font-mono text-slate-500 block mt-0.5">
                      {partner.code} · {partner.adapterType}
                    </span>
                  </button>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={partner.isActive}
                    aria-label={t(
                      `${partner.nameBn} সক্রিয়/নিষ্ক্রিয় করুন`,
                      `Enable or disable ${partner.nameEn}`
                    )}
                    data-testid={`toggle-courier-${partner.code}`}
                    disabled={isToggling}
                    onClick={() => handleToggleCourierActive(partner)}
                    className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-[10px] font-bold transition-colors cursor-pointer shrink-0 disabled:opacity-50 ${
                      partner.isActive
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 hover:bg-emerald-200'
                        : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300 hover:bg-slate-300'
                    }`}
                  >
                    <span
                      className={`w-6 h-3.5 rounded-full relative transition-colors inline-block ${
                        partner.isActive ? 'bg-emerald-600' : 'bg-slate-400 dark:bg-slate-500'
                      }`}
                    >
                      <span
                        className={`w-2.5 h-2.5 rounded-full bg-white absolute top-0.5 transition-transform ${
                          partner.isActive ? 'translate-x-3 left-0' : 'left-0.5'
                        }`}
                      />
                    </span>
                    <span>{partner.isActive ? t('সক্রিয়', 'Enabled') : t('নিষ্ক্রিয়', 'Disabled')}</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedCourierId(partner.id);
                    if (partner.isActive) setDispatchCourierCode(partner.code);
                  }}
                  className="w-full flex items-center justify-between text-[10px] pt-2 border-t border-slate-200/70 dark:border-slate-700/60 cursor-pointer"
                >
                  <span className="flex items-center gap-1 text-slate-600 dark:text-slate-300 font-semibold">
                    <Lock className="w-3 h-3 text-emerald-600" />
                    {isReadyLive
                      ? t('সার্ভার কী কনফিগার্ড', 'Server Keys Configured')
                      : t('স্যান্ডবক্স / কী বাকি', 'Sandbox Mode (No Keys)')}
                  </span>
                  <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                    {isSelected ? t('নির্বাচিত', 'Selected') : t('কনফিগার →', 'Configure →')}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Selected Courier Server-Side Credentials Form */}
      {selectedCourier && (
        <form
          onSubmit={handleSaveCredentials}
          className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h4 className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-emerald-600" />
                <span>
                  {lang === 'bn' ? selectedCourier.nameBn : selectedCourier.nameEn} —{' '}
                  {t('সার্ভার-সাইড API ক্রেডেনশিয়ালস', 'Server-Side API Credentials')}
                </span>
              </h4>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {selectedCourier.adapterType === 'steadfast'
                  ? t(
                      'Steadfast Packzy পোর্টাল থেকে Api-Key এবং Secret-Key নিয়ে এখানে সেভ করুন। আগের সেভ করা কী পরিবর্তন করতে না চাইলে ঘর খালি রাখুন।',
                      'Enter Api-Key & Secret-Key from Steadfast Packzy portal. Leave blank to keep existing server secrets.'
                    )
                  : selectedCourier.adapterType === 'pathao'
                  ? t(
                      'Pathao Merchant প্যানেল থেকে Access Token (Bearer) ও Store ID দিয়ে এখানে সেভ করুন।',
                      'Enter Pathao Merchant Access Token & Store ID. Leave secret fields blank to keep saved tokens.'
                    )
                  : selectedCourier.adapterType === 'redx'
                  ? t(
                      'RedX Open API পোর্টাল থেকে API-ACCESS-TOKEN এবং Pickup Store ID (ঐচ্ছিক) সেভ করুন।',
                      'Enter RedX API-ACCESS-TOKEN & optional Pickup Store ID. Leave blank to keep saved tokens.'
                    )
                  : selectedCourier.adapterType === 'paperfly'
                  ? t(
                      'Paperfly পোর্টাল থেকে Token/Username, Paperfly Key এবং Merchant Code সেভ করুন।',
                      'Enter Paperfly Token, Paperfly Key & Merchant Code. Leave blank to keep saved secrets.'
                    )
                  : t(
                      'কাস্টম কুরিয়ার REST/Webhook এন্ডপয়েন্টের Bearer Token বা API Key ও Secret সেভ করুন।',
                      'Configure public HTTPS webhook URL & Bearer/API secrets for your custom courier partner.'
                    )}
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                role="switch"
                aria-checked={selectedCourier.isActive}
                aria-label={t('কুরিয়ার চালু/বন্ধ করুন', 'Toggle selected courier status')}
                data-testid="selected-courier-active-toggle"
                disabled={togglingCourierId === selectedCourier.id}
                onClick={() => handleToggleCourierActive(selectedCourier)}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer border transition-colors ${
                  selectedCourier.isActive
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
              >
                <span>
                  {selectedCourier.isActive
                    ? t('অবস্থা: সক্রিয় (Enabled)', 'Status: Enabled')
                    : t('অবস্থা: নিষ্ক্রিয় (Disabled)', 'Status: Disabled')}
                </span>
              </button>

              {selectedCourier.adapterType === 'steadfast' && (
                <button
                  type="button"
                  data-testid="check-balance-btn"
                  disabled={isCheckingBalance}
                  onClick={handleCheckBalance}
                  className="px-3 py-1.5 bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 text-white rounded-lg text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Wallet className="w-3.5 h-3.5 text-emerald-400" />
                  <span>
                    {isCheckingBalance
                      ? t('চেক হচ্ছে...', 'Checking...')
                      : t('Steadfast ব্যালেন্স চেক', 'Check Steadfast Balance')}
                  </span>
                </button>
              )}

              {!BUILTIN_COURIER_CODES.has(selectedCourier.code) && (
                <button
                  type="button"
                  data-testid={`delete-courier-${selectedCourier.code}`}
                  onClick={() => handleDeletePartner(selectedCourier)}
                  className="px-3 py-1.5 bg-rose-50 dark:bg-rose-950/50 text-rose-600 hover:bg-rose-100 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{t('ডিলিট', 'Remove')}</span>
                </button>
              )}
            </div>
          </div>

          {balanceResult && (
            <div
              className={`p-3 rounded-xl text-xs font-bold flex items-center gap-2 ${
                balanceResult.amount !== undefined
                  ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                  : 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
              }`}
            >
              {balanceResult.amount !== undefined ? (
                <>
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>
                    {t('বর্তমান Steadfast ব্যালেন্স:', 'Current Steadfast Balance:')} ৳
                    {Number(balanceResult.amount).toLocaleString()}
                  </span>
                </>
              ) : (
                <>
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{balanceResult.error}</span>
                </>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                {t('পার্টনার নাম (বাংলা)', 'Partner Name (BN)')}
              </label>
              <input
                type="text"
                value={nameBn}
                onChange={e => setNameBn(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl dark:text-white"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                {t('পার্টনার নাম (ইংরেজি)', 'Partner Name (EN)')}
              </label>
              <input
                type="text"
                value={nameEn}
                onChange={e => setNameEn(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl dark:text-white"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                {t('অ্যাডাপ্টার প্রোটোকল', 'API Adapter')}
              </label>
              <select
                data-testid="selected-courier-adapter-select"
                value={adapterType}
                onChange={e => setAdapterType(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl dark:text-white"
              >
                <option value="steadfast">Steadfast (Packzy v1)</option>
                <option value="pathao">Pathao Courier (Aladdin v1)</option>
                <option value="redx">RedX Logistics (OpenAPI)</option>
                <option value="paperfly">Paperfly Delivery</option>
                <option value="custom_webhook">Custom REST / Webhook</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                {t('API Base URL', 'API Base URL')}
              </label>
              <input
                type="url"
                required
                value={baseUrl}
                onChange={e => setBaseUrl(e.target.value)}
                placeholder="https://portal.packzy.com/api/v1"
                className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* API_KEY */}
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[11px] font-extrabold text-slate-800 dark:text-slate-200">
                  {adapterType === 'steadfast'
                    ? 'API_KEY (Api-Key Header)'
                    : adapterType === 'pathao'
                    ? 'Access Token / API_KEY (Bearer)'
                    : adapterType === 'redx'
                    ? 'API-ACCESS-TOKEN (Bearer)'
                    : adapterType === 'paperfly'
                    ? 'API Token / Username (Bearer)'
                    : 'API_KEY / Bearer Token'}
                </label>
                <div className="flex items-center gap-1.5">
                  {selectedCourier.hasApiKey ? (
                    <span
                      data-testid="courier-apikey-configured"
                      className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-bold"
                    >
                      {t('সংরক্ষিত (Configured)', 'Configured')}
                    </span>
                  ) : selectedCourier.hasEnvFallback ? (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 font-bold">
                      Env Fallback
                    </span>
                  ) : (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 font-bold">
                      {t('সেট করা নেই', 'Not Set')}
                    </span>
                  )}
                  {selectedCourier.hasApiKey && (
                    <button
                      type="button"
                      data-testid="clear-courier-apikey-btn"
                      onClick={() => handleClearSecret('apiKey')}
                      className="text-[10px] font-bold text-rose-600 hover:underline cursor-pointer"
                    >
                      {t('মুছুন', 'Clear')}
                    </button>
                  )}
                </div>
              </div>
              <div className="relative">
                <input
                  type={showApiKey ? 'text' : 'password'}
                  data-testid="courier-api-key-input"
                  value={apiKeyInput}
                  onChange={e => setApiKeyInput(e.target.value)}
                  placeholder={
                    selectedCourier.hasApiKey
                      ? '•••••••••••••••• (Saved securely on server)'
                      : t('নতুন API_KEY লিখুন...', 'Enter API_KEY...')
                  }
                  className="w-full pr-9 pl-3 py-2 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => setShowApiKey(v => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  aria-label="Toggle API Key visibility"
                >
                  {showApiKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            {/* API_SECRET */}
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[11px] font-extrabold text-slate-800 dark:text-slate-200">
                  {adapterType === 'steadfast'
                    ? 'API_SECRET (Secret-Key Header)'
                    : adapterType === 'paperfly'
                    ? 'Paperfly Key (paperflykey Header)'
                    : 'API_SECRET / Client Secret (Optional)'}
                </label>
                <div className="flex items-center gap-1.5">
                  {selectedCourier.hasApiSecret ? (
                    <span
                      data-testid="courier-apisecret-configured"
                      className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-bold"
                    >
                      {t('সংরক্ষিত (Configured)', 'Configured')}
                    </span>
                  ) : selectedCourier.hasEnvFallback ? (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 font-bold">
                      Env Fallback
                    </span>
                  ) : (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 font-bold">
                      {t('সেট করা নেই', 'Not Set')}
                    </span>
                  )}
                  {selectedCourier.hasApiSecret && (
                    <button
                      type="button"
                      data-testid="clear-courier-apisecret-btn"
                      onClick={() => handleClearSecret('apiSecret')}
                      className="text-[10px] font-bold text-rose-600 hover:underline cursor-pointer"
                    >
                      {t('মুছুন', 'Clear')}
                    </button>
                  )}
                </div>
              </div>
              <div className="relative">
                <input
                  type={showApiSecret ? 'text' : 'password'}
                  data-testid="courier-api-secret-input"
                  value={apiSecretInput}
                  onChange={e => setApiSecretInput(e.target.value)}
                  placeholder={
                    selectedCourier.hasApiSecret
                      ? '•••••••••••••••• (Saved securely on server)'
                      : t('নতুন API_SECRET লিখুন...', 'Enter API_SECRET...')
                  }
                  className="w-full pr-9 pl-3 py-2 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => setShowApiSecret(v => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  aria-label="Toggle API Secret visibility"
                >
                  {showApiSecret ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                {t('মার্চেন্ট / স্টোর আইডি (ঐচ্ছিক - ভবিষ্যৎ কুরিয়ারের জন্য)', 'Merchant / Store ID (Optional)')}
              </label>
              <input
                type="text"
                value={merchantId}
                onChange={e => setMerchantId(e.target.value)}
                placeholder="e.g. Store ID for Pathao / RedX"
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl dark:text-white"
              />
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-5">
              <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={e => setIsActive(e.target.checked)}
                  className="rounded text-emerald-600 focus:ring-emerald-500"
                />
                <span>{t('কুরিয়ার সক্রিয় রাখুন', 'Courier Active')}</span>
              </label>

              <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isDefault}
                  onChange={e => setIsDefault(e.target.checked)}
                  className="rounded text-emerald-600 focus:ring-emerald-500"
                />
                <span>{t('ডিফল্ট কুরিয়ার হিসেবে সেট করুন', 'Default Courier Partner')}</span>
              </label>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              data-testid="save-courier-btn"
              disabled={isSavingConfig}
              className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-2 cursor-pointer shadow-sm disabled:opacity-50"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>
                {isSavingConfig
                  ? t('সংরক্ষণ হচ্ছে...', 'Saving...')
                  : t('কুরিয়ার API ক্রেডেনশিয়ালস সেভ করুন', 'Save Courier Credentials')}
              </span>
            </button>
          </div>
        </form>
      )}

      {/* Ready-to-Ship Orders Queue */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h4 className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Send className="w-4 h-4 text-emerald-600" />
              <span>
                {t('কুরিয়ারে পাঠানোর জন্য প্রস্তুত অর্ডার', 'Ready-to-Ship Orders Queue')} ({readyToShipOrders.length})
              </span>
            </h4>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {t(
                'অর্ডার সরাসরি নির্বাচিত কুরিয়ার পার্টনারে পাঠান অথবা একাধিক অর্ডার সিলেক্ট করে বাল্ক ডিসপ্যাচ করুন।',
                'Send individual parcels or select multiple orders for bulk courier dispatch.'
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2">
              <label
                htmlFor="dispatch-courier-select"
                className="text-[11px] font-bold text-slate-600 dark:text-slate-300"
              >
                {t('পার্টনার:', 'Dispatch via:')}
              </label>
              <select
                id="dispatch-courier-select"
                data-testid="dispatch-courier-select"
                value={activeDispatchPartner?.code || ''}
                disabled={activeCouriers.length === 0}
                onChange={e => setDispatchCourierCode(e.target.value)}
                className="px-3 py-2 text-xs font-bold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl dark:text-white disabled:opacity-50"
              >
                {activeCouriers.length === 0 ? (
                  <option value="">{t('সক্রিয় কুরিয়ার নেই', 'No active courier')}</option>
                ) : (
                  assignUniqueListKeys(activeCouriers, 'courier-opt', c => [c.id, c.code]).map(({ item: c, key }) => (
                    <option key={key} value={c.code}>
                      {lang === 'bn' ? c.nameBn : c.nameEn}
                      {c.isDefault ? ` (${t('ডিফল্ট', 'Default')})` : ''}
                    </option>
                  ))
                )}
              </select>
            </div>

            {selectedOrderIds.length > 0 && (
              <button
                type="button"
                data-testid="bulk-dispatch-btn"
                disabled={isBulkDispatching || !activeDispatchPartner}
                onClick={handleBulkDispatch}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-sm disabled:opacity-50"
              >
                <Truck className="w-4 h-4" />
                <span>
                  {isBulkDispatching
                    ? t('পাঠানো হচ্ছে...', 'Dispatching...')
                    : t(
                        `${selectedOrderIds.length}টি অর্ডার একসাথে কুরিয়ারে পাঠান`,
                        `Bulk Send (${selectedOrderIds.length})`
                      )}
                </span>
              </button>
            )}
          </div>
        </div>

        {activeCouriers.length === 0 && (
          <div
            data-testid="no-active-courier-warning"
            className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs font-bold flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>
              {t(
                'সব কুরিয়ার নিষ্ক্রিয় (Disabled) রয়েছে — পার্সেল পাঠাতে উপরের তালিকা থেকে অন্তত একটি কুরিয়ার সক্রিয় (Enable) করুন।',
                'All courier partners are disabled — enable at least one courier above to dispatch parcels.'
              )}
            </span>
          </div>
        )}

        {readyToShipOrders.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-500 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
            {t('কুরিয়ারে পাঠানোর মতো নতুন কোনো পেন্ডিং/কনফার্মড অর্ডার নেই।', 'All active orders have already been booked with a courier.')}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 font-bold">
                <tr>
                  <th className="p-3 w-8">
                    <input
                      type="checkbox"
                      checked={
                        readyToShipOrders.length > 0 &&
                        selectedOrderIds.length === readyToShipOrders.length
                      }
                      onChange={e =>
                        setSelectedOrderIds(
                          e.target.checked ? readyToShipOrders.map(o => o.id) : []
                        )
                      }
                    />
                  </th>
                  <th className="p-3">{t('অর্ডার', 'Order')}</th>
                  <th className="p-3">{t('প্রাপক ও ঠিকানা', 'Recipient & Address')}</th>
                  <th className="p-3">{t('COD পরিমাণ (৳)', 'COD Amount (৳)')}</th>
                  <th className="p-3">{t('ডেলিভারি নোট', 'Delivery Note')}</th>
                  <th className="p-3 text-right">{t('অ্যাকশন', 'Action')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {assignUniqueListKeys(readyToShipOrders, 'courier-ord', o => [o.id, o.orderNumber]).map(({ item: ord, key }) => {
                  const defaultCod = calculateCourierCodAmount(ord);
                  const codValue =
                    dispatchCodOverrides[ord.id] !== undefined
                      ? dispatchCodOverrides[ord.id]
                      : String(defaultCod);
                  return (
                    <tr key={key} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                      <td className="p-3">
                        <input
                          type="checkbox"
                          checked={selectedOrderIds.includes(ord.id)}
                          onChange={e =>
                            setSelectedOrderIds(prev =>
                              e.target.checked ? [...prev, ord.id] : prev.filter(id => id !== ord.id)
                            )
                          }
                        />
                      </td>
                      <td className="p-3">
                        <span className="font-mono font-bold text-slate-900 dark:text-white block">
                          #{ord.orderNumber}
                        </span>
                        <span className="text-[10px] text-slate-500 uppercase">
                          {ord.paymentStatus === 'paid' ? t('পরিশোধিত', 'PAID') : 'COD'}
                        </span>
                      </td>
                      <td className="p-3 max-w-xs">
                        <strong className="block text-slate-900 dark:text-white">{ord.customerName}</strong>
                        <span className="text-[11px] font-mono text-slate-500 block">{ord.customerPhone}</span>
                        <span className="text-[10px] text-slate-500 line-clamp-1">
                          {ord.shippingAddress}, {ord.district}
                        </span>
                      </td>
                      <td className="p-3">
                        <input
                          type="number"
                          min={0}
                          value={codValue}
                          onChange={e =>
                            setDispatchCodOverrides(prev => ({ ...prev, [ord.id]: e.target.value }))
                          }
                          className="w-24 px-2 py-1 text-xs font-mono font-bold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg dark:text-white"
                        />
                      </td>
                      <td className="p-3">
                        <input
                          type="text"
                          value={dispatchNotes[ord.id] || ''}
                          onChange={e =>
                            setDispatchNotes(prev => ({ ...prev, [ord.id]: e.target.value }))
                          }
                          placeholder={t('ফ্রাজাইল / কল বিফোর ডেলিভারি...', 'Note for rider...')}
                          className="w-40 px-2 py-1 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg dark:text-white"
                        />
                      </td>
                      <td className="p-3 text-right">
                        <button
                          type="button"
                          data-testid={`dispatch-order-${ord.id}`}
                          disabled={dispatchingOrderId === ord.id || !activeDispatchPartner}
                          onClick={() => handleDispatchSingle(ord.id)}
                          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                          <Truck className="w-3.5 h-3.5" />
                          <span>
                            {dispatchingOrderId === ord.id
                              ? t('পাঠানো হচ্ছে...', 'Sending...')
                              : activeDispatchPartner
                              ? lang === 'bn'
                                ? `${activeDispatchPartner.nameBn}-এ পাঠান`
                                : `Send to ${activeDispatchPartner.nameEn}`
                              : t('সক্রিয় কুরিয়ার নেই', 'No Active Courier')}
                          </span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Courier Shipments & Tracking Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <PackageCheck className="w-4 h-4 text-emerald-600" />
            <span>
              {t('কুরিয়ার শিপমেন্ট ও লাইভ ট্র্যাকিং হিস্ট্রি', 'Booked Shipments & Live Tracking')} ({courierShipments.length})
            </span>
          </h4>
        </div>

        {courierShipments.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-500 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
            {t('এখনো কোনো পার্সেল কুরিয়ারে পাঠানো হয়নি।', 'No courier shipments recorded yet.')}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left" data-testid="courier-shipments-table">
              <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 font-bold">
                <tr>
                  <th className="p-3">{t('অর্ডার ও পার্টনার', 'Order & Partner')}</th>
                  <th className="p-3">{t('ট্র্যাকিং / কনসাইনমেন্ট', 'Tracking & Consignment')}</th>
                  <th className="p-3">{t('প্রাপক', 'Recipient')}</th>
                  <th className="p-3">{t('COD (৳)', 'COD')}</th>
                  <th className="p-3">{t('স্ট্যাটাস', 'Delivery Status')}</th>
                  <th className="p-3 text-right">{t('সিঙ্ক ও ট্র্যাক', 'Sync & Track')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {assignUniqueListKeys(courierShipments, 'shipment', s => [s.id, s.trackingCode]).map(({ item: s, key }) => {
                  const trackingUrl = buildCourierTrackingUrl(s.courierCode, s.trackingCode);
                  return (
                    <tr key={key} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                      <td className="p-3">
                        <strong className="font-mono text-slate-900 dark:text-white block">
                          #{s.orderNumber}
                        </strong>
                        <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                          {s.courierName}
                        </span>
                      </td>
                      <td className="p-3 font-mono">
                        <span className="font-bold text-slate-900 dark:text-white block">
                          {s.trackingCode || '—'}
                        </span>
                        <span className="text-[10px] text-slate-500 block">
                          CID: {s.consignmentId || '—'}
                        </span>
                      </td>
                      <td className="p-3">
                        <strong className="block text-slate-800 dark:text-slate-200">{s.recipientName}</strong>
                        <span className="text-[10px] font-mono text-slate-500">{s.recipientPhone}</span>
                      </td>
                      <td className="p-3 font-mono font-bold text-slate-900 dark:text-white">
                        ৳{Number(s.codAmount || 0).toLocaleString()}
                      </td>
                      <td className="p-3">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 uppercase">
                          {s.deliveryStatus}
                        </span>
                        {s.isSimulated && (
                          <span className="ml-1.5 inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                            Sandbox
                          </span>
                        )}
                      </td>
                      <td className="p-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            data-testid={`sync-shipment-${s.id}`}
                            disabled={syncingShipmentId === s.id}
                            onClick={() => handleSyncStatus(s.id)}
                            className="px-2.5 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                          >
                            <RefreshCw
                              className={`w-3 h-3 ${syncingShipmentId === s.id ? 'animate-spin' : ''}`}
                            />
                            <span>{t('সিঙ্ক', 'Sync')}</span>
                          </button>

                          {trackingUrl && (
                            <a
                              href={trackingUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-2.5 py-1 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 rounded-lg text-[11px] font-bold inline-flex items-center gap-1"
                            >
                              <ExternalLink className="w-3 h-3" />
                              <span>{t('ট্র্যাক', 'Track')}</span>
                            </a>
                          )}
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

      {/* Add Extensible Courier Partner Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleCreatePartner}
            className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Truck className="w-4 h-4 text-emerald-600" />
                <span>{t('নতুন কুরিয়ার পার্টনার যুক্ত করুন', 'Add Extensible Courier Partner')}</span>
              </h4>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                {t('প্রিসেট নির্বাচন করুন (ভবিষ্যৎ কুরিয়ার)', 'Quick Courier Preset')}
              </label>
              <div className="flex flex-wrap gap-2">
                {(['pathao', 'redx', 'paperfly', 'custom_webhook'] as const).map(key => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => applyNewPreset(key)}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer ${
                      newPresetKey === key
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {COURIER_ADAPTER_REGISTRY[key].nameEn}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {t('পার্টনার কোড (Unique)', 'Partner Code')}
                </label>
                <input
                  type="text"
                  required
                  data-testid="new-courier-code-input"
                  value={newCode}
                  onChange={e => setNewCode(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {t('অ্যাডাপ্টার ধরন', 'Adapter Type')}
                </label>
                <select
                  value={newAdapterType}
                  onChange={e => setNewAdapterType(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl dark:text-white"
                >
                  <option value="custom_webhook">Custom REST / Webhook Adapter</option>
                  <option value="steadfast">Steadfast (Packzy v1)</option>
                  <option value="pathao">Pathao Courier (Aladdin v1)</option>
                  <option value="redx">RedX Logistics (OpenAPI)</option>
                  <option value="paperfly">Paperfly Delivery</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {t('নাম (বাংলা)', 'Name (BN)')}
                </label>
                <input
                  type="text"
                  required
                  value={newNameBn}
                  onChange={e => setNewNameBn(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {t('নাম (ইংরেজি)', 'Name (EN)')}
                </label>
                <input
                  type="text"
                  required
                  value={newNameEn}
                  onChange={e => setNewNameEn(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                API Base URL
              </label>
              <input
                type="url"
                required
                value={newBaseUrl}
                onChange={e => setNewBaseUrl(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl dark:text-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  API_KEY ({t('ঐচ্ছিক', 'Optional')})
                </label>
                <input
                  type="password"
                  value={newApiKey}
                  onChange={e => setNewApiKey(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  API_SECRET ({t('ঐচ্ছিক', 'Optional')})
                </label>
                <input
                  type="password"
                  value={newApiSecret}
                  onChange={e => setNewApiSecret(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl dark:text-white"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold cursor-pointer"
              >
                {t('বাতিল', 'Cancel')}
              </button>
              <button
                type="submit"
                data-testid="submit-new-courier-btn"
                disabled={isAddingCourier}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {isAddingCourier ? t('সংরক্ষণ হচ্ছে...', 'Saving...') : t('যুক্ত করুন', 'Create Partner')}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
