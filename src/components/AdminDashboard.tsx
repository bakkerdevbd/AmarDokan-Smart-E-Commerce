import React, { useState, useMemo } from 'react';
import { useStore } from '../context/StoreContext';
import { AdminPagesPanel } from './AdminPagesPanel';
import { AdminCouponsPanel } from './AdminCouponsPanel';
import { AdminOfferPopupPanel } from './AdminOfferPopupPanel';
import { AdminLowStockBell, AdminLowStockOverviewCard } from './AdminLowStockPanel';
import { TrustCheckoutBadge } from './TrustCheckoutBadge';
import {
  Palette,
  Layout,
  Grid,
  Plus,
  Trash2,
  Eye,
  CheckCircle,
  Package,
  Layers,
  ArrowUpDown,
  Laptop,
  Smartphone,
  Save,
  Moon,
  Sun,
  Shield,
  ShieldCheck,
  ShoppingBag,
  TrendingUp,
  Boxes,
  Tag,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Edit,
  RotateCcw,
  AlertTriangle,
  Lock,
  Star,
  Image as ImageIcon,
  FolderTree,
  X,
  Check,
  RefreshCw,
  CreditCard,
  Printer,
  Key,
  EyeOff,
  Power,
  Globe,
  LayoutDashboard,
  Menu,
  ArrowRight,
  Calendar,
  DollarSign,
  Activity,
  FileText,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Sliders,
  Users,
  MessageSquare,
  Phone,
  ShieldAlert,
  UserCheck,
  UserX,
  Send,
  Upload,
  LogOut,
  Settings,
  ArrowUp,
  ArrowDown,
  GripVertical,
  Type,
  Tablet,
  ZoomIn,
  MapPin,
  Bell,
  Mail,
  Truck,
  Download
} from 'lucide-react';
import {
  GridColumns,
  DisplayMode,
  HomepageSectionConfig,
  ProductVariant,
  Product,
  Category,
  PaymentGatewayConfig,
  DeliveryDistrict,
  Banner,
  BreakpointTypography,
  ResponsiveTypographyConfig,
  ThemeElementColors,
  OrderNotificationRules,
  OrderStatusKey,
  BundleConfig,
  BulkDiscountConfig,
  ProductCustomizationConfig,
  Order
} from '../types/ecommerce';
import { GatewayLogo } from './PaymentLogos';
import { AdminProductModal } from './AdminProductModal';
import { AdminCategoryModal, AdminDistrictModal, AdminGatewayModal, AdminSectionModal } from './AdminModals';
import { CourierPanel } from './CourierPanel';
import { translateOrderStatus } from '../utils/localization';
import { assignUniqueListKeys } from '../utils/inventory';
import { isImageOnlyBanner } from '../utils/heroBanner';
import { resolveDefaultActiveCourier } from '../utils/courier';
import { isValidYouTubeUrl } from '../utils/youtube';
import {
  calculateBundlePricing,
  DEFAULT_BULK_DISCOUNT_CONFIG,
  DEFAULT_BUNDLE_CONFIG,
} from '../utils/bundlePricing';
import {
  DEFAULT_CUSTOMIZATION_CONFIG,
  sanitizeCustomizationConfig,
} from '../utils/customization';
import {
  buildDirectWhatsappOrderMessage,
  DEFAULT_WHATSAPP_ORDER_LABEL_BN,
  DEFAULT_WHATSAPP_ORDER_LABEL_EN,
  DEFAULT_WHATSAPP_ORDER_TEMPLATE_BN,
  DEFAULT_WHATSAPP_ORDER_TEMPLATE_EN,
  normalizeWhatsappPhone,
  WHATSAPP_ORDER_PLACEHOLDERS,
} from '../utils/whatsappOrder';
import {
  DEFAULT_LOW_STOCK_THRESHOLD,
  resolveLowStockThreshold,
  sanitizeLowStockThreshold,
} from '../utils/lowStock';
import {
  ALL_ORDER_STATUSES,
  DEFAULT_ORDER_NOTIFICATION_RULES,
  mergeOrderNotificationRules,
} from '../utils/notifications';
import {
  DEFAULT_ACCENT_COLOR,
  DEFAULT_ELEMENT_COLORS,
  DEFAULT_PRIMARY_COLOR,
  DEFAULT_TYPOGRAPHY,
  mergeThemeElementColors,
  mergeThemeTypography,
  normalizeHexColor
} from '../utils/themePalette';

export const AdminDashboard: React.FC = () => {
  const {
    theme,
    updateTheme,
    toggleThemeMode,
    sections,
    updateSection,
    addSection,
    deleteSection,
    products,
    activeProducts,
    trashProducts,
    addProduct,
    updateProduct,
    softDeleteProduct,
    restoreProduct,
    permanentDeleteProduct,
    categories,
    addCategory,
    updateCategory,
    deleteCategory,
    reorderCategories,
    reorderCategoryProducts,
    orders,
    updateOrderStatus,
    paymentGateways,
    fetchPaymentGateways,
    addPaymentGateway,
    updatePaymentGateway,
    deletePaymentGateway,
    reorderPaymentGateways,
    deliveryDistricts,
    addDistrict,
    updateDistrict,
    deleteDistrict,
    reorderDistricts,
    banners,
    activeBanners,
    fetchBanners,
    addBanner,
    updateBanner,
    deleteBanner,
    setViewingInvoiceOrder,
    setCurrentView,
    user,
    allUsers,
    fetchAllUsers,
    updateUserRole,
    updateUserStatus,
    deleteUser,
    storeSettings,
    updateStoreSettings,
    getWhatsAppInvoiceLinks,
    notificationLogs,
    fetchNotificationLogs,
    sendTestNotification,
    resendOrderNotifications,
    courierProviders,
    courierShipments,
    dispatchOrderToCourier,
    coupons,
    offerPopups,
    setIsAuthModalOpen,
    setAuthModalMode,
    loginWithCredentials,
    logout,
    lang,
    setLang,
    t
  } = useStore();

  const currentTypography = useMemo(
    () => mergeThemeTypography(theme.typography),
    [theme.typography]
  );
  const currentElementColors = useMemo(
    () => mergeThemeElementColors(theme.elementColors),
    [theme.elementColors]
  );

  const handleTypographyChange = (
    breakpoint: keyof ResponsiveTypographyConfig,
    tag: keyof BreakpointTypography,
    rawVal: string
  ) => {
    const parsed = Number(rawVal);
    if (!Number.isFinite(parsed)) return;
    const clamped = Math.max(10, Math.min(72, Math.round(parsed)));
    const nextTypography: ResponsiveTypographyConfig = {
      ...currentTypography,
      [breakpoint]: {
        ...currentTypography[breakpoint],
        [tag]: clamped,
      },
    };
    updateTheme({ typography: nextTypography });
  };

  const handleElementColorChange = (key: keyof ThemeElementColors, value: string) => {
    const normalized = normalizeHexColor(value, DEFAULT_ELEMENT_COLORS[key]);
    const nextColors: ThemeElementColors = {
      ...currentElementColors,
      [key]: normalized,
    };
    updateTheme({ elementColors: nextColors });
  };

  // Navigation State
  const [activeTab, setActiveTab] = useState<
    'overview' | 'products' | 'categories' | 'orders' | 'coupons' | 'offers' | 'couriers' | 'districts' | 'payments' | 'banners' | 'sections' | 'pages' | 'theme' | 'users' | 'settings'
  >('overview');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [productSubTab, setProductSubTab] = useState<'active' | 'sorting' | 'trash'>('active');
  const [sortingCategorySlug, setSortingCategorySlug] = useState<string>('');
  const [productListCategoryFilter, setProductListCategoryFilter] = useState<string>('all');
  const [draggedCategorySlug, setDraggedCategorySlug] = useState<string | null>(null);
  const [draggedProductId, setDraggedProductId] = useState<string | null>(null);
  const [draggedGatewayId, setDraggedGatewayId] = useState<number | null>(null);
  const [draggedDistrictId, setDraggedDistrictId] = useState<number | null>(null);

  // User Management State
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState<'all' | 'admin' | 'customer'>('all');
  const [userStatusFilter, setUserStatusFilter] = useState<'all' | 'active' | 'blocked'>('all');
  const [isAddUserModalOpen, setIsAddUserModalOpen] = useState(false);
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('');
  const [newUserRole, setNewUserRole] = useState<'admin' | 'customer'>('customer');
  const [newUserPhone, setNewUserPhone] = useState('');
  const [newUserAddress, setNewUserAddress] = useState('');
  const [newUserDistrict, setNewUserDistrict] = useState('ঢাকা (Dhaka)');
  const [userActionMsg, setUserActionMsg] = useState<string | null>(null);

  // Store Settings / WhatsApp Notification State
  const [settingsWhatsappNumbers, setSettingsWhatsappNumbers] = useState(storeSettings?.adminWhatsappNumbers || '01712345678, 01812345678');
  const [settingsSenderName, setSettingsSenderName] = useState(storeSettings?.senderName || 'AmarDokan Online Store');
  const [settingsSupportPhone, setSettingsSupportPhone] = useState(storeSettings?.supportPhone || '09612-000000');
  const [settingsAutoOpen, setSettingsAutoOpen] = useState(storeSettings?.autoOpenWhatsapp ?? true);
  const [settingsWhatsappEnabled, setSettingsWhatsappEnabled] = useState(storeSettings?.isWhatsappEnabled ?? true);
  const [settingsProductZoomEnabled, setSettingsProductZoomEnabled] = useState(storeSettings?.isProductZoomEnabled ?? true);
  const [settingsSocialLoginEnabled, setSettingsSocialLoginEnabled] = useState(storeSettings?.isSocialLoginEnabled ?? true);
  const [settingsGoogleLoginEnabled, setSettingsGoogleLoginEnabled] = useState(storeSettings?.isGoogleLoginEnabled ?? true);
  const [settingsFacebookLoginEnabled, setSettingsFacebookLoginEnabled] = useState(storeSettings?.isFacebookLoginEnabled ?? true);
  const [settingsAppleLoginEnabled, setSettingsAppleLoginEnabled] = useState(storeSettings?.isAppleLoginEnabled ?? true);
  const [settingsGaId, setSettingsGaId] = useState(storeSettings?.googleAnalyticsId || '');
  const [settingsGaEnabled, setSettingsGaEnabled] = useState(storeSettings?.isGoogleAnalyticsEnabled ?? false);
  const [settingsFbPixelId, setSettingsFbPixelId] = useState(storeSettings?.facebookPixelId || '');
  const [settingsFbPixelEnabled, setSettingsFbPixelEnabled] = useState(storeSettings?.isFacebookPixelEnabled ?? false);
  const [settingsBundleEnabled, setSettingsBundleEnabled] = useState(storeSettings?.isBundleEnabled ?? true);
  const [settingsBulkSavingsEnabled, setSettingsBulkSavingsEnabled] = useState(storeSettings?.isBulkSavingsEnabled ?? true);
  const [settingsTrustBadgeEnabled, setSettingsTrustBadgeEnabled] = useState(storeSettings?.isTrustBadgeEnabled ?? true);
  const [settingsCustomizationEnabled, setSettingsCustomizationEnabled] = useState(storeSettings?.isCustomizationEnabled ?? true);
  const [settingsDirectWhatsappEnabled, setSettingsDirectWhatsappEnabled] = useState(storeSettings?.isDirectWhatsappOrderEnabled ?? true);
  const [settingsDirectWhatsappNumber, setSettingsDirectWhatsappNumber] = useState(storeSettings?.directWhatsappOrderNumber || '');
  const [settingsDirectWhatsappLabelBn, setSettingsDirectWhatsappLabelBn] = useState(storeSettings?.directWhatsappOrderLabelBn || DEFAULT_WHATSAPP_ORDER_LABEL_BN);
  const [settingsDirectWhatsappLabelEn, setSettingsDirectWhatsappLabelEn] = useState(storeSettings?.directWhatsappOrderLabelEn || DEFAULT_WHATSAPP_ORDER_LABEL_EN);
  const [settingsDirectWhatsappTemplateBn, setSettingsDirectWhatsappTemplateBn] = useState(storeSettings?.directWhatsappOrderTemplateBn || DEFAULT_WHATSAPP_ORDER_TEMPLATE_BN);
  const [settingsDirectWhatsappTemplateEn, setSettingsDirectWhatsappTemplateEn] = useState(storeSettings?.directWhatsappOrderTemplateEn || DEFAULT_WHATSAPP_ORDER_TEMPLATE_EN);
  const [settingsLowStockAlertsEnabled, setSettingsLowStockAlertsEnabled] = useState(storeSettings?.isLowStockAlertsEnabled ?? true);
  const [settingsLowStockThreshold, setSettingsLowStockThreshold] = useState(String(storeSettings?.lowStockThreshold ?? DEFAULT_LOW_STOCK_THRESHOLD));
  const [settingsTrustBadgeTitleBn, setSettingsTrustBadgeTitleBn] = useState(storeSettings?.trustBadgeTitleBn || '১০০% নিরাপদ ও সুরক্ষিত চেকআউট গ্যারান্টি');
  const [settingsTrustBadgeTitleEn, setSettingsTrustBadgeTitleEn] = useState(storeSettings?.trustBadgeTitleEn || 'Guaranteed Safe Checkout');
  const [settingsTrustBadgeSubtitleBn, setSettingsTrustBadgeSubtitleBn] = useState(storeSettings?.trustBadgeSubtitleBn || '২৫৬-বিট SSL এনক্রিপ্টেড পেমেন্ট · ১০০% জেনুইন পণ্য ও মানি-ব্যাক সুরক্ষা');
  const [settingsTrustBadgeSubtitleEn, setSettingsTrustBadgeSubtitleEn] = useState(storeSettings?.trustBadgeSubtitleEn || '256-Bit SSL Encrypted Payment · 100% Authentic Products & Buyer Protection');

  // Multi-Channel Notification States (SMS, WhatsApp API, Email SMTP & Per-Status Rules)
  const [settingsSmsEnabled, setSettingsSmsEnabled] = useState(storeSettings?.isSmsEnabled ?? true);
  const [settingsSmsProvider, setSettingsSmsProvider] = useState<string>(storeSettings?.smsProvider || 'bulksmsbd');
  const [settingsSmsApiUrl, setSettingsSmsApiUrl] = useState(storeSettings?.smsApiUrl || '');
  const [settingsSmsSenderId, setSettingsSmsSenderId] = useState(storeSettings?.smsSenderId || '');
  const [settingsSmsAccountSid, setSettingsSmsAccountSid] = useState(storeSettings?.smsAccountSid || '');
  const [settingsSmsApiKey, setSettingsSmsApiKey] = useState('');
  const [settingsSmsApiSecret, setSettingsSmsApiSecret] = useState('');
  const [settingsWhatsappProvider, setSettingsWhatsappProvider] = useState<string>(storeSettings?.whatsappProvider || 'meta_cloud');
  const [settingsWhatsappPhoneNumberId, setSettingsWhatsappPhoneNumberId] = useState(storeSettings?.whatsappPhoneNumberId || '');
  const [settingsWhatsappApiUrl, setSettingsWhatsappApiUrl] = useState(storeSettings?.whatsappApiUrl || '');
  const [settingsWhatsappApiToken, setSettingsWhatsappApiToken] = useState('');
  const [settingsWhatsappNotifyAdmin, setSettingsWhatsappNotifyAdmin] = useState(storeSettings?.whatsappNotifyAdmin ?? false);
  const [settingsEmailEnabled, setSettingsEmailEnabled] = useState(storeSettings?.isEmailEnabled ?? true);
  const [settingsSmtpHost, setSettingsSmtpHost] = useState(storeSettings?.smtpHost || '');
  const [settingsSmtpPort, setSettingsSmtpPort] = useState(String(storeSettings?.smtpPort || 587));
  const [settingsSmtpEncryption, setSettingsSmtpEncryption] = useState<string>(storeSettings?.smtpEncryption || 'tls');
  const [settingsSmtpUser, setSettingsSmtpUser] = useState(storeSettings?.smtpUser || '');
  const [settingsSmtpPass, setSettingsSmtpPass] = useState('');
  const [settingsSmtpFromEmail, setSettingsSmtpFromEmail] = useState(storeSettings?.smtpFromEmail || '');
  const [settingsSmtpFromName, setSettingsSmtpFromName] = useState(storeSettings?.smtpFromName || '');
  const [settingsSmtpReplyTo, setSettingsSmtpReplyTo] = useState(storeSettings?.smtpReplyTo || '');
  const [showSmsKey, setShowSmsKey] = useState(false);
  const [showSmsSecret, setShowSmsSecret] = useState(false);
  const [showWhatsappToken, setShowWhatsappToken] = useState(false);
  const [showSmtpPass, setShowSmtpPass] = useState(false);
  const [expandedRuleStatus, setExpandedRuleStatus] = useState<OrderStatusKey | null>(null);
  const [savingNotifications, setSavingNotifications] = useState(false);
  const [settingsOrderRules, setSettingsOrderRules] = useState<OrderNotificationRules>(() =>
    mergeOrderNotificationRules(storeSettings?.orderNotificationRules)
  );
  const [testSmsRecipient, setTestSmsRecipient] = useState('01712345678');
  const [testWhatsappRecipient, setTestWhatsappRecipient] = useState('01712345678');
  const [testEmailRecipient, setTestEmailRecipient] = useState('customer@example.com');
  const [testingChannel, setTestingChannel] = useState<'sms' | 'whatsapp' | 'email' | null>(null);

  const [settingsSaveMsg, setSettingsSaveMsg] = useState<string | null>(null);
  const [sendingTestWhatsapp, setSendingTestWhatsapp] = useState(false);

  // Delivery Districts CRUD states
  const [isDistrictModalOpen, setIsDistrictModalOpen] = useState(false);
  const [editingDistrict, setEditingDistrict] = useState<DeliveryDistrict | null>(null);
  const [dNameBn, setDNameBn] = useState('');
  const [dNameEn, setDNameEn] = useState('');
  const [dCharge, setDCharge] = useState('120');
  const [dIsActive, setDIsActive] = useState(true);
  const [confirmDeleteDistrictId, setConfirmDeleteDistrictId] = useState<number | null>(null);

  // Payment Gateway Settings states
  const [editingGateway, setEditingGateway] = useState<PaymentGatewayConfig | null>(null);
  const [isAddingGateway, setIsAddingGateway] = useState(false);
  const [gwNameBn, setGwNameBn] = useState('');
  const [gwNameEn, setGwNameEn] = useState('');
  const [gwCode, setGwCode] = useState('');
  const [gwType, setGwType] = useState('mobile_banking');
  const [gwIsActive, setGwIsActive] = useState(true);
  const [gwIsSandbox, setGwIsSandbox] = useState(true);
  const [gwMerchantNumber, setGwMerchantNumber] = useState('');
  const [gwStoreId, setGwStoreId] = useState('');
  const [gwPublicKey, setGwPublicKey] = useState('');
  const [gwPrivateKey, setGwPrivateKey] = useState('');
  const [gwInstructionsBn, setGwInstructionsBn] = useState('');
  const [gwInstructionsEn, setGwInstructionsEn] = useState('');
  const [gwChargePercent, setGwChargePercent] = useState('0.00');
  const [visibleSecrets, setVisibleSecrets] = useState<Record<number, boolean>>({});

  // Banner Management states
  const [editingBanner, setEditingBanner] = useState<Banner | null>(null);
  const [isAddingBanner, setIsAddingBanner] = useState(false);
  const [bTitleBn, setBTitleBn] = useState('');
  const [bTitleEn, setBTitleEn] = useState('');
  const [bSubtitleBn, setBSubtitleBn] = useState('');
  const [bSubtitleEn, setBSubtitleEn] = useState('');
  const [bBadgeBn, setBBadgeBn] = useState('');
  const [bBadgeEn, setBBadgeEn] = useState('');
  const [bImageUrl, setBImageUrl] = useState('');
  const [bLinkUrl, setBLinkUrl] = useState('#store-sections');
  const [bButtonTextBn, setBButtonTextBn] = useState('কালেকশন এক্সপ্লোর করুন');
  const [bButtonTextEn, setBButtonTextEn] = useState('Explore Collections');
  const [bImageOnly, setBImageOnly] = useState(false);
  const [bIsActive, setBIsActive] = useState(true);
  const [bPosition, setBPosition] = useState(1);

  // Dedicated Admin Login State
  const [adminEmailInput, setAdminEmailInput] = useState('');
  const [adminPassInput, setAdminPassInput] = useState('');
  const [adminLoginLoading, setAdminLoginLoading] = useState(false);
  const [adminLoginError, setAdminLoginError] = useState<string | null>(null);

  // Form states for add/edit section
  const [isAddSectionModalOpen, setIsAddSectionModalOpen] = useState(false);
  const [editingSection, setEditingSection] = useState<HomepageSectionConfig | null>(null);
  const [newSecTitleBn, setNewSecTitleBn] = useState('');
  const [newSecTitleEn, setNewSecTitleEn] = useState('');
  const [newSecSubtitleBn, setNewSecSubtitleBn] = useState('');
  const [newSecSubtitleEn, setNewSecSubtitleEn] = useState('');
  const [newSecType, setNewSecType] = useState<'category_products' | 'just_for_you' | 'top_selling' | 'new_arrivals' | 'custom'>('category_products');
  const [newSecCategory, setNewSecCategory] = useState(categories[0]?.id || '');
  const [newSecShowSubtitle, setNewSecShowSubtitle] = useState(true);
  const [newSecShowProducts, setNewSecShowProducts] = useState(true);
  const [newSecColumns, setNewSecColumns] = useState<GridColumns>(6);
  const [newSecLimit, setNewSecLimit] = useState(10);
  const [newSecDisplayMode, setNewSecDisplayMode] = useState<DisplayMode>('grid');
  const [newSecShowViewAll, setNewSecShowViewAll] = useState(true);

  // Inline modal / confirmation states (avoiding window.alert/confirm/open)
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [confirmDeleteUserId, setConfirmDeleteUserId] = useState<number | null>(null);
  const [confirmDeleteCatSlug, setConfirmDeleteCatSlug] = useState<string | null>(null);
  const [confirmDeleteGatewayId, setConfirmDeleteGatewayId] = useState<number | null>(null);
  const [confirmDeleteSectionId, setConfirmDeleteSectionId] = useState<string | null>(null);
  const [addUserError, setAddUserError] = useState<string | null>(null);
  const [waDispatchModal, setWaDispatchModal] = useState<{
    orderNumber: string;
    customerLink: string | null;
    adminLinks: Array<{ phone: string; url: string }>;
  } | null>(null);
  const [viewingOrderCustomization, setViewingOrderCustomization] = useState<Order | null>(null);

  // Form states for Product Add / Edit
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [productModalTab, setProductModalTab] = useState<'basic' | 'rating' | 'images' | 'variants' | 'bundle' | 'customize' | 'seo'>('basic');
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [pNameBn, setPNameBn] = useState('');
  const [pNameEn, setPNameEn] = useState('');
  const [pDescBn, setPDescBn] = useState('উচ্চমানের প্রিমিয়াম কাঁচামাল দিয়ে তৈরি। দীর্ঘস্থায়ী এবং আধুনিক ডিজাইনের নিশ্চয়তা।');
  const [pDescEn, setPDescEn] = useState('Crafted from premium durable materials with contemporary styling and warranty.');
  const [pPrice, setPPrice] = useState(2500);
  const [pCompareAtPrice, setPCompareAtPrice] = useState<number | ''>('');
  const [pCategory, setPCategory] = useState(categories[0]?.id || '');
  const [pStock, setPStock] = useState(50);
  const [pRating, setPRating] = useState<number>(4.8);
  const [pReviewCount, setPReviewCount] = useState<number>(50);
  const [pSalesCount, setPSalesCount] = useState<number>(120);
  const [pTotalSeen, setPTotalSeen] = useState<number>(0);
  const [pTodaySeen, setPTodaySeen] = useState<number>(0);
  const [pShowSeenStats, setPShowSeenStats] = useState<boolean>(true);
  const [pMetaTitle, setPMetaTitle] = useState('');
  const [pMetaDescription, setPMetaDescription] = useState('');
  const [pMetaKeywords, setPMetaKeywords] = useState('');
  const [pImages, setPImages] = useState<string[]>([
    'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=800&q=80',
  ]);
  const [pPrimaryImage, setPPrimaryImage] = useState<string>(
    'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=800&q=80'
  );
  const [newImageUrl, setNewImageUrl] = useState('');
  const [pVideoUrl, setPVideoUrl] = useState('');

  // Variants state
  const [pHasVariants, setPHasVariants] = useState(true);
  const [pOption1LabelBn, setPOption1LabelBn] = useState('কালার');
  const [pOption1LabelEn, setPOption1LabelEn] = useState('Color');
  const [pOption2LabelBn, setPOption2LabelBn] = useState('সাইজ');
  const [pOption2LabelEn, setPOption2LabelEn] = useState('Size');
  const [pAvailableColors, setPAvailableColors] = useState<string[]>(['কালো (Black)', 'সাদা (White)', 'নেভি ব্লু (Navy)']);
  const [pAvailableSizes, setPAvailableSizes] = useState<string[]>(['M', 'L', 'XL']);
  const [pNewColor, setPNewColor] = useState('');
  const [pNewSize, setPNewSize] = useState('');
  const [pVariants, setPVariants] = useState<ProductVariant[]>([
    { id: 'v-m', name: 'M Size', size: 'M', price: 2500, stock: 20, sku: 'PROD-M' },
    { id: 'v-l', name: 'L Size', size: 'L', price: 2700, stock: 20, sku: 'PROD-L' },
    { id: 'v-xl', name: 'XL Size', size: 'XL', price: 2900, stock: 10, sku: 'PROD-XL' },
  ]);
  const [pIsNewArrival, setPIsNewArrival] = useState(true);
  const [pIsTopSelling, setPIsTopSelling] = useState(false);
  const [pIsJustForYou, setPIsJustForYou] = useState(true);
  const [pProductType, setPProductType] = useState<'simple' | 'bundle'>('simple');
  const [pBundleConfig, setPBundleConfig] = useState<BundleConfig>(DEFAULT_BUNDLE_CONFIG);
  const [pBulkDiscountConfig, setPBulkDiscountConfig] = useState<BulkDiscountConfig>(DEFAULT_BULK_DISCOUNT_CONFIG);
  const [pCustomizationConfig, setPCustomizationConfig] = useState<ProductCustomizationConfig>(DEFAULT_CUSTOMIZATION_CONFIG);

  // Dynamic Store Settings & SEO States
  const [settingsLogoUrl, setSettingsLogoUrl] = useState(storeSettings?.logoUrl || '');
  const [settingsFaviconUrl, setSettingsFaviconUrl] = useState(storeSettings?.faviconUrl || '');
  const [settingsStoreNameBn, setSettingsStoreNameBn] = useState(storeSettings?.storeNameBn || 'আমারদোকান');
  const [settingsStoreNameEn, setSettingsStoreNameEn] = useState(storeSettings?.storeNameEn || 'AmarDokan');
  const [settingsStoreSloganBn, setSettingsStoreSloganBn] = useState(storeSettings?.storeSloganBn || 'নেক্সট-জেন ই-কমার্স শপ');
  const [settingsStoreSloganEn, setSettingsStoreSloganEn] = useState(storeSettings?.storeSloganEn || 'Next-Gen E-Commerce');
  const [settingsTopBarNoticeBn, setSettingsTopBarNoticeBn] = useState(storeSettings?.topBarNoticeBn || '⚡ সারা বাংলাদেশে ফ্রি ডেলিভারি (৳২৫০০+ অর্ডারে)');
  const [settingsTopBarNoticeEn, setSettingsTopBarNoticeEn] = useState(storeSettings?.topBarNoticeEn || '⚡ Free Delivery Nationwide over ৳2,500');
  const [settingsTopBarSubNoticeBn, setSettingsTopBarSubNoticeBn] = useState(storeSettings?.topBarSubNoticeBn || 'bKash, Nagad, Rocket, Upay, Bangla QR ও SSLCommerz সাপোর্টেড');
  const [settingsTopBarSubNoticeEn, setSettingsTopBarSubNoticeEn] = useState(storeSettings?.topBarSubNoticeEn || 'bKash, Nagad, Rocket, Upay, Bangla QR & SSLCommerz Supported');
  const [settingsMetaTitleBn, setSettingsMetaTitleBn] = useState(storeSettings?.metaTitleBn || '');
  const [settingsMetaTitleEn, setSettingsMetaTitleEn] = useState(storeSettings?.metaTitleEn || '');
  const [settingsMetaDescriptionBn, setSettingsMetaDescriptionBn] = useState(storeSettings?.metaDescriptionBn || '');
  const [settingsMetaDescriptionEn, setSettingsMetaDescriptionEn] = useState(storeSettings?.metaDescriptionEn || '');
  const [settingsMetaKeywords, setSettingsMetaKeywords] = useState(storeSettings?.metaKeywords || '');

  // Keep settings state in sync when storeSettings loads
  React.useEffect(() => {
    if (storeSettings) {
      if (storeSettings.adminWhatsappNumbers) setSettingsWhatsappNumbers(storeSettings.adminWhatsappNumbers);
      if (storeSettings.senderName) setSettingsSenderName(storeSettings.senderName);
      if (storeSettings.supportPhone) setSettingsSupportPhone(storeSettings.supportPhone);
      if (storeSettings.isWhatsappEnabled !== undefined) setSettingsWhatsappEnabled(storeSettings.isWhatsappEnabled);
      if (storeSettings.autoOpenWhatsapp !== undefined) setSettingsAutoOpen(storeSettings.autoOpenWhatsapp);
      if (storeSettings.isProductZoomEnabled !== undefined) setSettingsProductZoomEnabled(storeSettings.isProductZoomEnabled);
      if (storeSettings.isSocialLoginEnabled !== undefined) setSettingsSocialLoginEnabled(storeSettings.isSocialLoginEnabled);
      if (storeSettings.isGoogleLoginEnabled !== undefined) setSettingsGoogleLoginEnabled(storeSettings.isGoogleLoginEnabled);
      if (storeSettings.isFacebookLoginEnabled !== undefined) setSettingsFacebookLoginEnabled(storeSettings.isFacebookLoginEnabled);
      if (storeSettings.isAppleLoginEnabled !== undefined) setSettingsAppleLoginEnabled(storeSettings.isAppleLoginEnabled);
      if (storeSettings.googleAnalyticsId !== undefined) setSettingsGaId(storeSettings.googleAnalyticsId || '');
      if (storeSettings.isGoogleAnalyticsEnabled !== undefined) setSettingsGaEnabled(storeSettings.isGoogleAnalyticsEnabled);
      if (storeSettings.facebookPixelId !== undefined) setSettingsFbPixelId(storeSettings.facebookPixelId || '');
      if (storeSettings.isFacebookPixelEnabled !== undefined) setSettingsFbPixelEnabled(storeSettings.isFacebookPixelEnabled);
      if (storeSettings.isSmsEnabled !== undefined) setSettingsSmsEnabled(storeSettings.isSmsEnabled);
      if (storeSettings.smsProvider) setSettingsSmsProvider(storeSettings.smsProvider);
      if (storeSettings.smsApiUrl !== undefined) setSettingsSmsApiUrl(storeSettings.smsApiUrl || '');
      if (storeSettings.smsSenderId !== undefined) setSettingsSmsSenderId(storeSettings.smsSenderId || '');
      if (storeSettings.smsAccountSid !== undefined) setSettingsSmsAccountSid(storeSettings.smsAccountSid || '');
      if (storeSettings.whatsappProvider) setSettingsWhatsappProvider(storeSettings.whatsappProvider);
      if (storeSettings.whatsappPhoneNumberId !== undefined) setSettingsWhatsappPhoneNumberId(storeSettings.whatsappPhoneNumberId || '');
      if (storeSettings.whatsappApiUrl !== undefined) setSettingsWhatsappApiUrl(storeSettings.whatsappApiUrl || '');
      if (storeSettings.whatsappNotifyAdmin !== undefined) setSettingsWhatsappNotifyAdmin(storeSettings.whatsappNotifyAdmin);
      if (storeSettings.isEmailEnabled !== undefined) setSettingsEmailEnabled(storeSettings.isEmailEnabled);
      if (storeSettings.smtpHost !== undefined) setSettingsSmtpHost(storeSettings.smtpHost || '');
      if (storeSettings.smtpPort !== undefined) setSettingsSmtpPort(String(storeSettings.smtpPort || 587));
      if (storeSettings.smtpEncryption) setSettingsSmtpEncryption(storeSettings.smtpEncryption);
      if (storeSettings.smtpUser !== undefined) setSettingsSmtpUser(storeSettings.smtpUser || '');
      if (storeSettings.smtpFromEmail !== undefined) setSettingsSmtpFromEmail(storeSettings.smtpFromEmail || '');
      if (storeSettings.smtpFromName !== undefined) setSettingsSmtpFromName(storeSettings.smtpFromName || '');
      if (storeSettings.smtpReplyTo !== undefined) setSettingsSmtpReplyTo(storeSettings.smtpReplyTo || '');
      if (storeSettings.orderNotificationRules) setSettingsOrderRules(mergeOrderNotificationRules(storeSettings.orderNotificationRules));
      if (storeSettings.logoUrl !== undefined) setSettingsLogoUrl(storeSettings.logoUrl || '');
      if (storeSettings.faviconUrl !== undefined) setSettingsFaviconUrl(storeSettings.faviconUrl || '');
      if (storeSettings.storeNameBn) setSettingsStoreNameBn(storeSettings.storeNameBn);
      if (storeSettings.storeNameEn) setSettingsStoreNameEn(storeSettings.storeNameEn);
      if (storeSettings.storeSloganBn) setSettingsStoreSloganBn(storeSettings.storeSloganBn);
      if (storeSettings.storeSloganEn) setSettingsStoreSloganEn(storeSettings.storeSloganEn);
      if (storeSettings.topBarNoticeBn) setSettingsTopBarNoticeBn(storeSettings.topBarNoticeBn);
      if (storeSettings.topBarNoticeEn) setSettingsTopBarNoticeEn(storeSettings.topBarNoticeEn);
      if (storeSettings.topBarSubNoticeBn) setSettingsTopBarSubNoticeBn(storeSettings.topBarSubNoticeBn);
      if (storeSettings.topBarSubNoticeEn) setSettingsTopBarSubNoticeEn(storeSettings.topBarSubNoticeEn);
      if (storeSettings.metaTitleBn !== undefined) setSettingsMetaTitleBn(storeSettings.metaTitleBn || '');
      if (storeSettings.metaTitleEn !== undefined) setSettingsMetaTitleEn(storeSettings.metaTitleEn || '');
      if (storeSettings.metaDescriptionBn !== undefined) setSettingsMetaDescriptionBn(storeSettings.metaDescriptionBn || '');
      if (storeSettings.metaDescriptionEn !== undefined) setSettingsMetaDescriptionEn(storeSettings.metaDescriptionEn || '');
      if (storeSettings.metaKeywords !== undefined) setSettingsMetaKeywords(storeSettings.metaKeywords || '');
      if (storeSettings.isBundleEnabled !== undefined) setSettingsBundleEnabled(storeSettings.isBundleEnabled);
      if (storeSettings.isBulkSavingsEnabled !== undefined) setSettingsBulkSavingsEnabled(storeSettings.isBulkSavingsEnabled);
      if (storeSettings.isTrustBadgeEnabled !== undefined) setSettingsTrustBadgeEnabled(storeSettings.isTrustBadgeEnabled);
      if (storeSettings.isCustomizationEnabled !== undefined) setSettingsCustomizationEnabled(storeSettings.isCustomizationEnabled);
      if (storeSettings.isDirectWhatsappOrderEnabled !== undefined) setSettingsDirectWhatsappEnabled(storeSettings.isDirectWhatsappOrderEnabled);
      if (storeSettings.directWhatsappOrderNumber !== undefined) setSettingsDirectWhatsappNumber(storeSettings.directWhatsappOrderNumber || '');
      if (storeSettings.directWhatsappOrderLabelBn !== undefined) setSettingsDirectWhatsappLabelBn(storeSettings.directWhatsappOrderLabelBn || DEFAULT_WHATSAPP_ORDER_LABEL_BN);
      if (storeSettings.directWhatsappOrderLabelEn !== undefined) setSettingsDirectWhatsappLabelEn(storeSettings.directWhatsappOrderLabelEn || DEFAULT_WHATSAPP_ORDER_LABEL_EN);
      if (storeSettings.directWhatsappOrderTemplateBn !== undefined) {
        setSettingsDirectWhatsappTemplateBn(storeSettings.directWhatsappOrderTemplateBn?.trim() ? storeSettings.directWhatsappOrderTemplateBn : DEFAULT_WHATSAPP_ORDER_TEMPLATE_BN);
      }
      if (storeSettings.directWhatsappOrderTemplateEn !== undefined) {
        setSettingsDirectWhatsappTemplateEn(storeSettings.directWhatsappOrderTemplateEn?.trim() ? storeSettings.directWhatsappOrderTemplateEn : DEFAULT_WHATSAPP_ORDER_TEMPLATE_EN);
      }
      if (storeSettings.isLowStockAlertsEnabled !== undefined) {
        setSettingsLowStockAlertsEnabled(storeSettings.isLowStockAlertsEnabled);
      }
      if (storeSettings.lowStockThreshold !== undefined) {
        setSettingsLowStockThreshold(String(sanitizeLowStockThreshold(storeSettings.lowStockThreshold, DEFAULT_LOW_STOCK_THRESHOLD)));
      }
      if (storeSettings.trustBadgeTitleBn !== undefined) setSettingsTrustBadgeTitleBn(storeSettings.trustBadgeTitleBn || '১০০% নিরাপদ ও সুরক্ষিত চেকআউট গ্যারান্টি');
      if (storeSettings.trustBadgeTitleEn !== undefined) setSettingsTrustBadgeTitleEn(storeSettings.trustBadgeTitleEn || 'Guaranteed Safe Checkout');
      if (storeSettings.trustBadgeSubtitleBn !== undefined) setSettingsTrustBadgeSubtitleBn(storeSettings.trustBadgeSubtitleBn || '২৫৬-বিট SSL এনক্রিপ্টেড পেমেন্ট · ১০০% জেনুইন পণ্য ও মানি-ব্যাক সুরক্ষা');
      if (storeSettings.trustBadgeSubtitleEn !== undefined) setSettingsTrustBadgeSubtitleEn(storeSettings.trustBadgeSubtitleEn || '256-Bit SSL Encrypted Payment · 100% Authentic Products & Buyer Protection');
    }
  }, [storeSettings]);

  // Category CRUD states
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [cNameBn, setCNameBn] = useState('');
  const [cNameEn, setCNameEn] = useState('');
  const [cSlug, setCSlug] = useState('');
  const [cIcon, setCIcon] = useState('Package');

  // Deletion feedback message
  const [actionMessage, setActionMessage] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null);

  const showFeedback = (text: string, type: 'success' | 'error' | 'info' = 'info') => {
    setActionMessage({ text, type });
    setTimeout(() => setActionMessage(null), 5000);
  };

  // Dedicated Admin Login Handler
  const handleAdminLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminLoginError(null);
    setAdminLoginLoading(true);
    try {
      const res = await loginWithCredentials(adminEmailInput, adminPassInput);
      if (!res.success) {
        setAdminLoginError(res.error || (lang === 'bn' ? 'অ্যাডমিন লগইন ব্যর্থ হয়েছে। ক্রেডেনশিয়াল পরীক্ষা করুন।' : 'Admin login failed. Please verify credentials.'));
      }
    } catch (err: any) {
      setAdminLoginError(err.message || 'Login error');
    } finally {
      setAdminLoginLoading(false);
    }
  };

  // Product Add / Edit Handlers
  const openAddProductModal = () => {
    setEditingProduct(null);
    setPNameBn('');
    setPNameEn('');
    setPDescBn('উচ্চমানের প্রিমিয়াম কাঁচামাল দিয়ে তৈরি। দীর্ঘস্থায়ী এবং আধুনিক ডিজাইনের নিশ্চয়তা।');
    setPDescEn('Crafted from premium durable materials with contemporary styling and warranty.');
    setPPrice(2500);
    setPCompareAtPrice(2950);
    setPCategory(categories[0]?.id || '');
    setPStock(50);
    setPRating(4.8);
    setPReviewCount(50);
    setPSalesCount(0);
    setPTotalSeen(0);
    setPTodaySeen(0);
    setPShowSeenStats(true);
    setPMetaTitle('');
    setPMetaDescription('');
    setPMetaKeywords('');
    setPImages([
      'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=800&q=80',
    ]);
    setPPrimaryImage('https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=800&q=80');
    setPVideoUrl('');
    setPHasVariants(true);
    setPOption1LabelBn('কালার');
    setPOption1LabelEn('Color');
    setPOption2LabelBn('সাইজ');
    setPOption2LabelEn('Size');
    setPAvailableColors(['কালো (Black)', 'সাদা (White)', 'নেভি ব্লু (Navy)']);
    setPAvailableSizes(['M', 'L', 'XL']);
    setPVariants([
      { id: 'v-m', name: 'M Size', size: 'M', price: 2500, stock: 20, sku: 'PROD-M' },
      { id: 'v-l', name: 'L Size', size: 'L', price: 2700, stock: 20, sku: 'PROD-L' },
      { id: 'v-xl', name: 'XL Size', size: 'XL', price: 2900, stock: 10, sku: 'PROD-XL' },
    ]);
    setPIsNewArrival(true);
    setPIsTopSelling(false);
    setPIsJustForYou(true);
    setPProductType('simple');
    setPBundleConfig(DEFAULT_BUNDLE_CONFIG);
    setPBulkDiscountConfig(DEFAULT_BULK_DISCOUNT_CONFIG);
    setPCustomizationConfig(DEFAULT_CUSTOMIZATION_CONFIG);
    setProductModalTab('basic');
    setIsProductModalOpen(true);
  };

  const openEditProductModal = (prod: Product) => {
    setEditingProduct(prod);
    setPNameBn(prod.name.bn);
    setPNameEn(prod.name.en);
    setPDescBn(prod.description.bn);
    setPDescEn(prod.description.en);
    setPPrice(prod.price);
    setPCompareAtPrice(prod.compareAtPrice || '');
    setPCategory(prod.category);
    setPStock(prod.stock);
    setPRating(Number(prod.rating) || 4.8);
    setPReviewCount(prod.reviewCount || 0);
    setPSalesCount(prod.salesCount || 0);
    setPTotalSeen(prod.totalSeen ?? 0);
    setPTodaySeen(prod.todaySeen ?? 0);
    setPShowSeenStats(prod.showSeenStats !== false);
    setPMetaTitle(prod.metaTitle || '');
    setPMetaDescription(prod.metaDescription || '');
    setPMetaKeywords(prod.metaKeywords || '');
    setPImages(prod.images && prod.images.length > 0 ? prod.images : [prod.image]);
    setPPrimaryImage(prod.image);
    setPVideoUrl(prod.videoUrl || '');
    setPHasVariants(Boolean(prod.hasVariants || (prod.variants && prod.variants.length > 0)));
    setPOption1LabelBn(prod.option1Label?.bn || 'কালার');
    setPOption1LabelEn(prod.option1Label?.en || 'Color');
    setPOption2LabelBn(prod.option2Label?.bn || 'সাইজ');
    setPOption2LabelEn(prod.option2Label?.en || 'Size');
    setPAvailableColors(prod.colors || []);
    setPAvailableSizes(prod.sizes || []);
    setPVariants(prod.variants || []);
    setPIsNewArrival(Boolean(prod.isNewArrival));
    setPIsTopSelling(Boolean(prod.isTopSelling));
    setPIsJustForYou(Boolean(prod.isJustForYou));
    setPProductType(prod.productType === 'bundle' ? 'bundle' : 'simple');
    setPBundleConfig(prod.bundleConfig ? { ...DEFAULT_BUNDLE_CONFIG, ...prod.bundleConfig } : DEFAULT_BUNDLE_CONFIG);
    setPBulkDiscountConfig(prod.bulkDiscountConfig ? { ...DEFAULT_BULK_DISCOUNT_CONFIG, ...prod.bulkDiscountConfig } : DEFAULT_BULK_DISCOUNT_CONFIG);
    setPCustomizationConfig(sanitizeCustomizationConfig(prod.customizationConfig) || DEFAULT_CUSTOMIZATION_CONFIG);
    setProductModalTab('basic');
    setIsProductModalOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pNameBn || !pNameEn || !pPrice) {
      showFeedback(t('দয়া করে পণ্যের নাম এবং মূল্য সঠিকভাবে পূরণ করুন।', 'Please provide product name and price.'), 'error');
      return;
    }

    if (pVideoUrl.trim() && !isValidYouTubeUrl(pVideoUrl)) {
      setProductModalTab('images');
      showFeedback(t('দয়া করে একটি সঠিক YouTube ভিডিও লিংক দিন।', 'Please enter a valid YouTube video URL.'), 'error');
      return;
    }

    const matchedCat = categories.find(c => c.id === pCategory || c.slug === pCategory) || categories[0];
    const catName = matchedCat ? matchedCat.name : { bn: 'জেনারেল', en: 'General' };

    const isSmartBundle = pProductType === 'bundle' && pBundleConfig.items.length > 0;
    const computedBundle = isSmartBundle
      ? calculateBundlePricing({
          bundleConfig: { ...pBundleConfig, enabled: true },
          catalogProducts: activeProducts,
          fallbackPrice: Number(pPrice),
        })
      : null;

    const effectivePrice = computedBundle ? computedBundle.finalPrice : Number(pPrice);
    const effectiveComparePrice = computedBundle
      ? (computedBundle.regularPrice > computedBundle.finalPrice ? computedBundle.regularPrice : undefined)
      : (pCompareAtPrice ? Number(pCompareAtPrice) : undefined);

    const payload = {
      slug: (editingProduct?.slug || pNameEn.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + Math.floor(100 + Math.random() * 900)),
      name: { bn: pNameBn, en: pNameEn },
      description: { bn: pDescBn, en: pDescEn },
      category: pCategory,
      categoryName: catName,
      price: effectivePrice,
      compareAtPrice: effectiveComparePrice,
      rating: Number(pRating) || 4.8,
      reviewCount: Number(pReviewCount) || 0,
      salesCount: Number(pSalesCount) || 0,
      totalSeen: Math.max(0, Number(pTotalSeen) || 0),
      todaySeen: Math.max(0, Number(pTodaySeen) || 0),
      showSeenStats: Boolean(pShowSeenStats),
      stock: Number(pStock) || 0,
      sku: editingProduct?.sku || `SKU-${Date.now().toString().slice(-6)}`,
      image: pPrimaryImage || pImages[0] || 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=800&q=80',
      images: pImages,
      videoUrl: pVideoUrl.trim(),
      option1Label: {
        bn: pOption1LabelBn.trim() || 'কালার',
        en: pOption1LabelEn.trim() || 'Color',
      },
      option2Label: {
        bn: pOption2LabelBn.trim() || 'সাইজ',
        en: pOption2LabelEn.trim() || 'Size',
      },
      colors: pHasVariants && pAvailableColors.length > 0 ? pAvailableColors : undefined,
      sizes: pHasVariants && pAvailableSizes.length > 0 ? pAvailableSizes : undefined,
      variants: pHasVariants && pVariants.length > 0 ? pVariants : undefined,
      hasVariants: pHasVariants && pVariants.length > 0,
      isNewArrival: pIsNewArrival,
      isTopSelling: pIsTopSelling,
      isJustForYou: pIsJustForYou,
      productType: pProductType,
      bundleConfig: pProductType === 'bundle' ? { ...pBundleConfig, enabled: true } : null,
      bulkDiscountConfig: pBulkDiscountConfig.tiers.length > 0 ? pBulkDiscountConfig : { ...pBulkDiscountConfig, enabled: false },
      customizationConfig: sanitizeCustomizationConfig(pCustomizationConfig) || { ...pCustomizationConfig, enabled: false },
      metaTitle: pMetaTitle || undefined,
      metaDescription: pMetaDescription || undefined,
      metaKeywords: pMetaKeywords || undefined,
    };

    if (editingProduct) {
      await updateProduct(editingProduct.id, payload);
      showFeedback(t('পণ্য সফলভাবে আপডেট করা হয়েছে!', 'Product updated successfully!'), 'success');
    } else {
      await addProduct(payload);
      showFeedback(t('নতুন পণ্য সফলভাবে ক্যাটালগে যুক্ত হয়েছে!', 'New product added successfully!'), 'success');
    }
    setIsProductModalOpen(false);
  };

  // Section Add / Edit / Subtitle Global Toggle Handlers
  const openAddSectionModal = () => {
    setEditingSection(null);
    setNewSecTitleBn('');
    setNewSecTitleEn('');
    setNewSecSubtitleBn('');
    setNewSecSubtitleEn('');
    setNewSecType('category_products');
    setNewSecCategory(categories[0]?.id || '');
    setNewSecShowSubtitle(true);
    setNewSecShowProducts(true);
    setNewSecColumns(6);
    setNewSecLimit(10);
    setNewSecDisplayMode('grid');
    setNewSecShowViewAll(true);
    setIsAddSectionModalOpen(true);
  };

  const openEditSectionModal = (sec: HomepageSectionConfig) => {
    setEditingSection(sec);
    setNewSecTitleBn(sec.title.bn);
    setNewSecTitleEn(sec.title.en);
    setNewSecSubtitleBn(sec.subtitle?.bn || '');
    setNewSecSubtitleEn(sec.subtitle?.en || '');
    setNewSecType((sec.type as any) || 'category_products');
    setNewSecCategory(sec.categoryId || '');
    setNewSecShowSubtitle(sec.showSubtitle !== false);
    setNewSecShowProducts(sec.showProducts !== false);
    setNewSecColumns(sec.columns || 6);
    setNewSecLimit(sec.limit || 10);
    setNewSecDisplayMode(sec.displayMode || 'grid');
    setNewSecShowViewAll(sec.showViewAll !== false);
    setIsAddSectionModalOpen(true);
  };

  const handleSaveSection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSecTitleBn || !newSecTitleEn) {
      showFeedback(t('দয়া করে সেকশনের নাম বাংলা ও ইংরেজিতে লিখুন।', 'Please provide section title in both Bengali and English.'), 'error');
      return;
    }

    const subtitlePayload = newSecSubtitleBn || newSecSubtitleEn
      ? { bn: newSecSubtitleBn || newSecSubtitleEn, en: newSecSubtitleEn || newSecSubtitleBn }
      : undefined;

    if (editingSection) {
      await updateSection(editingSection.id, {
        type: newSecType,
        title: { bn: newSecTitleBn, en: newSecTitleEn },
        subtitle: subtitlePayload,
        showSubtitle: newSecShowSubtitle,
        showProducts: newSecShowProducts,
        categoryId: newSecCategory || undefined,
        displayMode: newSecDisplayMode,
        columns: newSecColumns,
        limit: Number(newSecLimit) || 10,
        showViewAll: newSecShowViewAll,
      });
      showFeedback(t('হোমপেজ সেকশন সফলভাবে আপডেট করা হয়েছে!', 'Homepage section updated successfully!'), 'success');
    } else {
      await addSection({
        type: newSecType,
        title: { bn: newSecTitleBn, en: newSecTitleEn },
        subtitle: subtitlePayload,
        showSubtitle: newSecShowSubtitle,
        showProducts: newSecShowProducts,
        categoryId: newSecCategory || undefined,
        enabled: true,
        displayMode: newSecDisplayMode,
        columns: newSecColumns,
        limit: Number(newSecLimit) || 10,
        showViewAll: newSecShowViewAll,
        position: sections.length + 1,
      });
      showFeedback(t('নতুন হোমপেজ সেকশন সফলভাবে যোগ করা হয়েছে!', 'New homepage section created successfully!'), 'success');
    }

    setIsAddSectionModalOpen(false);
    setEditingSection(null);
  };

  const handleToggleAllSubtitles = async (enable: boolean) => {
    for (const sec of sections) {
      await updateSection(sec.id, { showSubtitle: enable });
    }
    showFeedback(enable ? t('সকল সেকশনের সাবটাইটেল সক্রিয় করা হয়েছে', 'All section subtitles enabled') : t('সকল সেকশনের সাবটাইটেল নিষ্ক্রিয় করা হয়েছে', 'All section subtitles disabled'), 'success');
  };

  // Category Modal Handlers
  const openAddCategoryModal = () => {
    setEditingCategory(null);
    setCNameBn('');
    setCNameEn('');
    setCSlug('');
    setCIcon('Package');
    setIsCategoryModalOpen(true);
  };

  const openEditCategoryModal = (cat: Category) => {
    setEditingCategory(cat);
    setCNameBn(cat.name.bn);
    setCNameEn(cat.name.en);
    setCSlug(cat.slug);
    setCIcon(cat.icon || 'Package');
    setIsCategoryModalOpen(true);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cNameBn || !cNameEn) return;
    if (editingCategory) {
      await updateCategory(editingCategory.slug, {
        name: { bn: cNameBn, en: cNameEn },
        icon: cIcon,
      });
      showFeedback(t('ক্যাটাগরি আপডেট হয়েছে!', 'Category updated!'), 'success');
    } else {
      await addCategory({
        name: { bn: cNameBn, en: cNameEn },
        slug: cSlug || undefined,
        icon: cIcon,
      });
      showFeedback(t('নতুন ক্যাটাগরি যোগ করা হয়েছে!', 'Category added!'), 'success');
    }
    setIsCategoryModalOpen(false);
  };

  // Payment Gateway Modal Handlers
  const openAddGatewayModal = () => {
    setEditingGateway(null);
    setGwCode('');
    setGwNameBn('');
    setGwNameEn('');
    setGwType('mobile_banking');
    setGwIsActive(true);
    setGwIsSandbox(true);
    setGwMerchantNumber('');
    setGwStoreId('');
    setGwPublicKey('');
    setGwPrivateKey('');
    setGwInstructionsBn('');
    setGwInstructionsEn('');
    setGwChargePercent('0.00');
    setIsAddingGateway(true);
  };

  const openEditGatewayModal = (gw: PaymentGatewayConfig) => {
    setEditingGateway(gw);
    setGwCode(gw.code);
    setGwNameBn(gw.nameBn);
    setGwNameEn(gw.nameEn);
    setGwType(gw.type || 'mobile_banking');
    setGwIsActive(gw.isActive);
    setGwIsSandbox(gw.isSandbox);
    setGwMerchantNumber(gw.merchantNumber || '');
    setGwStoreId(gw.storeId || '');
    setGwPublicKey(gw.publicKey || '');
    setGwPrivateKey(gw.privateKey || '');
    setGwInstructionsBn(gw.instructionsBn || '');
    setGwInstructionsEn(gw.instructionsEn || '');
    setGwChargePercent(String(gw.chargePercent ?? '0.00'));
    setIsAddingGateway(true);
  };

  const handleSaveGateway = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload: Partial<PaymentGatewayConfig> = {
      code: gwCode.trim().toLowerCase(),
      nameBn: gwNameBn.trim(),
      nameEn: gwNameEn.trim(),
      type: gwType,
      isActive: gwIsActive,
      isSandbox: gwIsSandbox,
      merchantNumber: gwMerchantNumber.trim() || undefined,
      storeId: gwStoreId.trim() || undefined,
      publicKey: gwPublicKey.trim() || undefined,
      privateKey: gwPrivateKey.trim() || undefined,
      instructionsBn: gwInstructionsBn.trim() || undefined,
      instructionsEn: gwInstructionsEn.trim() || undefined,
      chargePercent: gwChargePercent.trim() || '0.00',
    };

    if (editingGateway) {
      await updatePaymentGateway(editingGateway.id, payload);
      showFeedback(t('পেমেন্ট গেটওয়ে আপডেট করা হয়েছে!', 'Payment gateway updated!'), 'success');
    } else {
      await addPaymentGateway({ ...payload, position: paymentGateways.length + 1 });
      showFeedback(t('নতুন পেমেন্ট গেটওয়ে যুক্ত হয়েছে!', 'Payment gateway added!'), 'success');
    }
    setIsAddingGateway(false);
    setEditingGateway(null);
  };

  // Delivery District CRUD Handlers
  const openAddDistrictModal = () => {
    setEditingDistrict(null);
    setDNameBn('');
    setDNameEn('');
    setDCharge('120');
    setDIsActive(true);
    setIsDistrictModalOpen(true);
  };

  const openEditDistrictModal = (district: DeliveryDistrict) => {
    setEditingDistrict(district);
    setDNameBn(district.nameBn);
    setDNameEn(district.nameEn);
    setDCharge(String(district.deliveryCharge));
    setDIsActive(district.isActive);
    setIsDistrictModalOpen(true);
  };

  const handleSaveDistrict = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      nameBn: dNameBn.trim(),
      nameEn: dNameEn.trim(),
      deliveryCharge: Math.max(0, Number(dCharge) || 0),
      isActive: dIsActive,
    };

    if (editingDistrict) {
      await updateDistrict(editingDistrict.id, payload);
      showFeedback(t('ডেলিভারি জেলা আপডেট হয়েছে!', 'Delivery district updated!'), 'success');
    } else {
      await addDistrict(payload);
      showFeedback(t('নতুন ডেলিভারি জেলা যুক্ত হয়েছে!', 'Delivery district added!'), 'success');
    }
    setIsDistrictModalOpen(false);
    setEditingDistrict(null);
  };

  const buildNotificationCredentialsPayload = () => ({
    adminWhatsappNumbers: settingsWhatsappNumbers.trim(),
    senderName: settingsSenderName.trim(),
    supportPhone: settingsSupportPhone.trim(),
    isWhatsappEnabled: settingsWhatsappEnabled,
    autoOpenWhatsapp: settingsAutoOpen,
    whatsappProvider: settingsWhatsappProvider,
    whatsappPhoneNumberId: settingsWhatsappPhoneNumberId.trim(),
    whatsappApiUrl: settingsWhatsappApiUrl.trim(),
    whatsappNotifyAdmin: settingsWhatsappNotifyAdmin,
    ...(settingsWhatsappApiToken.trim() ? { whatsappApiToken: settingsWhatsappApiToken.trim() } : {}),
    isSmsEnabled: settingsSmsEnabled,
    smsProvider: settingsSmsProvider,
    smsApiUrl: settingsSmsApiUrl.trim(),
    smsSenderId: settingsSmsSenderId.trim(),
    smsAccountSid: settingsSmsAccountSid.trim(),
    ...(settingsSmsApiKey.trim() ? { smsApiKey: settingsSmsApiKey.trim() } : {}),
    ...(settingsSmsApiSecret.trim() ? { smsApiSecret: settingsSmsApiSecret.trim() } : {}),
    isEmailEnabled: settingsEmailEnabled,
    smtpHost: settingsSmtpHost.trim(),
    smtpPort: Number(settingsSmtpPort) || 587,
    smtpEncryption: settingsSmtpEncryption,
    smtpUser: settingsSmtpUser.trim(),
    ...(settingsSmtpPass.trim() ? { smtpPass: settingsSmtpPass.trim() } : {}),
    smtpFromEmail: settingsSmtpFromEmail.trim(),
    smtpFromName: settingsSmtpFromName.trim(),
    smtpReplyTo: settingsSmtpReplyTo.trim(),
    orderNotificationRules: settingsOrderRules,
  });

  const handleSaveNotificationSettings = async (silentOnSuccess = false): Promise<boolean> => {
    setSavingNotifications(true);
    const res = await updateStoreSettings(buildNotificationCredentialsPayload());
    setSavingNotifications(false);
    if (!res.success) {
      showFeedback(res.error || t('নোটিফিকেশন ক্রেডেনশিয়াল সংরক্ষণ ব্যর্থ হয়েছে।', 'Failed to save notification credentials.'), 'error');
      return false;
    }
    setSettingsSmsApiKey('');
    setSettingsSmsApiSecret('');
    setSettingsWhatsappApiToken('');
    setSettingsSmtpPass('');
    if (!silentOnSuccess) {
      showFeedback(
        t('SMS, WhatsApp এবং Email SMTP ক্রেডেনশিয়াল সফলভাবে সংরক্ষিত হয়েছে!', 'SMS, WhatsApp & Email SMTP credentials saved!'),
        'success'
      );
    }
    return true;
  };

  // Store Settings & Branding Save Handler
  const handleSaveAllSettings = async () => {
    const res = await updateStoreSettings({
      ...buildNotificationCredentialsPayload(),
      isProductZoomEnabled: settingsProductZoomEnabled,
      isSocialLoginEnabled: settingsSocialLoginEnabled,
      isGoogleLoginEnabled: settingsGoogleLoginEnabled,
      isFacebookLoginEnabled: settingsFacebookLoginEnabled,
      isAppleLoginEnabled: settingsAppleLoginEnabled,
      googleAnalyticsId: settingsGaId.trim(),
      isGoogleAnalyticsEnabled: settingsGaEnabled,
      facebookPixelId: settingsFbPixelId.trim(),
      isFacebookPixelEnabled: settingsFbPixelEnabled,
      logoUrl: settingsLogoUrl,
      faviconUrl: settingsFaviconUrl,
      storeNameBn: settingsStoreNameBn,
      storeNameEn: settingsStoreNameEn,
      storeSloganBn: settingsStoreSloganBn,
      storeSloganEn: settingsStoreSloganEn,
      topBarNoticeBn: settingsTopBarNoticeBn,
      topBarNoticeEn: settingsTopBarNoticeEn,
      topBarSubNoticeBn: settingsTopBarSubNoticeBn,
      topBarSubNoticeEn: settingsTopBarSubNoticeEn,
      metaTitleBn: settingsMetaTitleBn,
      metaTitleEn: settingsMetaTitleEn,
      metaDescriptionBn: settingsMetaDescriptionBn,
      metaDescriptionEn: settingsMetaDescriptionEn,
      metaKeywords: settingsMetaKeywords,
      isBundleEnabled: settingsBundleEnabled,
      isBulkSavingsEnabled: settingsBulkSavingsEnabled,
      isTrustBadgeEnabled: settingsTrustBadgeEnabled,
      isCustomizationEnabled: settingsCustomizationEnabled,
      isDirectWhatsappOrderEnabled: settingsDirectWhatsappEnabled,
      directWhatsappOrderNumber: settingsDirectWhatsappNumber.trim(),
      directWhatsappOrderLabelBn: settingsDirectWhatsappLabelBn.trim() || DEFAULT_WHATSAPP_ORDER_LABEL_BN,
      directWhatsappOrderLabelEn: settingsDirectWhatsappLabelEn.trim() || DEFAULT_WHATSAPP_ORDER_LABEL_EN,
      directWhatsappOrderTemplateBn: settingsDirectWhatsappTemplateBn.trim(),
      directWhatsappOrderTemplateEn: settingsDirectWhatsappTemplateEn.trim(),
      isLowStockAlertsEnabled: settingsLowStockAlertsEnabled,
      lowStockThreshold: sanitizeLowStockThreshold(settingsLowStockThreshold, DEFAULT_LOW_STOCK_THRESHOLD),
    });
    if (!res.success) {
      showFeedback(res.error || t('সেটিংস সংরক্ষণ ব্যর্থ হয়েছে।', 'Failed to save settings.'), 'error');
      return;
    }
    setSettingsSmsApiKey('');
    setSettingsSmsApiSecret('');
    setSettingsWhatsappApiToken('');
    setSettingsSmtpPass('');
    setSettingsSaveMsg(t('স্টোর ব্রান্ডিং, নোটিফিকেশন ও এসইও সেটিংস সফলভাবে সংরক্ষিত হয়েছে!', 'Store branding, notifications & SEO settings saved successfully!'));
    setTimeout(() => setSettingsSaveMsg(null), 5000);
  };

  // ---------------------------------------------------------------------------
  // Real-time Overview Sales Report Calculations (Requirement 7)
  // ---------------------------------------------------------------------------
  const salesReports = useMemo(() => {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const weekStart = todayStart - 7 * 24 * 60 * 60 * 1000;
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();

    let todaySales = 0;
    let todayOrdersCount = 0;
    let weeklySales = 0;
    let weeklyOrdersCount = 0;
    let monthlySales = 0;
    let monthlyOrdersCount = 0;
    let lifetimeSales = 0;

    const gatewayStats: Record<string, { count: number; total: number }> = {
      bkash: { count: 0, total: 0 },
      nagad: { count: 0, total: 0 },
      rocket: { count: 0, total: 0 },
      upay: { count: 0, total: 0 },
      sslcommerz: { count: 0, total: 0 },
      bangla_qr: { count: 0, total: 0 },
      cod: { count: 0, total: 0 },
    };

    const statusCounts: Record<string, number> = {
      pending: 0,
      confirmed: 0,
      processing: 0,
      shipped: 0,
      delivered: 0,
      cancelled: 0,
    };

    for (const order of orders) {
      const orderTime = new Date(order.createdAt).getTime();
      const amount = Number(order.total) || 0;

      const st = order.orderStatus || 'confirmed';
      statusCounts[st] = (statusCounts[st] || 0) + 1;

      const pm = (order.paymentMethod || 'cod').toLowerCase();
      if (!gatewayStats[pm]) {
        gatewayStats[pm] = { count: 0, total: 0 };
      }
      gatewayStats[pm].count += 1;
      gatewayStats[pm].total += amount;

      if (order.orderStatus !== 'cancelled') {
        lifetimeSales += amount;

        if (orderTime >= todayStart) {
          todaySales += amount;
          todayOrdersCount += 1;
        }
        if (orderTime >= weekStart) {
          weeklySales += amount;
          weeklyOrdersCount += 1;
        }
        if (orderTime >= monthStart) {
          monthlySales += amount;
          monthlyOrdersCount += 1;
        }
      }
    }

    const effectiveThreshold = resolveLowStockThreshold(storeSettings);
    const lowStockProducts = activeProducts.filter(p => (p.stock || 0) < effectiveThreshold);
    const outOfStockProducts = activeProducts.filter(p => (p.stock || 0) === 0);

    return {
      todaySales,
      todayOrdersCount,
      weeklySales,
      weeklyOrdersCount,
      monthlySales,
      monthlyOrdersCount,
      lifetimeSales,
      gatewayStats,
      statusCounts,
      lowStockProducts,
      outOfStockProducts,
      effectiveThreshold,
    };
  }, [orders, activeProducts, storeSettings]);

  // Handle Banner Modal
  const handleOpenAddBanner = (imageOnlyDefault = false) => {
    setEditingBanner(null);
    setBImageOnly(imageOnlyDefault);
    setBTitleBn('');
    setBTitleEn('');
    setBSubtitleBn('');
    setBSubtitleEn('');
    setBBadgeBn(imageOnlyDefault ? '' : 'নতুন অফার');
    setBBadgeEn(imageOnlyDefault ? '' : 'Special Offer');
    setBImageUrl('https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1200&q=80');
    setBLinkUrl(imageOnlyDefault ? '' : '#store-sections');
    setBButtonTextBn('কালেকশন এক্সপ্লোর করুন');
    setBButtonTextEn('Explore Collections');
    setBIsActive(true);
    setBPosition(banners.length + 1);
    setIsAddingBanner(true);
  };

  const handleEditBanner = (b: Banner) => {
    setEditingBanner(b);
    setBImageOnly(isImageOnlyBanner(b));
    setBTitleBn(b.titleBn || '');
    setBTitleEn(b.titleEn || '');
    setBSubtitleBn(b.subtitleBn || '');
    setBSubtitleEn(b.subtitleEn || '');
    setBBadgeBn(b.badgeBn || '');
    setBBadgeEn(b.badgeEn || '');
    setBImageUrl(b.imageUrl || '');
    setBLinkUrl(b.linkUrl ?? '');
    setBButtonTextBn(b.buttonTextBn || 'কালেকশন এক্সপ্লোর করুন');
    setBButtonTextEn(b.buttonTextEn || 'Explore Collections');
    setBIsActive(b.isActive);
    setBPosition(b.position);
    setIsAddingBanner(true);
  };

  const handleSaveBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload: Partial<Banner> = {
      imageOnly: bImageOnly,
      titleBn: bImageOnly ? '' : bTitleBn.trim(),
      titleEn: bImageOnly ? '' : bTitleEn.trim(),
      subtitleBn: bImageOnly ? '' : bSubtitleBn.trim(),
      subtitleEn: bImageOnly ? '' : bSubtitleEn.trim(),
      badgeBn: bImageOnly ? '' : bBadgeBn.trim(),
      badgeEn: bImageOnly ? '' : bBadgeEn.trim(),
      imageUrl: bImageUrl.trim(),
      linkUrl: bLinkUrl.trim(),
      buttonTextBn: bImageOnly ? '' : bButtonTextBn.trim(),
      buttonTextEn: bImageOnly ? '' : bButtonTextEn.trim(),
      isActive: bIsActive,
      position: bPosition,
    };

    const res = editingBanner
      ? await updateBanner(editingBanner.id, payload)
      : await addBanner(payload);

    if (!res.success) {
      showFeedback(
        res.error || t('ব্যানার সংরক্ষণ করা যায়নি।', 'Failed to save banner.'),
        'error'
      );
      return;
    }

    showFeedback(
      editingBanner
        ? t('ব্যানার সফলভাবে আপডেট করা হয়েছে।', 'Banner updated successfully.')
        : t('নতুন ব্যানার সফলভাবে তৈরি করা হয়েছে।', 'New banner created successfully.'),
      'success'
    );
    setIsAddingBanner(false);
  };

  // Navigation Items (Ordered logically: Overview Reports -> Categories -> Products & Stock -> Orders & Invoices -> Payment Gateways -> Hero Banners -> Homepage Sections -> User Management -> Theme & Styling -> Setting)
  const navItems = [
    {
      id: 'overview',
      labelBn: 'ড্যাশবোর্ড ওভারভিউ',
      labelEn: 'Overview Reports',
      icon: LayoutDashboard,
      badge: null,
    },
    {
      id: 'categories',
      labelBn: 'ক্যাটাগরি সমূহ',
      labelEn: 'Categories',
      icon: FolderTree,
      badge: categories.length,
    },
    {
      id: 'products',
      labelBn: 'প্রোডাক্টস ও স্টক',
      labelEn: 'Products & Stock',
      icon: Package,
      badge: activeProducts.length,
    },
    {
      id: 'orders',
      labelBn: 'অর্ডার ও ইনভয়েস',
      labelEn: 'Orders & Invoices',
      icon: ShoppingBag,
      badge: orders.length,
    },
    {
      id: 'coupons',
      labelBn: 'কুপন ম্যানেজমেন্ট',
      labelEn: 'Coupons',
      icon: Tag,
      badge: coupons.filter(c => c.isActive).length,
    },
    {
      id: 'offers',
      labelBn: 'অফার পপ-আপ',
      labelEn: 'Offer Popups',
      icon: Sparkles,
      badge: offerPopups.filter(o => o.isActive).length,
    },
    {
      id: 'couriers',
      labelBn: 'কুরিয়ার ডেলিভারি',
      labelEn: 'Courier Delivery',
      icon: Truck,
      badge: courierProviders.filter(c => c.isActive).length,
    },
    {
      id: 'districts',
      labelBn: 'ডেলিভারি জেলাসমূহ',
      labelEn: 'Delivery Districts',
      icon: MapPin,
      badge: deliveryDistricts.filter(d => d.isActive).length,
    },
    {
      id: 'payments',
      labelBn: 'পেমেন্ট গেটওয়ে ও API',
      labelEn: 'Payment Gateways',
      icon: CreditCard,
      badge: paymentGateways.filter(g => g.isActive).length,
    },
    {
      id: 'banners',
      labelBn: 'হোমপেজ ব্যানার',
      labelEn: 'Hero Banners',
      icon: ImageIcon,
      badge: banners.length,
    },
    {
      id: 'sections',
      labelBn: 'ডাইনামিক সেকশন',
      labelEn: 'Homepage Sections',
      icon: Layers,
      badge: sections.length,
    },
    {
      id: 'pages',
      labelBn: 'FAQ ও শর্তাবলী পেজ',
      labelEn: 'FAQ & Terms Pages',
      icon: FileText,
      badge: null,
    },
    {
      id: 'users',
      labelBn: 'গ্রাহক ও ইউজার',
      labelEn: 'User Management',
      icon: Users,
      badge: allUsers.length,
    },
    {
      id: 'theme',
      labelBn: 'থিম ও লেআউট',
      labelEn: 'Theme & Styling',
      icon: Palette,
      badge: null,
    },
    {
      id: 'settings',
      labelBn: 'সেটিংস',
      labelEn: 'Setting',
      icon: Settings,
      badge: null,
    },
  ];

  // Helper title for top bar
  // Role-Based Access Control Guard: Only users with role === 'admin' can access Admin Console
  if (user?.role !== 'admin') {
    const storeDisplayTitle =
      lang === 'bn'
        ? storeSettings?.storeNameBn || 'আমারদোকান'
        : storeSettings?.storeNameEn || 'AmarDokan';

    return (
      <div className="min-h-screen bg-slate-100 dark:bg-slate-950 flex items-center justify-center py-12 px-4 transition-colors">
        <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-2xl space-y-6 text-left">
          {/* Top Utility Controls (Language & Theme on standalone /admin gate) */}
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              {storeDisplayTitle} · ADMIN
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setLang(lang === 'bn' ? 'en' : 'bn')}
                className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
              >
                <Globe className="w-3 h-3 text-emerald-600" />
                <span>{lang === 'bn' ? 'EN' : 'বাংলা'}</span>
              </button>
              <button
                type="button"
                onClick={toggleThemeMode}
                aria-label={t('থিম পরিবর্তন করুন', 'Toggle theme')}
                className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                {theme.mode === 'dark' ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          {/* Admin Header */}
          <div className="text-center space-y-2">
            {storeSettings?.logoUrl ? (
              <img
                src={storeSettings.logoUrl}
                alt={storeDisplayTitle}
                className="w-14 h-14 rounded-2xl object-cover mx-auto shadow-sm border border-slate-200 dark:border-slate-700"
              />
            ) : (
              <div className="w-14 h-14 bg-emerald-100 dark:bg-emerald-950/70 text-emerald-600 rounded-2xl flex items-center justify-center mx-auto shadow-sm">
                <Shield className="w-7 h-7" />
              </div>
            )}
            <h2 className="text-xl font-black text-slate-900 dark:text-white">
              {t('অ্যাডমিন পোর্টাল লগইন', 'Admin Portal Sign In')}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t(
                `${storeDisplayTitle} স্টোর ম্যানেজমেন্ট ও কন্ট্রোল সেন্টার`,
                `${storeDisplayTitle} Store Management & Control Center`
              )}
            </p>
          </div>

          {/* Feedback error */}
          {adminLoginError && (
            <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{adminLoginError}</span>
            </div>
          )}

          {/* Direct Admin Login Form (No Quick Demo buttons) */}
          <form onSubmit={handleAdminLoginSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                {t('অ্যাডমিন ইমেইল', 'Admin Email')} *
              </label>
              <div className="relative flex items-center">
                <Users className="w-4 h-4 absolute left-3.5 text-slate-400" />
                <input
                  type="email"
                  required
                  value={adminEmailInput}
                  onChange={e => setAdminEmailInput(e.target.value)}
                  placeholder="admin@amardokan.com"
                  className="w-full pl-10 pr-3.5 py-2.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-emerald-500 focus:outline-none dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                {t('অ্যাডমিন পাসওয়ার্ড', 'Admin Password')} *
              </label>
              <div className="relative flex items-center">
                <Lock className="w-4 h-4 absolute left-3.5 text-slate-400" />
                <input
                  type="password"
                  required
                  value={adminPassInput}
                  onChange={e => setAdminPassInput(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-3.5 py-2.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-emerald-500 focus:outline-none dark:text-white"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={adminLoginLoading}
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-emerald-600/20 cursor-pointer flex items-center justify-center gap-2"
            >
              <Shield className="w-4 h-4" />
              <span>{adminLoginLoading ? t('লগইন হচ্ছে...', 'Signing in...') : t('অ্যাডমিন প্যানেলে প্রবেশ করুন', 'Sign In to Admin Panel')}</span>
            </button>
          </form>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setCurrentView('store')}
              className="w-full py-2 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 text-xs font-medium cursor-pointer text-center"
            >
              {t('← স্টোরফ্রন্টে ফিরে যান', '← Back to Storefront')}
            </button>
          </div>

          <div className="text-center text-[10px] text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
            {t('🔒 আপনার তথ্য সম্পূর্ণ সুরক্ষিত এবং এনক্রিপ্ট করা থাকে।', '🔒 Your information is completely secure and encrypted.')}
          </div>
        </div>
      </div>
    );
  }

  const activeNavItem = navItems.find(n => n.id === activeTab);
  const currentTitle = lang === 'bn' ? activeNavItem?.labelBn : activeNavItem?.labelEn;
  const brandTitle = lang === 'bn' ? (storeSettings?.storeNameBn || 'আমারদোকান') : (storeSettings?.storeNameEn || 'AmarDokan');

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col lg:flex-row transition-colors">
      {/* =======================================================================
          1. LEFT SIDEBAR MENU
          ======================================================================= */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-slate-900 text-slate-300 flex flex-col border-r border-slate-800 transition-transform duration-300 lg:static lg:translate-x-0 ${
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            {storeSettings?.logoUrl ? (
              <img
                src={storeSettings.logoUrl}
                alt={brandTitle}
                className="w-8 h-8 rounded-xl object-cover border border-slate-700"
              />
            ) : (
              <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-black text-sm shadow-md shadow-emerald-900/50">
                {lang === 'bn' ? 'আ' : 'A'}
              </div>
            )}
            <div>
              <span className="font-extrabold text-white text-base tracking-tight block leading-tight">
                {brandTitle}
              </span>
              <span className="text-[10px] font-mono text-emerald-400 font-semibold tracking-wider block">
                {t('অ্যাডমিন কনসোল', 'ADMIN CONSOLE')}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsSidebarOpen(false)}
            aria-label={t('মেনু বন্ধ করুন', 'Close menu')}
            className="lg:hidden text-slate-400 hover:text-white p-1"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <div className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
          {navItems.map(item => {
            const Icon = item.icon;
            const isSelected = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id as any);
                  setIsSidebarOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-900/30'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/80'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 ${isSelected ? 'text-white' : 'text-slate-400'}`} />
                  <span>{lang === 'bn' ? item.labelBn : item.labelEn}</span>
                </div>
                {item.badge !== null && (
                  <span
                    className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${
                      isSelected
                        ? 'bg-emerald-700 text-white'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Sidebar Footer Controls */}
        <div className="p-4 border-t border-slate-800 space-y-2 bg-slate-900/90 text-xs">
          <button
            type="button"
            onClick={toggleThemeMode}
            className="w-full py-2 px-3 rounded-lg bg-slate-800/70 hover:bg-slate-800 text-slate-300 flex items-center justify-between transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2">
              {theme.mode === 'dark' ? <Moon className="w-3.5 h-3.5 text-amber-400" /> : <Sun className="w-3.5 h-3.5 text-amber-500" />}
              <span>{theme.mode === 'dark' ? t('ডার্ক মোড', 'Dark Mode') : t('লাইট মোড', 'Light Mode')}</span>
            </div>
            <span className="text-[10px] text-slate-400 uppercase">{theme.mode}</span>
          </button>

          <button
            type="button"
            onClick={() => setCurrentView('store')}
            className="w-full py-2.5 px-3 rounded-xl bg-emerald-600/20 hover:bg-emerald-600 text-emerald-400 hover:text-white font-bold flex items-center justify-center gap-2 transition-all cursor-pointer border border-emerald-500/30"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>{t('শপ সাইটে ফিরে যান', 'Return to Store')}</span>
          </button>

          <button
            type="button"
            onClick={logout}
            className="w-full py-2 px-3 rounded-xl bg-rose-950/50 hover:bg-rose-600 text-rose-300 hover:text-white font-bold flex items-center justify-center gap-2 transition-all cursor-pointer border border-rose-800/40"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{t('লগআউট', 'Sign Out')}</span>
          </button>
        </div>
      </aside>

      {/* Backdrop for Mobile/Tablet Sidebar Drawer */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs z-40 lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* =======================================================================
          2. MAIN CONTENT AREA
          ======================================================================= */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Header Bar */}
        <header className="sticky top-0 z-30 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setIsSidebarOpen(true)}
              aria-label={t('মেনু খুলুন', 'Open menu')}
              className="lg:hidden p-2 -ml-1 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-lg font-black text-slate-900 dark:text-white tracking-tight truncate">
                {currentTitle}
              </h1>
              <span className="text-[11px] text-slate-500 hidden sm:inline">
                {t('অ্যাডমিন কন্ট্রোল সেন্টার ও লাইভ ড্যাশবোর্ড', 'Admin Control Center & Live Store Management')}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {actionMessage && (
              <span
                className={`hidden sm:inline-block text-xs px-3 py-1 rounded-full font-bold animate-fadeIn ${
                  actionMessage.type === 'error'
                    ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                    : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                }`}
              >
                {actionMessage.text}
              </span>
            )}

            <AdminLowStockBell
              onConfigureSettings={() => setActiveTab('settings')}
              onEditProduct={openEditProductModal}
              onFeedback={showFeedback}
            />

            <button
              type="button"
              onClick={() => setLang(lang === 'bn' ? 'en' : 'bn')}
              className="px-2.5 sm:px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5"
              title="Toggle Language"
            >
              <Globe className="w-3.5 h-3.5 text-emerald-600" />
              <span>{lang === 'bn' ? 'English' : 'বাংলা'}</span>
            </button>

            <button
              type="button"
              onClick={() => setCurrentView('store')}
              className="px-2.5 sm:px-3.5 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5 text-emerald-600" />
              <span className="hidden sm:inline">{t('লাইভ শপ', 'Live Shop')}</span>
            </button>
          </div>
        </header>

        {/* Content Body */}
        <main className="p-4 sm:p-6 space-y-6 flex-1 overflow-y-auto">
          {/* ===================================================================
              TAB: OVERVIEW REPORTS (Requirement 7)
              =================================================================== */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Top Sales KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {/* 1. Today's Sell */}
                <div className="p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-medium mb-1">
                    <span>{t('আজকের বিক্রি', "Today's Sales")}</span>
                    <span className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600">
                      <TrendingUp className="w-4 h-4" />
                    </span>
                  </div>
                  <div className="text-2xl font-black text-slate-900 dark:text-white tabular-nums">
                    ৳{salesReports.todaySales.toLocaleString()}
                  </div>
                  <div className="mt-2 text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                    <span>{salesReports.todayOrdersCount} {t('টি অর্ডার সম্পন্ন হয়েছে', 'orders today')}</span>
                  </div>
                </div>

                {/* 2. Weekly Sell */}
                <div className="p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-medium mb-1">
                    <span>{t('এই সপ্তাহের বিক্রি (৭ দিন)', 'Weekly Sales (7 Days)')}</span>
                    <span className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600">
                      <Calendar className="w-4 h-4" />
                    </span>
                  </div>
                  <div className="text-2xl font-black text-slate-900 dark:text-white tabular-nums">
                    ৳{salesReports.weeklySales.toLocaleString()}
                  </div>
                  <div className="mt-2 text-[11px] text-blue-600 dark:text-blue-400 font-semibold">
                    <span>{salesReports.weeklyOrdersCount} {t('টি অর্ডার', 'orders this week')}</span>
                  </div>
                </div>

                {/* 3. Monthly Sell */}
                <div className="p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-medium mb-1">
                    <span>{t('এই মাসের বিক্রি', 'Monthly Sales')}</span>
                    <span className="p-2 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600">
                      <DollarSign className="w-4 h-4" />
                    </span>
                  </div>
                  <div className="text-2xl font-black text-slate-900 dark:text-white tabular-nums">
                    ৳{salesReports.monthlySales.toLocaleString()}
                  </div>
                  <div className="mt-2 text-[11px] text-purple-600 dark:text-purple-400 font-semibold">
                    <span>{salesReports.monthlyOrdersCount} {t('টি অর্ডার এই মাসে', 'orders this month')}</span>
                  </div>
                </div>

                {/* 4. Lifetime Total Revenue */}
                <div className="p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-medium mb-1">
                    <span>{t('সর্বমোট রাজস্ব (Lifetime)', 'Lifetime Total Revenue')}</span>
                    <span className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600">
                      <Activity className="w-4 h-4" />
                    </span>
                  </div>
                  <div className="text-2xl font-black text-slate-900 dark:text-white tabular-nums">
                    ৳{salesReports.lifetimeSales.toLocaleString()}
                  </div>
                  <div className="mt-2 text-[11px] text-amber-600 dark:text-amber-400 font-semibold">
                    <span>{orders.length} {t('টি সর্বমোট অর্ডার', 'lifetime orders')}</span>
                  </div>
                </div>
              </div>

              {/* Secondary Stats Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 text-center">
                  <span className="text-[11px] text-slate-500 block">{t('মোট পণ্য (Products)', 'Total Products')}</span>
                  <strong className="text-xl font-bold text-slate-900 dark:text-white">{activeProducts.length}</strong>
                  <span className="text-[10px] text-slate-400 block mt-0.5">({trashProducts.length} {t('ট্র্যাশে', 'in trash')})</span>
                </div>

                <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 text-center">
                  <span className="text-[11px] text-slate-500 block">{t('মোট ক্যাটাগরি', 'Total Categories')}</span>
                  <strong className="text-xl font-bold text-slate-900 dark:text-white">{categories.length}</strong>
                  <span className="text-[10px] text-emerald-600 block mt-0.5">{t('১০০% ডায়নামিক কাউন্ট', 'Dynamic Counts')}</span>
                </div>

                <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 text-center">
                  <span className="text-[11px] text-slate-500 block">{t('পেন্ডিং অর্ডার', 'Pending Orders')}</span>
                  <strong className="text-xl font-bold text-amber-600">{salesReports.statusCounts.pending || 0}</strong>
                  <span className="text-[10px] text-slate-400 block mt-0.5">{t('প্রসেসিং প্রয়োজন', 'Needs action')}</span>
                </div>

                <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 text-center">
                  <span className="text-[11px] text-slate-500 block">
                    {t(`কম স্টক (< ${salesReports.effectiveThreshold})`, `Low Stock (< ${salesReports.effectiveThreshold})`)}
                  </span>
                  <strong
                    data-testid="overview-low-stock-kpi-count"
                    className="text-xl font-bold text-rose-600 tabular-nums"
                  >
                    {salesReports.lowStockProducts.length}
                  </strong>
                  <span className="text-[10px] text-rose-500 block mt-0.5 tabular-nums">
                    ({salesReports.outOfStockProducts.length} {t('স্টক আউট', 'out of stock')})
                  </span>
                </div>
              </div>

              {/* Automated Low-Stock Notifications Panel */}
              <AdminLowStockOverviewCard
                onEditProduct={openEditProductModal}
                onFeedback={showFeedback}
              />

              {/* Payment Methods Breakdown & Revenue Distribution */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Gateway Revenue share (7 cols) */}
                <div className="lg:col-span-7 bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <CreditCard className="w-4 h-4 text-emerald-600" />
                      <span>{t('পেমেন্ট গেটওয়ে ভিত্তিক বিক্রি ও লেনদেন', 'Sales by Payment Gateway')}</span>
                    </h3>
                    <span className="text-xs text-slate-400">{t('রিয়েল-টাইম হিসাব', 'Realtime breakdown')}</span>
                  </div>

                  <div className="space-y-3">
                    {['bkash', 'nagad', 'rocket', 'upay', 'sslcommerz', 'bangla_qr', 'cod'].map(gwCode => {
                      const stat = salesReports.gatewayStats[gwCode] || { count: 0, total: 0 };
                      const percent = salesReports.lifetimeSales > 0 ? (stat.total / salesReports.lifetimeSales) * 100 : 0;
                      return (
                        <div key={gwCode} className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <div className="flex items-center flex-wrap gap-2 min-w-0">
                              <div className="px-2 py-0.5 rounded-md bg-white/95 border border-slate-200/80 shrink-0">
                                <GatewayLogo code={gwCode} size="sm" />
                              </div>
                              <span className="text-slate-500 font-mono text-[11px] whitespace-nowrap">({stat.count} {t('টি অর্ডার', 'orders')})</span>
                            </div>
                            <div className="text-right">
                              <strong className="text-slate-900 dark:text-white font-mono">৳{stat.total.toLocaleString()}</strong>
                              <span className="text-[10px] text-slate-400 ml-1.5 font-bold">({percent.toFixed(1)}%)</span>
                            </div>
                          </div>
                          <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                            <div
                              className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                              style={{ width: `${percent}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Order Status Distribution (5 cols) */}
                <div className="lg:col-span-5 bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3">
                    {t('অর্ডার স্ট্যাটাস সামারি', 'Order Status Distribution')}
                  </h3>

                  <div className="space-y-2.5 text-xs">
                    <div className="flex justify-between items-center p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60">
                      <span className="font-semibold text-amber-800 dark:text-amber-300">{t('পেন্ডিং (Pending)', 'Pending')}</span>
                      <strong className="text-amber-900 dark:text-amber-200 font-mono">{salesReports.statusCounts.pending || 0}</strong>
                    </div>

                    <div className="flex justify-between items-center p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60">
                      <span className="font-semibold text-emerald-800 dark:text-emerald-300">{t('নিশ্চিতকৃত (Confirmed)', 'Confirmed')}</span>
                      <strong className="text-emerald-900 dark:text-emerald-200 font-mono">{salesReports.statusCounts.confirmed || 0}</strong>
                    </div>

                    <div className="flex justify-between items-center p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/60">
                      <span className="font-semibold text-blue-800 dark:text-blue-300">{t('ডেলিভারির পথে (Shipped)', 'Shipped')}</span>
                      <strong className="text-blue-900 dark:text-blue-200 font-mono">{salesReports.statusCounts.shipped || 0}</strong>
                    </div>

                    <div className="flex justify-between items-center p-2.5 rounded-xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800/60">
                      <span className="font-semibold text-teal-800 dark:text-teal-300">{t('ডেলিভার্ড (Delivered)', 'Delivered')}</span>
                      <strong className="text-teal-900 dark:text-teal-200 font-mono">{salesReports.statusCounts.delivered || 0}</strong>
                    </div>

                    <div className="flex justify-between items-center p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60">
                      <span className="font-semibold text-rose-800 dark:text-rose-300">{t('বাতিল (Cancelled)', 'Cancelled')}</span>
                      <strong className="text-rose-900 dark:text-rose-200 font-mono">{salesReports.statusCounts.cancelled || 0}</strong>
                    </div>
                  </div>
                </div>
              </div>

              {/* Recent Orders Quick Table */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    {t('সাম্প্রতিক অর্ডারসমূহ (Recent Orders)', 'Recent Orders')}
                  </h3>
                  <button
                    onClick={() => setActiveTab('orders')}
                    className="text-xs text-emerald-600 dark:text-emerald-400 font-bold hover:underline cursor-pointer"
                  >
                    {t('সকল অর্ডার দেখুন →', 'View All Orders →')}
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 font-bold">
                      <tr>
                        <th className="p-3">{t('অর্ডার নং', 'Order No')}</th>
                        <th className="p-3">{t('গ্রাহক', 'Customer')}</th>
                        <th className="p-3">{t('গেটওয়ে', 'Gateway')}</th>
                        <th className="p-3">{t('মূল্য', 'Total')}</th>
                        <th className="p-3">{t('স্ট্যাটাস', 'Status')}</th>
                        <th className="p-3 text-right">{t('ইনভয়েস', 'Invoice')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {assignUniqueListKeys(orders.slice(0, 6), 'recent-order', o => [o.id, o.orderNumber]).map(({ item: order, key }) => (
                        <tr key={key} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                          <td className="p-3 font-mono font-bold text-slate-900 dark:text-white">
                            #{order.orderNumber}
                          </td>
                          <td className="p-3">
                            <span className="font-bold text-slate-800 dark:text-slate-200 block">{order.customerName}</span>
                            <span className="text-[10px] text-slate-400 font-mono">{order.customerPhone}</span>
                          </td>
                          <td className="p-3">
                            <GatewayLogo code={order.paymentMethod} size="sm" />
                          </td>
                          <td className="p-3 font-bold text-slate-900 dark:text-white font-mono">
                            ৳{Number(order.total).toLocaleString()}
                          </td>
                          <td className="p-3">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                              {translateOrderStatus(order.orderStatus, lang)}
                            </span>
                          </td>
                          <td className="p-3 text-right">
                            <button
                              type="button"
                              onClick={() => setViewingInvoiceOrder(order)}
                              className="p-1 px-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-emerald-600 hover:text-white text-slate-700 dark:text-slate-300 font-bold text-[11px] transition-colors cursor-pointer inline-flex items-center gap-1"
                            >
                              <Printer className="w-3 h-3" />
                              <span>{t('প্রিন্ট', 'Print')}</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ===================================================================
              TAB: HERO BANNERS MANAGEMENT (Requirement 8)
              =================================================================== */}
          {activeTab === 'banners' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800">
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <ImageIcon className="w-5 h-5 text-emerald-600" />
                    <span>{t('হোমপেজ ব্যানার কন্ট্রোল (Hero Banners)', 'Homepage Hero Banners')}</span>
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    {t(
                      'হিরো স্লাইডারে টেক্সটসহ ব্যানার অথবা শুধু পূর্ণ-স্ক্রিন ইমেজ স্লাইডার অ্যাডমিন থেকে যোগ ও নিয়ন্ত্রণ করুন।',
                      'Manage hero slider banners with full overlay text or clean image-only full-bleed slides.'
                    )}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    data-testid="add-image-only-banner-btn"
                    onClick={() => handleOpenAddBanner(true)}
                    className="px-3.5 py-2.5 bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
                  >
                    <ImageIcon className="w-4 h-4 text-emerald-400" />
                    <span>{t('শুধু ইমেজ স্লাইড যোগ করুন', 'Add Image-Only Slide')}</span>
                  </button>
                  <button
                    type="button"
                    data-testid="add-banner-btn"
                    onClick={() => handleOpenAddBanner(false)}
                    className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-md shadow-emerald-600/20"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{t('নতুন ব্যানার যোগ করুন', 'Add New Banner')}</span>
                  </button>
                </div>
              </div>

              {/* Banners Grid List */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6" data-testid="admin-banners-grid">
                {assignUniqueListKeys(banners, 'banner', b => [b.id, b.imageUrl]).map(({ item: b, key }) => {
                  const imgOnly = isImageOnlyBanner(b);
                  return (
                    <div
                      key={key}
                      data-testid={`admin-banner-card-${b.id}`}
                      className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm flex flex-col justify-between"
                    >
                      <div className="relative h-48 bg-slate-950 overflow-hidden">
                        <img
                          src={b.imageUrl}
                          alt={b.titleEn || b.titleBn || `Banner #${b.position}`}
                          className="w-full h-full object-cover object-center"
                        />
                        {imgOnly ? (
                          <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
                            <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-slate-950/85 text-white border border-white/20 backdrop-blur-xs">
                              {t('শুধু ইমেজ স্লাইড', 'Image Only')} · #{b.position}
                            </span>
                            <span
                              className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold ${
                                b.isActive ? 'bg-emerald-500 text-white' : 'bg-slate-600 text-slate-200'
                              }`}
                            >
                              {b.isActive ? t('সক্রিয়', 'ACTIVE') : t('নিষ্ক্রিয়', 'INACTIVE')}
                            </span>
                          </div>
                        ) : (
                          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/40 to-transparent p-4 flex flex-col justify-between text-white">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5">
                                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-900/75 text-slate-200">
                                  #{b.position}
                                </span>
                                {(lang === 'bn' ? b.badgeBn : b.badgeEn) && (
                                  <span className="text-[10px] font-bold uppercase bg-emerald-600 px-2 py-0.5 rounded-full text-white">
                                    {lang === 'bn' ? b.badgeBn : b.badgeEn}
                                  </span>
                                )}
                              </div>
                              <span
                                className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold ${
                                  b.isActive ? 'bg-emerald-500 text-white' : 'bg-slate-600 text-slate-200'
                                }`}
                              >
                                {b.isActive ? t('সক্রিয়', 'ACTIVE') : t('নিষ্ক্রিয়', 'INACTIVE')}
                              </span>
                            </div>
                            <div>
                              <h3 className="text-base font-black leading-tight text-white line-clamp-2">
                                {lang === 'bn' ? b.titleBn : b.titleEn}
                              </h3>
                              <p className="text-[11px] text-slate-300 line-clamp-1 mt-1">
                                {lang === 'bn' ? b.subtitleBn : b.subtitleEn}
                              </p>
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="p-4 space-y-3">
                        {imgOnly ? (
                          <div className="text-xs space-y-1">
                            <div className="text-slate-800 dark:text-slate-100 font-bold">
                              {t('শুধু ইমেজ হিরো স্লাইডার (কোনো টেক্সট/বাটন ওভারলে নেই)', 'Image-Only Hero Slide (No Text/Button Overlay)')}
                            </div>
                            <div className="text-slate-500 text-[11px] truncate">
                              {b.linkUrl
                                ? `${t('ক্লিক লিংক:', 'Click Link:')} ${b.linkUrl}`
                                : t('ক্লিক লিংক: নেই (নন-ক্লিকেবল ইমেজ)', 'Click Link: None (Pure image display)')}
                            </div>
                          </div>
                        ) : (
                          <div className="text-xs space-y-1">
                            <div className="text-slate-500 font-medium">
                              {t('বিকল্প টাইটেল:', 'Alt Title:')}{' '}
                              <strong className="text-slate-900 dark:text-white font-bold">
                                {lang === 'bn' ? b.titleEn : b.titleBn}
                              </strong>
                            </div>
                            <div className="text-slate-500 text-[11px] truncate">
                              {t('বাটন টেক্সট:', 'Button Text:')}{' '}
                              {lang === 'bn' ? b.buttonTextBn : b.buttonTextEn} ({b.linkUrl || '—'})
                            </div>
                          </div>
                        )}

                        <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
                          {/* Active Toggle */}
                          <button
                            type="button"
                            onClick={() => updateBanner(b.id, { isActive: !b.isActive })}
                            className={`text-xs font-bold px-3 py-1 rounded-full cursor-pointer transition-colors ${
                              b.isActive
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                : 'bg-slate-100 text-slate-500 dark:bg-slate-800'
                            }`}
                          >
                            {b.isActive ? t('সক্রিয় (Active)', 'Active') : t('নিষ্ক্রিয় (Inactive)', 'Inactive')}
                          </button>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              data-testid={`edit-banner-${b.id}`}
                              onClick={() => handleEditBanner(b)}
                              aria-label={t('ব্যানার সম্পাদনা', 'Edit banner')}
                              className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 text-xs font-bold cursor-pointer"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              data-testid={`delete-banner-${b.id}`}
                              onClick={() => deleteBanner(b.id)}
                              aria-label={t('ব্যানার মুছুন', 'Delete banner')}
                              className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 text-rose-600 text-xs font-bold cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Add / Edit Banner Modal */}
              {isAddingBanner && (
                <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
                  <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 max-h-[90vh] overflow-y-auto">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800 mb-4">
                      <h3 className="text-base font-bold text-slate-900 dark:text-white">
                        {editingBanner ? t('ব্যানার সম্পাদনা করুন', 'Edit Banner') : t('নতুন ব্যানার তৈরি করুন', 'Create New Banner')}
                      </h3>
                      <button type="button" onClick={() => setIsAddingBanner(false)} className="text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer">
                        <X className="w-5 h-5" />
                      </button>
                    </div>

                    <form onSubmit={handleSaveBanner} className="space-y-4 text-xs">
                      {/* Slide Mode Selector: Full Content vs Image Only */}
                      <div>
                        <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1.5">
                          {t('হিরো স্লাইডার ধরন', 'Hero Slide Display Mode')}
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            data-testid="banner-mode-full"
                            onClick={() => setBImageOnly(false)}
                            className={`px-3 py-2.5 rounded-xl border text-left font-bold transition-all cursor-pointer ${
                              !bImageOnly
                                ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 ring-1 ring-emerald-500/30'
                                : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            <div className="text-xs">{t('ইমেজ + টেক্সট ও বাটন', 'Full Banner (Text + Image)')}</div>
                            <div className="text-[10px] font-normal opacity-80 mt-0.5">
                              {t('টাইটেল, ব্যাজ ও CTA বাটনসহ', 'Headline, badge & CTA button')}
                            </div>
                          </button>

                          <button
                            type="button"
                            data-testid="banner-mode-image-only"
                            onClick={() => {
                              setBImageOnly(true);
                              if (!editingBanner && bLinkUrl === '#store-sections') {
                                setBLinkUrl('');
                              }
                            }}
                            className={`px-3 py-2.5 rounded-xl border text-left font-bold transition-all cursor-pointer ${
                              bImageOnly
                                ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 ring-1 ring-emerald-500/30'
                                : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            <div className="text-xs">{t('শুধু ইমেজ স্লাইডার', 'Image Only (No Text)')}</div>
                            <div className="text-[10px] font-normal opacity-80 mt-0.5">
                              {t('কোনো লেখা ছাড়াই পূর্ণ ছবি', 'Pure banner image across slider')}
                            </div>
                          </button>
                        </div>
                      </div>

                      {bImageOnly && (
                        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-[11px] font-semibold">
                          {t(
                            'এই স্লাইডে ফ্রন্টএন্ডে কোনো টাইটেল, ব্যাজ বা বাটন ওভারলে থাকবে না — শুধু পূর্ণ সাইজের ব্যানার ছবিটি দেখাবে।',
                            'Frontend will render only the full-bleed banner image for this slide with zero text or button overlay.'
                          )}
                        </div>
                      )}

                      {/* Image URL + File Upload + Live Preview */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <label className="text-slate-700 dark:text-slate-300 font-bold">
                            {t('ব্যানার ইমেজ URL বা আপলোড', 'Banner Image URL or File')} *
                          </label>
                          <label className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg font-bold cursor-pointer hover:border-emerald-500 text-[11px] text-slate-700 dark:text-slate-200">
                            <Upload className="w-3.5 h-3.5 text-emerald-600" />
                            <span>{t('ছবি আপলোড', 'Upload Image')}</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={e => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                const reader = new FileReader();
                                reader.onload = () => {
                                  if (typeof reader.result === 'string') {
                                    setBImageUrl(reader.result);
                                  }
                                };
                                reader.readAsDataURL(file);
                              }}
                            />
                          </label>
                        </div>

                        <input
                          required
                          type="text"
                          data-testid="banner-image-url-input"
                          value={bImageUrl}
                          onChange={e => setBImageUrl(e.target.value)}
                          placeholder="https://images.unsplash.com/... or /assets/banner.jpg"
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-lg border border-slate-300 dark:border-slate-700 font-mono"
                        />

                        {bImageUrl.trim() && (
                          <div className="relative h-32 rounded-xl overflow-hidden bg-slate-950 border border-slate-200 dark:border-slate-700">
                            <img
                              src={bImageUrl}
                              alt="Banner preview"
                              className="w-full h-full object-cover object-center"
                            />
                          </div>
                        )}
                      </div>

                      {!bImageOnly && (
                        <>
                          <div>
                            <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                              {t('ব্যানার টাইটেল (বাংলা)', 'Banner Title (Bengali)')} *
                            </label>
                            <input
                              required
                              type="text"
                              value={bTitleBn}
                              onChange={e => setBTitleBn(e.target.value)}
                              placeholder="সেরা মানের গ্যাজেট ও লাইফস্টাইল..."
                              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-lg border border-slate-300 dark:border-slate-700 font-medium"
                            />
                          </div>

                          <div>
                            <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                              {t('ব্যানার টাইটেল (ইংরেজি)', 'Banner Title (English)')} *
                            </label>
                            <input
                              required
                              type="text"
                              value={bTitleEn}
                              onChange={e => setBTitleEn(e.target.value)}
                              placeholder="Curated Electronics & Lifestyle..."
                              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-lg border border-slate-300 dark:border-slate-700 font-medium"
                            />
                          </div>

                          <div>
                            <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                              {t('সাবটাইটেল / অফার বিবরণ (বাংলা)', 'Subtitle (Bengali)')}
                            </label>
                            <textarea
                              rows={2}
                              value={bSubtitleBn}
                              onChange={e => setBSubtitleBn(e.target.value)}
                              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-lg border border-slate-300 dark:border-slate-700"
                            />
                          </div>

                          <div>
                            <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                              {t('সাবটাইটেল / অফার বিবরণ (ইংরেজি)', 'Subtitle (English)')}
                            </label>
                            <textarea
                              rows={2}
                              value={bSubtitleEn}
                              onChange={e => setBSubtitleEn(e.target.value)}
                              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-lg border border-slate-300 dark:border-slate-700"
                            />
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                                {t('ব্যাজ টেক্সট (বাংলা)', 'Badge Text (Bengali)')}
                              </label>
                              <input
                                type="text"
                                value={bBadgeBn}
                                onChange={e => setBBadgeBn(e.target.value)}
                                placeholder="হট ডিল ৫০% ছাড়"
                                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-lg border border-slate-300 dark:border-slate-700"
                              />
                            </div>
                            <div>
                              <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                                {t('ব্যাজ টেক্সট (ইংরেজি)', 'Badge Text (English)')}
                              </label>
                              <input
                                type="text"
                                value={bBadgeEn}
                                onChange={e => setBBadgeEn(e.target.value)}
                                placeholder="Hot Deal 50% Off"
                                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-lg border border-slate-300 dark:border-slate-700"
                              />
                            </div>
                          </div>
                        </>
                      )}

                      <div className={`grid grid-cols-1 ${bImageOnly ? 'sm:grid-cols-2' : 'sm:grid-cols-3'} gap-3`}>
                        {!bImageOnly && (
                          <>
                            <div>
                              <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                                {t('বাটন টেক্সট (বাংলা)', 'Button Text (BN)')}
                              </label>
                              <input
                                type="text"
                                value={bButtonTextBn}
                                onChange={e => setBButtonTextBn(e.target.value)}
                                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-lg border border-slate-300 dark:border-slate-700"
                              />
                            </div>
                            <div>
                              <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                                {t('বাটন টেক্সট (ইংরেজি)', 'Button Text (EN)')}
                              </label>
                              <input
                                type="text"
                                value={bButtonTextEn}
                                onChange={e => setBButtonTextEn(e.target.value)}
                                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-lg border border-slate-300 dark:border-slate-700"
                              />
                            </div>
                          </>
                        )}
                        <div>
                          <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                            {bImageOnly
                              ? t('ক্লিক লিংক (ঐচ্ছিক)', 'Click Link (Optional)')
                              : t('বাটন লিংক (URL)', 'Button Link')}
                          </label>
                          <input
                            type="text"
                            value={bLinkUrl}
                            onChange={e => setBLinkUrl(e.target.value)}
                            placeholder={bImageOnly ? '#store-sections বা খালি রাখুন' : '#store-sections'}
                            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-lg border border-slate-300 dark:border-slate-700 font-mono"
                          />
                        </div>
                        {bImageOnly && (
                          <div>
                            <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                              {t('স্লাইড সিরিয়াল (Position)', 'Slide Order')}
                            </label>
                            <input
                              type="number"
                              min={1}
                              value={bPosition}
                              onChange={e => setBPosition(Math.max(1, Number(e.target.value) || 1))}
                              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-lg border border-slate-300 dark:border-slate-700 font-mono"
                            />
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-4 pt-2">
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            id="bannerActiveCheckbox"
                            checked={bIsActive}
                            onChange={e => setBIsActive(e.target.checked)}
                            className="accent-emerald-600 w-4 h-4"
                          />
                          <label htmlFor="bannerActiveCheckbox" className="font-bold text-slate-700 dark:text-slate-300 cursor-pointer">
                            {t('হোমপেজে সক্রিয় রাখুন', 'Active in Storefront')}
                          </label>
                        </div>

                        {!bImageOnly && (
                          <div className="flex items-center gap-2">
                            <label className="font-bold text-slate-600 dark:text-slate-400">
                              {t('সিরিয়াল:', 'Order:')}
                            </label>
                            <input
                              type="number"
                              min={1}
                              value={bPosition}
                              onChange={e => setBPosition(Math.max(1, Number(e.target.value) || 1))}
                              className="w-16 px-2 py-1 bg-slate-50 dark:bg-slate-800 rounded-lg border border-slate-300 dark:border-slate-700 font-mono text-center"
                            />
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-3 pt-3">
                        <button
                          type="button"
                          onClick={() => setIsAddingBanner(false)}
                          className="py-2.5 px-4 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl font-bold cursor-pointer"
                        >
                          {t('বাতিল', 'Cancel')}
                        </button>
                        <button
                          type="submit"
                          data-testid="save-banner-btn"
                          className="py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold transition-all cursor-pointer shadow-md"
                        >
                          {t('সংরক্ষণ করুন', 'Save Banner')}
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ===================================================================
              TAB: PRODUCTS & VARIANTS
              =================================================================== */}
          {activeTab === 'products' && (
            <div className="space-y-6">
              {/* Product Sub-Tabs + Add Button */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setProductSubTab('active')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                      productSubTab === 'active'
                        ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm'
                        : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <Package className="w-3.5 h-3.5" />
                    <span>{t('সক্রিয় পণ্য', 'Active Products')}</span>
                    <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-emerald-500 text-white font-mono">
                      {activeProducts.length}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (!sortingCategorySlug && categories[0]) {
                        setSortingCategorySlug(categories[0].slug);
                      }
                      setProductSubTab('sorting');
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                      productSubTab === 'sorting'
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'text-slate-500 hover:text-emerald-600 dark:hover:text-emerald-400'
                    }`}
                  >
                    <ArrowUpDown className="w-3.5 h-3.5" />
                    <span>{t('ক্যাটাগরি ও পণ্য সর্টিং', 'Category & Product Sorting')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setProductSubTab('trash')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                      productSubTab === 'trash'
                        ? 'bg-rose-600 text-white shadow-sm'
                        : 'text-slate-500 hover:text-rose-600 dark:hover:text-rose-400'
                    }`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{t('ট্র্যাশ / রিসাইকেল বিন', 'Trash / Deleted')}</span>
                    <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-rose-200 dark:bg-rose-950 text-rose-800 dark:text-rose-200 font-mono">
                      {trashProducts.length}
                    </span>
                  </button>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-[11px] text-slate-400 hidden md:inline">
                    {t('বিক্রি হওয়া পণ্য ডিলিট সুরক্ষিত', 'Sold items protected from deletion')}
                  </span>
                  <button
                    type="button"
                    onClick={openAddProductModal}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-md shadow-emerald-600/20"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{t('নতুন পণ্য যোগ করুন', 'Add New Product')}</span>
                  </button>
                </div>
              </div>

              {/* ACTIVE PRODUCTS LIST */}
              {productSubTab === 'active' && (() => {
                const visibleActiveProducts =
                  productListCategoryFilter === 'all'
                    ? activeProducts
                    : activeProducts.filter(
                        p => String(p.category || '').toLowerCase() === productListCategoryFilter.toLowerCase()
                      );

                return (
                  <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        {t('সকল সক্রিয় পণ্য তালিকা', 'Active Products Catalog')} ({visibleActiveProducts.length})
                      </h3>

                      <div className="flex flex-wrap items-center gap-2">
                        <label className="text-[11px] font-semibold text-slate-500">
                          {t('ক্যাটাগরি ফিল্টার:', 'Filter Category:')}
                        </label>
                        <select
                          aria-label={t('ক্যাটাগরি ফিল্টার', 'Filter Category')}
                          value={productListCategoryFilter}
                          onChange={e => setProductListCategoryFilter(e.target.value)}
                          className="px-3 py-1.5 text-xs font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-emerald-500"
                        >
                          <option value="all">{t('সকল ক্যাটাগরি', 'All Categories')} ({activeProducts.length})</option>
                          {assignUniqueListKeys(categories, 'cat-opt', c => [c.slug, c.id]).map(({ item: cat, key }) => (
                            <option key={key} value={cat.slug}>
                              {cat.name[lang]} ({cat.itemCount})
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-xs text-left">
                        <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 font-bold">
                          <tr>
                            <th className="p-3">#</th>
                            <th className="p-3">{t('পণ্য', 'Product')}</th>
                            <th className="p-3">{t('ক্যাটাগরি', 'Category')}</th>
                            <th className="p-3">{t('মূল্য', 'Price')}</th>
                            <th className="p-3">{t('স্টক', 'Stock')}</th>
                            <th className="p-3">{t('রেটিং', 'Rating')}</th>
                            <th className="p-3">{t('বিক্রি', 'Sold')}</th>
                            <th className="p-3 text-right">{t('অ্যাকশন', 'Actions')}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                          {assignUniqueListKeys(visibleActiveProducts, 'prod', p => [p.id, p.sku, p.slug]).map(({ item: prod, key, index: idx }) => (
                            <tr key={key} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                              <td className="p-3 font-mono font-bold text-slate-400">#{idx + 1}</td>
                              <td className="p-3 flex items-center gap-3">
                                <img src={prod.image} alt={prod.name[lang]} className="w-10 h-10 rounded-lg object-cover shrink-0" />
                                <div>
                                  <strong className="text-slate-900 dark:text-white block font-bold">{prod.name[lang]}</strong>
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className="text-[10px] text-slate-400 font-mono">{prod.sku}</span>
                                    {prod.productType === 'bundle' && prod.bundleConfig?.enabled && (
                                      <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                                        {t('বান্ডেল', 'Bundle')}
                                      </span>
                                    )}
                                    {prod.bulkDiscountConfig?.enabled && (prod.bulkDiscountConfig.tiers?.length || 0) > 0 && (
                                      <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                                        {t('বাল্ক সেভিংস', 'Bulk')}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </td>
                              <td className="p-3 text-slate-600 dark:text-slate-300 font-medium">
                                {prod.categoryName[lang]}
                              </td>
                              <td className="p-3 font-mono font-bold text-slate-900 dark:text-white">
                                ৳{prod.price.toLocaleString()}
                              </td>
                              <td className="p-3">
                                <span className={`px-2 py-0.5 rounded font-mono font-bold ${prod.stock <= 5 ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300' : 'bg-slate-100 dark:bg-slate-800'}`}>
                                  {prod.stock}
                                </span>
                              </td>
                              <td className="p-3 font-mono text-amber-600 dark:text-amber-400 font-bold">
                                <span className="inline-flex items-center gap-1">
                                  <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                                  {Number(prod.rating || 4.8).toFixed(1)} ({prod.reviewCount || 0})
                                </span>
                              </td>
                              <td className="p-3 font-mono text-emerald-600 dark:text-emerald-400 font-bold">
                                {prod.salesCount || 0}
                              </td>
                              <td className="p-3 text-right">
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => openEditProductModal(prod)}
                                    className="px-2.5 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-emerald-600 hover:text-white text-slate-700 dark:text-slate-200 rounded-lg font-bold text-[11px] cursor-pointer inline-flex items-center gap-1"
                                  >
                                    <Edit className="w-3 h-3" />
                                    <span>{t('সম্পাদনা', 'Edit')}</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => softDeleteProduct(prod.id)}
                                    className="px-2.5 py-1 bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 text-rose-600 rounded-lg font-bold text-[11px] cursor-pointer"
                                  >
                                    {t('ট্র্যাশ', 'Trash')}
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              })()}

              {/* CATEGORY & CATEGORY-WISE PRODUCT SORTING */}
              {productSubTab === 'sorting' && (() => {
                const effectiveCatSlug =
                  sortingCategorySlug && categories.some(c => c.slug === sortingCategorySlug)
                    ? sortingCategorySlug
                    : categories[0]?.slug || '';
                const selectedCatObj = categories.find(c => c.slug === effectiveCatSlug);
                const categoryProducts = activeProducts.filter(
                  p => String(p.category || '').toLowerCase() === effectiveCatSlug.toLowerCase()
                );

                const moveCategoryAt = async (index: number, delta: -1 | 1) => {
                  const target = index + delta;
                  if (target < 0 || target >= categories.length) return;
                  const ordered = categories.map(c => c.slug);
                  const [moved] = ordered.splice(index, 1);
                  ordered.splice(target, 0, moved);
                  await reorderCategories(ordered);
                  showFeedback(
                    t('ক্যাটাগরি অর্ডার সেভ হয়েছে — হোমপেজে লাইভ আপডেট হয়েছে', 'Category order saved — live on homepage'),
                    'success'
                  );
                };

                const moveCategoryByDrop = async (targetSlug: string) => {
                  if (!draggedCategorySlug || draggedCategorySlug === targetSlug) return;
                  const ordered = categories.map(c => c.slug);
                  const fromIdx = ordered.indexOf(draggedCategorySlug);
                  const toIdx = ordered.indexOf(targetSlug);
                  if (fromIdx === -1 || toIdx === -1) return;
                  const [moved] = ordered.splice(fromIdx, 1);
                  ordered.splice(toIdx, 0, moved);
                  setDraggedCategorySlug(null);
                  await reorderCategories(ordered);
                  showFeedback(
                    t('ক্যাটাগরি অর্ডার সেভ হয়েছে — হোমপেজে লাইভ আপডেট হয়েছে', 'Category order saved — live on homepage'),
                    'success'
                  );
                };

                const moveCategoryProductAt = async (index: number, delta: -1 | 1) => {
                  const target = index + delta;
                  if (target < 0 || target >= categoryProducts.length) return;
                  const ordered = categoryProducts.map(p => p.id);
                  const [moved] = ordered.splice(index, 1);
                  ordered.splice(target, 0, moved);
                  await reorderCategoryProducts(effectiveCatSlug, ordered);
                  showFeedback(
                    t('পণ্য সর্টিং সেভ হয়েছে — হোমপেজে লাইভ আপডেট হয়েছে', 'Product order saved — live on homepage'),
                    'success'
                  );
                };

                const moveCategoryProductByDrop = async (targetProdId: string) => {
                  if (!draggedProductId || draggedProductId === targetProdId) return;
                  const ordered = categoryProducts.map(p => p.id);
                  const fromIdx = ordered.indexOf(draggedProductId);
                  const toIdx = ordered.indexOf(targetProdId);
                  if (fromIdx === -1 || toIdx === -1) return;
                  const [moved] = ordered.splice(fromIdx, 1);
                  ordered.splice(toIdx, 0, moved);
                  setDraggedProductId(null);
                  await reorderCategoryProducts(effectiveCatSlug, ordered);
                  showFeedback(
                    t('পণ্য সর্টিং সেভ হয়েছে — হোমপেজে লাইভ আপডেট হয়েছে', 'Product order saved — live on homepage'),
                    'success'
                  );
                };

                return (
                  <div className="space-y-4">
                    <div className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                      <div className="flex items-start gap-2.5">
                        <ArrowUpDown className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <div>
                          <strong className="text-slate-900 dark:text-white block">
                            {t('ক্যাটাগরি এবং ক্যাটাগরি অনুযায়ী পণ্য সর্টিং', 'Category & Category-Wise Product Sorting')}
                          </strong>
                          <span className="text-slate-600 dark:text-slate-300 text-[11px]">
                            {t(
                              'এখানে যেভাবে ক্যাটাগরি ও প্রতিটি ক্যাটাগরির পণ্য সাজাবেন, ফ্রন্টএন্ডের হোমপেজ ও ক্যাটাগরি পেজে ঠিক সেই ক্রমানুসারে প্রদর্শিত হবে।',
                              'Order categories on the left and sort products inside each category on the right. The Storefront home page updates automatically.'
                            )}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                      {/* Left Column: Category Order */}
                      <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                        <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                          <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                            <FolderTree className="w-4 h-4 text-emerald-600" />
                            <span>{t('১. ক্যাটাগরি ক্রম (Category Order)', '1. Category Order')}</span>
                          </h3>
                          <span className="text-[10px] font-mono text-slate-400">
                            {categories.length} {t('টি', 'total')}
                          </span>
                        </div>

                        <div className="space-y-2">
                          {assignUniqueListKeys(categories, 'sort-cat', c => [c.slug, c.id]).map(({ item: cat, key, index: idx }) => {
                            const isSelected = cat.slug === effectiveCatSlug;
                            return (
                              <div
                                key={key}
                                draggable
                                onDragStart={() => setDraggedCategorySlug(cat.slug)}
                                onDragOver={e => e.preventDefault()}
                                onDrop={() => moveCategoryByDrop(cat.slug)}
                                onClick={() => setSortingCategorySlug(cat.slug)}
                                className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 cursor-pointer transition-all ${
                                  isSelected
                                    ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/40 ring-1 ring-emerald-500'
                                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/30 hover:border-slate-300'
                                }`}
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <GripVertical className="w-3.5 h-3.5 text-slate-400 shrink-0 cursor-grab" />
                                  <span className="w-6 h-6 rounded-md bg-slate-900 dark:bg-slate-700 text-white text-[10px] font-mono font-bold flex items-center justify-center shrink-0">
                                    #{idx + 1}
                                  </span>
                                  <div className="min-w-0">
                                    <span className="text-xs font-bold text-slate-900 dark:text-white block truncate">
                                      {cat.name[lang]}
                                    </span>
                                    <span className="text-[10px] text-slate-400 font-mono">
                                      {cat.itemCount} {t('টি পণ্য', 'products')}
                                    </span>
                                  </div>
                                </div>

                                <div className="flex items-center gap-1 shrink-0" onClick={e => e.stopPropagation()}>
                                  <button
                                    type="button"
                                    disabled={idx === 0}
                                    onClick={() => moveCategoryAt(idx, -1)}
                                    aria-label={t(`${cat.name[lang]} উপরে নিন`, `Move ${cat.name[lang]} up`)}
                                    className="p-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-emerald-500 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                                  >
                                    <ArrowUp className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={idx === categories.length - 1}
                                    onClick={() => moveCategoryAt(idx, 1)}
                                    aria-label={t(`${cat.name[lang]} নিচে নিন`, `Move ${cat.name[lang]} down`)}
                                    className="p-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-emerald-500 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                                  >
                                    <ArrowDown className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Right Column: Products inside Selected Category */}
                      <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                          <div>
                            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                              <Package className="w-4 h-4 text-emerald-600" />
                              <span>
                                {t('২. ক্যাটাগরি অনুযায়ী পণ্য সর্টিং:', '2. Products in Category:')}{' '}
                                <span className="text-emerald-600 dark:text-emerald-400">
                                  {selectedCatObj ? selectedCatObj.name[lang] : effectiveCatSlug}
                                </span>
                              </span>
                            </h3>
                            <p className="text-[11px] text-slate-400 mt-0.5">
                              {t(
                                'ড্র্যাগ করে বা ↑ / ↓ বাটনে ক্লিক করে পণ্যের প্রদর্শন ক্রম পরিবর্তন করুন।',
                                'Drag rows or click ↑ / ↓ arrows to sort display order within this category.'
                              )}
                            </p>
                          </div>
                          <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                            {categoryProducts.length} {t('টি পণ্য', 'products')}
                          </span>
                        </div>

                        {categoryProducts.length === 0 ? (
                          <div className="py-12 text-center text-xs text-slate-400 bg-slate-50 dark:bg-slate-800/40 rounded-xl">
                            {t('এই ক্যাটাগরিতে কোনো সক্রিয় পণ্য নেই', 'No active products in this category')}
                          </div>
                        ) : (
                          <div className="space-y-2">
                            {assignUniqueListKeys(categoryProducts, 'sort-prod', p => [p.id, p.sku, p.slug]).map(({ item: prod, key, index: idx }) => (
                              <div
                                key={key}
                                draggable
                                onDragStart={() => setDraggedProductId(prod.id)}
                                onDragOver={e => e.preventDefault()}
                                onDrop={() => moveCategoryProductByDrop(prod.id)}
                                className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/30 hover:border-emerald-400 flex items-center justify-between gap-3 transition-all"
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <GripVertical className="w-4 h-4 text-slate-400 shrink-0 cursor-grab" />
                                  <span className="w-6 h-6 rounded-md bg-emerald-600 text-white text-[10px] font-mono font-bold flex items-center justify-center shrink-0">
                                    #{idx + 1}
                                  </span>
                                  <img
                                    src={prod.image}
                                    alt={prod.name[lang]}
                                    className="w-10 h-10 rounded-lg object-cover shrink-0 border border-slate-200 dark:border-slate-700"
                                  />
                                  <div className="min-w-0">
                                    <strong className="text-xs font-bold text-slate-900 dark:text-white block truncate">
                                      {prod.name[lang]}
                                    </strong>
                                    <span className="text-[10px] text-slate-400 font-mono">
                                      ৳{prod.price.toLocaleString()} • {t('স্টক', 'Stock')}: {prod.stock} • {prod.sku}
                                    </span>
                                  </div>
                                </div>

                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    disabled={idx === 0}
                                    onClick={() => moveCategoryProductAt(idx, -1)}
                                    aria-label={t(`${prod.name[lang]} উপরে নিন`, `Move ${prod.name[lang]} up`)}
                                    className="p-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-emerald-500 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                                  >
                                    <ArrowUp className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={idx === categoryProducts.length - 1}
                                    onClick={() => moveCategoryProductAt(idx, 1)}
                                    aria-label={t(`${prod.name[lang]} নিচে নিন`, `Move ${prod.name[lang]} down`)}
                                    className="p-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-emerald-500 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                                  >
                                    <ArrowDown className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* TRASH PRODUCTS LIST */}
              {productSubTab === 'trash' && (
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-rose-600 flex items-center gap-2">
                      <Trash2 className="w-4 h-4" />
                      <span>{t('ট্র্যাশ তালিকা (Soft-Deleted)', 'Trash / Recycled Products')} ({trashProducts.length})</span>
                    </h3>
                  </div>

                  {trashProducts.length === 0 ? (
                    <div className="py-12 text-center text-slate-400 text-xs">
                      {t('রিসাইকেল বিনে কোনো পণ্য নেই', 'Trash is empty')}
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs text-left">
                        <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 font-bold">
                          <tr>
                            <th className="p-3">{t('পণ্য', 'Product')}</th>
                            <th className="p-3">{t('বিক্রি সংখ্যা', 'Units Sold')}</th>
                            <th className="p-3">{t('ডিলিট স্ট্যাটাস', 'Deletion Status')}</th>
                            <th className="p-3 text-right">{t('অ্যাকশন', 'Actions')}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                          {assignUniqueListKeys(trashProducts, 'trash-prod', p => [p.id, p.sku, p.slug]).map(({ item: prod, key }) => {
                            const isSold = (prod.salesCount || 0) > 0;
                            return (
                              <tr key={key} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                                <td className="p-3 flex items-center gap-3">
                                  <img src={prod.image} alt={prod.name[lang]} className="w-10 h-10 rounded-lg object-cover opacity-60" />
                                  <div>
                                    <strong className="text-slate-900 dark:text-white block font-bold">{prod.name[lang]}</strong>
                                    <span className="text-[10px] text-slate-400 font-mono">{prod.sku}</span>
                                  </div>
                                </td>
                                <td className="p-3 font-mono font-bold">
                                  {prod.salesCount || 0} {t('টি', 'sold')}
                                </td>
                                <td className="p-3">
                                  {isSold ? (
                                    <span className="text-[10px] text-rose-600 bg-rose-50 dark:bg-rose-950/60 px-2 py-0.5 rounded font-bold">
                                      {t('বিক্রি হওয়ার কারণে স্থায়ী ডিলিট অসম্ভব', 'Cannot permanently delete sold item')}
                                    </span>
                                  ) : (
                                    <span className="text-[10px] text-slate-500 font-medium">
                                      {t('স্থায়ী ডিলিট সম্ভব', 'Eligible for permanent deletion')}
                                    </span>
                                  )}
                                </td>
                                <td className="p-3 text-right space-x-2">
                                  <button
                                    type="button"
                                    onClick={() => restoreProduct(prod.id)}
                                    className="px-2.5 py-1 bg-emerald-600 text-white rounded-lg font-bold text-[11px] cursor-pointer hover:bg-emerald-700"
                                  >
                                    {t('রিস্টোর', 'Restore')}
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isSold}
                                    onClick={async () => {
                                      const res = await permanentDeleteProduct(prod.id);
                                      if (!res.success) {
                                        showFeedback(res.error || t('ডিলিট সম্ভব নয়', 'Cannot delete product'), 'error');
                                      } else {
                                        showFeedback(t('পণ্যটি ডাটাবেজ থেকে স্থায়ীভাবে মুছে ফেলা হয়েছে', 'Product permanently deleted'), 'success');
                                      }
                                    }}
                                    className="px-2.5 py-1 bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 rounded-lg font-bold text-[11px] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                                  >
                                    {t('স্থায়ী ডিলিট', 'Delete')}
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
              )}
            </div>
          )}

          {/* ===================================================================
              TAB: CATEGORIES (Dynamic counts & CRUD)
              =================================================================== */}
          {activeTab === 'categories' && (
            <div className="space-y-6">
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <FolderTree className="w-4 h-4 text-emerald-600" />
                      <span>{t('ক্যাটাগরি ম্যানেজমেন্ট ও স্বয়ংক্রিয় কাউন্ট', 'Categories & Dynamic Item Counts')}</span>
                    </h3>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {t('পণ্য যুক্ত বা ডিলিট হলে ক্যাটাগরির আইটেম কাউন্ট রিয়েল-টাইমে ডাটাবেজের সাথে আপডেট হয়।', 'Category counts dynamically sync with active database products.')}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={openAddCategoryModal}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-sm self-start sm:self-auto"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{t('নতুন ক্যাটাগরি যোগ করুন', 'Add Category')}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {assignUniqueListKeys(categories, 'cat-card', c => [c.id, c.slug]).map(({ item: cat, key, index: idx }) => (
                    <div
                      key={key}
                      draggable
                      onDragStart={() => setDraggedCategorySlug(cat.slug)}
                      onDragOver={e => e.preventDefault()}
                      onDrop={async () => {
                        if (!draggedCategorySlug || draggedCategorySlug === cat.slug) return;
                        const ordered = categories.map(c => c.slug);
                        const fromIdx = ordered.indexOf(draggedCategorySlug);
                        const toIdx = ordered.indexOf(cat.slug);
                        if (fromIdx === -1 || toIdx === -1) return;
                        const [moved] = ordered.splice(fromIdx, 1);
                        ordered.splice(toIdx, 0, moved);
                        setDraggedCategorySlug(null);
                        await reorderCategories(ordered);
                        showFeedback(t('ক্যাটাগরি অর্ডার সেভ হয়েছে', 'Category order saved'), 'success');
                      }}
                      className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="w-7 h-7 rounded-lg bg-slate-900 dark:bg-slate-700 text-white text-[11px] font-mono font-bold flex items-center justify-center shrink-0">
                            #{idx + 1}
                          </span>
                          <div className="min-w-0">
                            <strong className="text-slate-900 dark:text-white block font-bold text-xs truncate">{cat.name[lang]}</strong>
                            <span className="text-[10px] text-slate-400 font-mono block truncate">
                              {lang === 'bn' ? cat.name.en : cat.name.bn} ({cat.slug})
                            </span>
                          </div>
                        </div>

                        <span className="text-xs font-black text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950 px-2 py-0.5 rounded-full font-mono shrink-0">
                          {cat.itemCount} {t('টি', 'items')}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/60 dark:border-slate-700/60">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={async () => {
                              const ordered = categories.map(c => c.slug);
                              const [moved] = ordered.splice(idx, 1);
                              ordered.splice(idx - 1, 0, moved);
                              await reorderCategories(ordered);
                              showFeedback(t('ক্যাটাগরি অর্ডার সেভ হয়েছে', 'Category order saved'), 'success');
                            }}
                            aria-label={t(`${cat.name[lang]} আগে নিন`, `Move ${cat.name[lang]} earlier`)}
                            className="p-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:border-emerald-500 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === categories.length - 1}
                            onClick={async () => {
                              const ordered = categories.map(c => c.slug);
                              const [moved] = ordered.splice(idx, 1);
                              ordered.splice(idx + 1, 0, moved);
                              await reorderCategories(ordered);
                              showFeedback(t('ক্যাটাগরি অর্ডার সেভ হয়েছে', 'Category order saved'), 'success');
                            }}
                            aria-label={t(`${cat.name[lang]} পরে নিন`, `Move ${cat.name[lang]} later`)}
                            className="p-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:border-emerald-500 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSortingCategorySlug(cat.slug);
                              setActiveTab('products');
                              setProductSubTab('sorting');
                            }}
                            className="px-2 py-1 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 rounded-lg text-[10px] font-bold hover:bg-emerald-100 cursor-pointer inline-flex items-center gap-1"
                          >
                            <ArrowUpDown className="w-3 h-3" />
                            <span>{t('পণ্য সর্ট', 'Sort Products')}</span>
                          </button>
                        </div>

                        {confirmDeleteCatSlug === cat.slug ? (
                          <div className="flex items-center gap-1.5 text-[11px]">
                            <button
                              type="button"
                              onClick={async () => {
                                await deleteCategory(cat.slug);
                                setConfirmDeleteCatSlug(null);
                                showFeedback(t('ক্যাটাগরি মুছে ফেলা হয়েছে', 'Category deleted'), 'success');
                              }}
                              className="px-2 py-1 bg-rose-600 text-white rounded font-bold cursor-pointer"
                            >
                              {t('নিশ্চিত মুছুন', 'Confirm')}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteCatSlug(null)}
                              className="px-2 py-1 bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 rounded font-bold cursor-pointer"
                            >
                              {t('না', 'Cancel')}
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditCategoryModal(cat)}
                              className="px-2.5 py-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-[11px] font-bold hover:border-emerald-500 cursor-pointer inline-flex items-center gap-1"
                            >
                              <Edit className="w-3 h-3" />
                              <span>{t('সম্পাদনা', 'Edit')}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteCatSlug(cat.slug)}
                              className="p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg cursor-pointer"
                              aria-label={t('ক্যাটাগরি মুছুন', 'Delete category')}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ===================================================================
              TAB: ORDERS & INVOICES
              =================================================================== */}
          {activeTab === 'orders' && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <ShoppingBag className="w-4 h-4 text-emerald-600" />
                  <span>{t('অর্ডার তালিকা ও ইনভয়েস জেনারেটর', 'Orders & Printable Invoices')} ({orders.length})</span>
                </h3>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 font-bold">
                    <tr>
                      <th className="p-3">{t('অর্ডার নং', 'Order No')}</th>
                      <th className="p-3">{t('গ্রাহক ও মোবাইল', 'Customer & Phone')}</th>
                      <th className="p-3">{t('গেটওয়ে / মেথড', 'Gateway')}</th>
                      <th className="p-3">{t('মোট টাকা', 'Total')}</th>
                      <th className="p-3">{t('পেমেন্ট স্ট্যাটাস', 'Payment Status')}</th>
                      <th className="p-3">{t('অর্ডার স্ট্যাটাস', 'Order Status')}</th>
                      <th className="p-3 text-right">{t('ইনভয়েস ও অ্যাকশন', 'Invoice & Actions')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {assignUniqueListKeys(orders, 'order', o => [o.id, o.orderNumber]).map(({ item: order, key }) => (
                      <tr key={key} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                        <td className="p-3 font-mono font-bold text-slate-900 dark:text-white">
                          #{order.orderNumber}
                          {order.courierTrackingCode && (
                            <span className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-mono text-[10px] font-bold">
                              <Truck className="w-2.5 h-2.5" />
                              {order.courierName || order.courierCode || 'Courier'}: {order.courierTrackingCode}
                            </span>
                          )}
                        </td>
                        <td className="p-3">
                          <strong className="block text-slate-900 dark:text-white">{order.customerName}</strong>
                          <span className="text-[10px] text-slate-400 font-mono">{order.customerPhone}</span>
                        </td>
                        <td className="p-3">
                          <GatewayLogo code={order.paymentMethod} size="sm" />
                        </td>
                        <td className="p-3 font-mono font-bold text-slate-900 dark:text-white">
                          ৳{Number(order.total).toLocaleString()}
                        </td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            order.paymentStatus === 'paid' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                          }`}>
                            {order.paymentStatus === 'paid' ? t('পরিশোধিত', 'PAID') : t('বাকি / পেন্ডিং', 'PENDING')}
                          </span>
                        </td>
                        <td className="p-3">
                          <select
                            data-testid={`order-status-select-${order.id}`}
                            value={order.orderStatus}
                            onChange={async e => {
                              const nextStatus = e.target.value as any;
                              const res = await updateOrderStatus(order.id, nextStatus);
                              const logs = res?.notificationResults?.results || [];
                              const plan = res?.notificationResults?.plan;
                              if (plan && !plan.statusEnabled) {
                                showFeedback(
                                  t(
                                    `অর্ডার #${order.orderNumber} "${translateOrderStatus(nextStatus, 'bn')}" করা হয়েছে (এই স্ট্যাটাসের নোটিফিকেশন নিষ্ক্রিয়)।`,
                                    `Order #${order.orderNumber} updated to "${translateOrderStatus(nextStatus, 'en')}" (notifications disabled for this status).`
                                  ),
                                  'info'
                                );
                              } else if (logs.length > 0) {
                                const sentChannels = logs.map((l: any) => l.channel.toUpperCase()).join(', ');
                                showFeedback(
                                  t(
                                    `অর্ডার #${order.orderNumber} আপডেট হয়েছে ও ${sentChannels} নোটিফিকেশন পাঠানো হয়েছে!`,
                                    `Order #${order.orderNumber} updated & dispatched via: ${sentChannels}`
                                  ),
                                  'success'
                                );
                              }
                            }}
                            className="bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded px-2 py-1 text-[11px] font-bold"
                          >
                            <option value="pending">{translateOrderStatus('pending', lang)}</option>
                            <option value="confirmed">{translateOrderStatus('confirmed', lang)}</option>
                            <option value="processing">{translateOrderStatus('processing', lang)}</option>
                            <option value="shipped">{translateOrderStatus('shipped', lang)}</option>
                            <option value="delivered">{translateOrderStatus('delivered', lang)}</option>
                            <option value="cancelled">{translateOrderStatus('cancelled', lang)}</option>
                          </select>
                        </td>
                        <td className="p-3 text-right">
                          <div className="flex items-center justify-end gap-1.5 flex-wrap">
                            {Array.isArray(order.items) &&
                              order.items.some(
                                it =>
                                  it.customization &&
                                  (it.customization.mainImage ||
                                    (it.customization.extraImages && it.customization.extraImages.length > 0) ||
                                    it.customization.noteText)
                              ) && (
                                <button
                                  type="button"
                                  data-testid={`view-order-customization-${order.id}`}
                                  onClick={() => setViewingOrderCustomization(order)}
                                  className="p-1 px-2.5 bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 text-white rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shadow-xs"
                                  title={t('কাস্টমাইজড ছবি ও নোট দেখুন', 'View Custom Photos & Notes')}
                                >
                                  <ImageIcon className="w-3 h-3 text-emerald-400" />
                                  <span className="hidden sm:inline">{t('কাস্টম ফাইল', 'Custom Files')}</span>
                                </button>
                              )}

                            <button
                              type="button"
                              onClick={() => setViewingInvoiceOrder(order)}
                              className="p-1 px-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shadow-xs"
                              title={t('প্রিন্ট / PDF ইনভয়েস', 'Print / PDF Invoice')}
                            >
                              <Printer className="w-3 h-3" />
                              <span className="hidden sm:inline">{t('ইনভয়েস', 'Invoice')}</span>
                            </button>

                            <button
                              type="button"
                              data-testid={`notify-order-${order.id}`}
                              onClick={async () => {
                                const res = await resendOrderNotifications(order.id);
                                if (!res.success) {
                                  showFeedback(res.error || t('নোটিফিকেশন পাঠানো যায়নি।', 'Failed to send notification.'), 'error');
                                  return;
                                }
                                const logs = res.results || [];
                                if (logs.length === 0) {
                                  showFeedback(
                                    t('এই স্ট্যাটাস বা চ্যানেলের নোটিফিকেশন বন্ধ রয়েছে।', 'Notifications are disabled for this status or all channels.'),
                                    'info'
                                  );
                                } else {
                                  const chList = logs.map((l: any) => l.channel.toUpperCase()).join(', ');
                                  showFeedback(
                                    t(`#${order.orderNumber} এ নোটিফিকেশন পাঠানো হয়েছে (${chList})`, `Dispatched #${order.orderNumber} via ${chList}`),
                                    'success'
                                  );
                                }
                              }}
                              className="p-1 px-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shadow-xs"
                              title={t('SMS, WhatsApp ও Email নোটিফিকেশন পাঠান', 'Send SMS, WhatsApp & Email Notification')}
                            >
                              <Bell className="w-3 h-3" />
                              <span className="hidden sm:inline">{t('নোটিফাই', 'Notify')}</span>
                            </button>

                            <button
                              type="button"
                              onClick={async () => {
                                const links = await getWhatsAppInvoiceLinks(order);
                                if (!links.customerLink && (!links.adminLinks || links.adminLinks.length === 0)) {
                                  showFeedback(t('সঠিক হোয়াটসঅ্যাপ নম্বর পাওয়া যায়নি।', 'No valid WhatsApp number found.'), 'error');
                                  return;
                                }
                                setWaDispatchModal({
                                  orderNumber: order.orderNumber,
                                  customerLink: links.customerLink,
                                  adminLinks: links.adminLinks || [],
                                });
                              }}
                              className="p-1 px-2.5 bg-[#25D366] hover:bg-[#1EBE5D] text-white rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shadow-xs"
                              title={t('হোয়াটসঅ্যাপে ইনভয়েস পাঠান', 'Send Invoice via WhatsApp')}
                            >
                              <MessageSquare className="w-3 h-3" />
                              <span className="hidden sm:inline">{t('হোয়াটসঅ্যাপ', 'WhatsApp')}</span>
                            </button>

                            {!order.courierTrackingCode &&
                              order.orderStatus !== 'cancelled' &&
                              order.orderStatus !== 'delivered' && (
                                <button
                                  type="button"
                                  data-testid={`quick-courier-btn-${order.id}`}
                                  onClick={async () => {
                                    const activeCourier = resolveDefaultActiveCourier(courierProviders);
                                    if (!activeCourier) {
                                      showFeedback(
                                        t(
                                          'সক্রিয় কোনো কুরিয়ার নেই — Courier Delivery থেকে অন্তত একটি কুরিয়ার সক্রিয় (Enable) করুন।',
                                          'No active courier partner — enable one in Courier Delivery first.'
                                        ),
                                        'error'
                                      );
                                      return;
                                    }
                                    const res = await dispatchOrderToCourier({
                                      courierCode: activeCourier.code,
                                      orderId: order.id,
                                    });
                                    if (!res.success) {
                                      showFeedback(
                                        res.error || t('কুরিয়ার ডিসপ্যাচ ব্যর্থ হয়েছে।', 'Courier dispatch failed.'),
                                        'error'
                                      );
                                      return;
                                    }
                                    showFeedback(
                                      t(
                                        `#${order.orderNumber} ${activeCourier.nameBn}-এ পাঠানো হয়েছে (${res.shipment?.trackingCode})`,
                                        `#${order.orderNumber} dispatched via ${activeCourier.nameEn} (${res.shipment?.trackingCode})`
                                      ),
                                      'success'
                                    );
                                  }}
                                  className="p-1 px-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shadow-xs"
                                  title={t('সক্রিয় / ডিফল্ট কুরিয়ারে পাঠান', 'Dispatch to Default Active Courier')}
                                >
                                  <Truck className="w-3 h-3" />
                                  <span className="hidden sm:inline">{t('কুরিয়ার', 'Courier')}</span>
                                </button>
                              )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ===================================================================
              TAB: COURIER DELIVERY (Steadfast & Extensible Couriers)
              =================================================================== */}
          {activeTab === 'couriers' && <CourierPanel showFeedback={showFeedback} />}

          {/* ===================================================================
              TAB: DELIVERY DISTRICTS CRUD & SORTING
              =================================================================== */}
          {activeTab === 'districts' && (
            <div className="space-y-6">
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-emerald-600" />
                      <span>{t('ডেলিভারি জেলা ও শিপিং চার্জ ব্যবস্থাপনা', 'Delivery Districts & Shipping Charge CRUD')}</span>
                    </h3>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {t(
                        'চেকআউটের Select District তালিকায় প্রদর্শিত জেলা, ডেলিভারি চার্জ ও ক্রম এখানে পরিচালনা করুন।',
                        'Manage checkout Select District options, delivery charges (BDT), active status, and display order.'
                      )}
                    </p>
                  </div>

                  <button
                    type="button"
                    data-testid="add-district-btn"
                    onClick={openAddDistrictModal}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-sm self-start sm:self-auto"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{t('নতুন জেলা যোগ করুন', 'Add District')}</span>
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 font-bold">
                      <tr>
                        <th className="p-3">{t('ক্রম / সর্ট', 'Order / Sort')}</th>
                        <th className="p-3">{t('জেলার নাম (বাংলা ও ইংরেজি)', 'District Name (BN / EN)')}</th>
                        <th className="p-3 text-center">{t('ডেলিভারি চার্জ', 'Delivery Charge')}</th>
                        <th className="p-3 text-center">{t('অবস্থা', 'Status')}</th>
                        <th className="p-3 text-right">{t('অ্যাকশন', 'Actions')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800" data-testid="admin-districts-tbody">
                      {assignUniqueListKeys(deliveryDistricts, 'dist', d => [d.id, d.nameEn, d.nameBn]).map(({ item: dist, key, index: idx }) => (
                        <tr
                          key={key}
                          draggable
                          onDragStart={() => setDraggedDistrictId(dist.id)}
                          onDragOver={e => e.preventDefault()}
                          onDrop={async () => {
                            if (draggedDistrictId === null || draggedDistrictId === dist.id) return;
                            const ordered = deliveryDistricts.map(d => d.id);
                            const fromIdx = ordered.indexOf(draggedDistrictId);
                            const toIdx = ordered.indexOf(dist.id);
                            if (fromIdx === -1 || toIdx === -1) return;
                            const [moved] = ordered.splice(fromIdx, 1);
                            ordered.splice(toIdx, 0, moved);
                            setDraggedDistrictId(null);
                            await reorderDistricts(ordered);
                            showFeedback(t('ডেলিভারি জেলার ক্রম সংরক্ষিত হয়েছে', 'District order saved'), 'success');
                          }}
                          className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30"
                        >
                          <td className="p-3">
                            <div className="flex items-center gap-1.5">
                              <GripVertical className="w-3.5 h-3.5 text-slate-400 cursor-grab shrink-0" />
                              <span className="w-6 h-6 rounded-md bg-slate-900 dark:bg-slate-700 text-white text-[10px] font-mono font-bold flex items-center justify-center shrink-0">
                                #{idx + 1}
                              </span>
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={async () => {
                                  const ordered = deliveryDistricts.map(d => d.id);
                                  const [moved] = ordered.splice(idx, 1);
                                  ordered.splice(idx - 1, 0, moved);
                                  await reorderDistricts(ordered);
                                  showFeedback(t('ডেলিভারি জেলার ক্রম সংরক্ষিত হয়েছে', 'District order saved'), 'success');
                                }}
                                aria-label={t(`${dist.nameEn} উপরে নিন`, `Move ${dist.nameEn} up`)}
                                className="p-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded hover:border-emerald-500 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                              >
                                <ArrowUp className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === deliveryDistricts.length - 1}
                                onClick={async () => {
                                  const ordered = deliveryDistricts.map(d => d.id);
                                  const [moved] = ordered.splice(idx, 1);
                                  ordered.splice(idx + 1, 0, moved);
                                  await reorderDistricts(ordered);
                                  showFeedback(t('ডেলিভারি জেলার ক্রম সংরক্ষিত হয়েছে', 'District order saved'), 'success');
                                }}
                                aria-label={t(`${dist.nameEn} নিচে নিন`, `Move ${dist.nameEn} down`)}
                                className="p-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded hover:border-emerald-500 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                              >
                                <ArrowDown className="w-3 h-3" />
                              </button>
                            </div>
                          </td>
                          <td className="p-3">
                            <span className="font-bold text-slate-900 dark:text-white block">
                              {lang === 'bn' ? dist.nameBn : dist.nameEn}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              {lang === 'bn' ? dist.nameEn : dist.nameBn}
                            </span>
                          </td>
                          <td className="p-3 text-center font-mono font-bold text-emerald-600 dark:text-emerald-400">
                            ৳{dist.deliveryCharge}
                          </td>
                          <td className="p-3 text-center">
                            <button
                              type="button"
                              onClick={() => updateDistrict(dist.id, { isActive: !dist.isActive })}
                              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
                                dist.isActive
                                  ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700'
                                  : 'bg-slate-100 dark:bg-slate-800 text-slate-400 border border-slate-300 dark:border-slate-700'
                              }`}
                            >
                              <span className={`w-2 h-2 rounded-full ${dist.isActive ? 'bg-emerald-600 animate-pulse' : 'bg-slate-400'}`}></span>
                              <span>{dist.isActive ? t('সক্রিয়', 'Active') : t('নিষ্ক্রিয়', 'Inactive')}</span>
                            </button>
                          </td>
                          <td className="p-3 text-right">
                            {confirmDeleteDistrictId === dist.id ? (
                              <div className="inline-flex items-center gap-1 text-[10px]">
                                <button
                                  type="button"
                                  data-testid={`confirm-delete-district-${dist.id}`}
                                  onClick={async () => {
                                    await deleteDistrict(dist.id);
                                    setConfirmDeleteDistrictId(null);
                                    showFeedback(t('ডেলিভারি জেলা মুছে ফেলা হয়েছে', 'Delivery district deleted'), 'success');
                                  }}
                                  className="px-2 py-1 bg-rose-600 text-white rounded font-bold cursor-pointer"
                                >
                                  {t('নিশ্চিত', 'Confirm')}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteDistrictId(null)}
                                  className="px-2 py-1 bg-slate-200 dark:bg-slate-700 rounded font-bold cursor-pointer"
                                >
                                  {t('না', 'No')}
                                </button>
                              </div>
                            ) : (
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  data-testid={`edit-district-${dist.id}`}
                                  onClick={() => openEditDistrictModal(dist)}
                                  className="px-2.5 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-emerald-600 hover:text-white rounded-lg text-[11px] font-bold cursor-pointer inline-flex items-center gap-1"
                                >
                                  <Edit className="w-3 h-3" />
                                  <span>{t('সম্পাদনা', 'Edit')}</span>
                                </button>
                                <button
                                  type="button"
                                  data-testid={`delete-district-${dist.id}`}
                                  onClick={() => setConfirmDeleteDistrictId(dist.id)}
                                  aria-label={t('জেলা মুছুন', 'Delete district')}
                                  className="p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/60 rounded-lg cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                      {deliveryDistricts.length === 0 && (
                        <tr>
                          <td colSpan={5} className="p-6 text-center text-slate-400">
                            {t('কোনো ডেলিভারি জেলা যুক্ত করা হয়নি।', 'No delivery districts configured yet.')}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ===================================================================
              TAB: PAYMENT GATEWAYS & API KEYS
              =================================================================== */}
          {activeTab === 'payments' && (
            <div className="space-y-6">
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <CreditCard className="w-4 h-4 text-emerald-600" />
                      <span>{t('পেমেন্ট গেটওয়ে সেটিংস ও API কনফিগারেশন', 'Payment Gateways & API Credentials')}</span>
                    </h3>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {t(
                        'সক্রিয় গেটওয়েগুলো এখানে সাজানো ক্রম অনুযায়ী চেকআউট ও ফুটারে দৃশ্যমান হবে।',
                        'Active gateways appear on Checkout & Footer in the exact sort order configured below.'
                      )}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={openAddGatewayModal}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-sm self-start sm:self-auto"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{t('নতুন গেটওয়ে যোগ করুন', 'Add Gateway')}</span>
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 font-bold">
                      <tr>
                        <th className="p-3">{t('সর্ট / ক্রম', 'Sort / Order')}</th>
                        <th className="p-3">{t('গেটওয়ে', 'Gateway')}</th>
                        <th className="p-3">{t('কোড', 'Code')}</th>
                        <th className="p-3 text-center">{t('সুইচ', 'Active')}</th>
                        <th className="p-3 text-center">{t('মোড', 'Mode')}</th>
                        <th className="p-3">{t('মার্চেন্ট নম্বর', 'Merchant No')}</th>
                        <th className="p-3">{t('পাবলিক কী', 'Public Key')}</th>
                        <th className="p-3">{t('প্রাইভেট কী', 'Private Key')}</th>
                        <th className="p-3 text-right">{t('অ্যাকশন', 'Actions')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800" data-testid="admin-gateways-tbody">
                      {assignUniqueListKeys(paymentGateways, 'gw', g => [g.id, g.code]).map(({ item: gw, key, index: idx }) => {
                        const isSecretVisible = visibleSecrets[gw.id];
                        return (
                          <tr
                            key={key}
                            draggable
                            data-gateway-code={gw.code}
                            onDragStart={() => setDraggedGatewayId(gw.id)}
                            onDragOver={e => e.preventDefault()}
                            onDrop={async () => {
                              if (draggedGatewayId === null || draggedGatewayId === gw.id) return;
                              const ordered = paymentGateways.map(g => g.id);
                              const fromIdx = ordered.indexOf(draggedGatewayId);
                              const toIdx = ordered.indexOf(gw.id);
                              if (fromIdx === -1 || toIdx === -1) return;
                              const [moved] = ordered.splice(fromIdx, 1);
                              ordered.splice(toIdx, 0, moved);
                              setDraggedGatewayId(null);
                              await reorderPaymentGateways(ordered);
                              showFeedback(t('পেমেন্ট গেটওয়ে ক্রম সেভ হয়েছে', 'Payment gateway order saved'), 'success');
                            }}
                            className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30"
                          >
                            <td className="p-3">
                              <div className="flex items-center gap-1.5">
                                <GripVertical className="w-3.5 h-3.5 text-slate-400 cursor-grab shrink-0" />
                                <span className="w-6 h-6 rounded-md bg-slate-900 dark:bg-slate-700 text-white text-[10px] font-mono font-bold flex items-center justify-center shrink-0">
                                  #{idx + 1}
                                </span>
                                <button
                                  type="button"
                                  data-testid={`move-gateway-up-${gw.code}`}
                                  disabled={idx === 0}
                                  onClick={async () => {
                                    const ordered = paymentGateways.map(g => g.id);
                                    const [moved] = ordered.splice(idx, 1);
                                    ordered.splice(idx - 1, 0, moved);
                                    await reorderPaymentGateways(ordered);
                                    showFeedback(t('পেমেন্ট গেটওয়ে ক্রম সেভ হয়েছে', 'Payment gateway order saved'), 'success');
                                  }}
                                  aria-label={t(`${gw.nameEn} উপরে নিন`, `Move ${gw.nameEn} up`)}
                                  className="p-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded hover:border-emerald-500 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                                >
                                  <ArrowUp className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  data-testid={`move-gateway-down-${gw.code}`}
                                  disabled={idx === paymentGateways.length - 1}
                                  onClick={async () => {
                                    const ordered = paymentGateways.map(g => g.id);
                                    const [moved] = ordered.splice(idx, 1);
                                    ordered.splice(idx + 1, 0, moved);
                                    await reorderPaymentGateways(ordered);
                                    showFeedback(t('পেমেন্ট গেটওয়ে ক্রম সেভ হয়েছে', 'Payment gateway order saved'), 'success');
                                  }}
                                  aria-label={t(`${gw.nameEn} নিচে নিন`, `Move ${gw.nameEn} down`)}
                                  className="p-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded hover:border-emerald-500 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                                >
                                  <ArrowDown className="w-3 h-3" />
                                </button>
                              </div>
                            </td>
                            <td className="p-3 min-w-[280px]">
                              <div className="flex items-center gap-3 min-w-0">
                                <div className="w-[132px] h-10 px-2 rounded-lg bg-white/95 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0 shadow-xs overflow-hidden">
                                  <GatewayLogo code={gw.code} size="sm" className="max-w-full" />
                                </div>
                                <div className="min-w-0">
                                  <span className="font-bold text-slate-900 dark:text-white block leading-snug">
                                    {lang === 'bn' ? gw.nameBn : gw.nameEn}
                                  </span>
                                  <span className="text-[10px] text-slate-400 capitalize block leading-snug">
                                    {lang === 'bn' ? gw.nameEn : gw.nameBn}
                                  </span>
                                </div>
                              </div>
                            </td>
                            <td className="p-3 font-mono font-bold text-emerald-600 whitespace-nowrap">{gw.code}</td>
                            <td className="p-3 text-center">
                              <button
                                type="button"
                                onClick={() => updatePaymentGateway(gw.id, { isActive: !gw.isActive })}
                                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
                                  gw.isActive
                                    ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700'
                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-400 border border-slate-300 dark:border-slate-700'
                                }`}
                              >
                                <span className={`w-2 h-2 rounded-full ${gw.isActive ? 'bg-emerald-600 animate-pulse' : 'bg-slate-400'}`}></span>
                                <span>{gw.isActive ? t('সক্রিয়', 'Active') : t('নিষ্ক্রিয়', 'Inactive')}</span>
                              </button>
                            </td>
                            <td className="p-3 text-center">
                              <button
                                type="button"
                                onClick={() => updatePaymentGateway(gw.id, { isSandbox: !gw.isSandbox })}
                                className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono font-bold cursor-pointer ${
                                  gw.isSandbox
                                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300'
                                    : 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border border-blue-300'
                                }`}
                              >
                                {gw.isSandbox ? 'SANDBOX' : 'LIVE'}
                              </button>
                            </td>
                            <td className="p-3 font-mono text-slate-600 dark:text-slate-300">
                              {gw.merchantNumber || 'N/A'}
                            </td>
                            <td className="p-3 font-mono text-slate-500">
                              {gw.publicKey ? `${gw.publicKey.slice(0, 8)}...` : 'N/A'}
                            </td>
                            <td className="p-3 font-mono text-slate-500">
                              <div className="flex items-center gap-1.5">
                                <span>{gw.privateKey ? (isSecretVisible ? gw.privateKey : '••••••••') : 'N/A'}</span>
                                {gw.privateKey && (
                                  <button
                                    type="button"
                                    onClick={() => setVisibleSecrets(p => ({ ...p, [gw.id]: !p[gw.id] }))}
                                    className="text-slate-400 hover:text-slate-600 cursor-pointer"
                                  >
                                    {isSecretVisible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                  </button>
                                )}
                              </div>
                            </td>
                            <td className="p-3 text-right">
                              {confirmDeleteGatewayId === gw.id ? (
                                <div className="inline-flex items-center gap-1 text-[10px]">
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      await deletePaymentGateway(gw.id);
                                      setConfirmDeleteGatewayId(null);
                                      showFeedback(t('পেমেন্ট গেটওয়ে মুছে ফেলা হয়েছে', 'Payment gateway deleted'), 'success');
                                    }}
                                    className="px-2 py-1 bg-rose-600 text-white rounded font-bold cursor-pointer"
                                  >
                                    {t('নিশ্চিত', 'Confirm')}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteGatewayId(null)}
                                    className="px-2 py-1 bg-slate-200 dark:bg-slate-700 rounded font-bold cursor-pointer"
                                  >
                                    {t('না', 'No')}
                                  </button>
                                </div>
                              ) : (
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => openEditGatewayModal(gw)}
                                    className="px-2.5 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-emerald-600 hover:text-white rounded-lg text-[11px] font-bold cursor-pointer inline-flex items-center gap-1"
                                  >
                                    <Key className="w-3 h-3" />
                                    <span>{t('কনফিগার', 'Edit')}</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteGatewayId(gw.id)}
                                    aria-label={t('মুছুন', 'Delete gateway')}
                                    className="p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/60 rounded-lg cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ===================================================================
              TAB: DYNAMIC SECTIONS
              =================================================================== */}
          {activeTab === 'sections' && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-5">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Layers className="w-4 h-4 text-emerald-600" />
                    <span>{t('হোমপেজ ডাইনামিক সেকশন ও গ্রিড কন্ট্রোল', 'Homepage Sections & Grid Controls')}</span>
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {t(
                      'সেকশন টাইটেল, সাবটাইটেল চালু/বন্ধ, নতুন ক্যাটাগরি সেকশন যোগ এবং পণ্য প্রদর্শন নিয়ন্ত্রণ করুন।',
                      'Edit titles, toggle individual/all subtitles, add category sections, and control product visibility.'
                    )}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggleAllSubtitles(true)}
                    className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-[11px] font-bold cursor-pointer"
                  >
                    {t('সকল সাবটাইটেল চালু', 'Enable All Subtitles')}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleAllSubtitles(false)}
                    className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-[11px] font-bold cursor-pointer"
                  >
                    {t('সকল সাবটাইটেল বন্ধ', 'Disable All Subtitles')}
                  </button>
                  <button
                    type="button"
                    onClick={openAddSectionModal}
                    className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-sm"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{t('নতুন সেকশন যোগ করুন', 'Add New Section')}</span>
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                {assignUniqueListKeys(sections, 'sec', s => [s.id]).map(({ item: section, key }) => (
                  <div
                    key={key}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-50/40 dark:bg-slate-800/30"
                  >
                    <div className="space-y-1">
                      <strong className="text-slate-900 dark:text-white font-bold block text-sm">
                        {section.title[lang]}
                      </strong>
                      {section.subtitle && (
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {section.subtitle[lang]}
                        </p>
                      )}
                      <span className="text-[11px] text-slate-400 block font-mono">
                        {section.columns} {t('কলাম', 'Cols')} • {section.displayMode} {t('মোড', 'mode')} • {t('সর্বোচ্চ', 'Max')} {section.limit} {t('টি পণ্য', 'items')}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {/* Subtitle Toggle */}
                      <button
                        type="button"
                        onClick={() => updateSection(section.id, { showSubtitle: !(section.showSubtitle !== false) })}
                        className={`text-[11px] font-bold px-2.5 py-1 rounded-full cursor-pointer border ${
                          section.showSubtitle !== false
                            ? 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800'
                            : 'bg-slate-100 text-slate-400 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {section.showSubtitle !== false ? t('সাবটাইটেল: চালু', 'Subtitle: ON') : t('সাবটাইটেল: বন্ধ', 'Subtitle: OFF')}
                      </button>

                      {/* Category Products Visibility Toggle */}
                      {(section.type === 'category_products' || section.categoryId) && (
                        <button
                          type="button"
                          onClick={() => updateSection(section.id, { showProducts: !(section.showProducts !== false) })}
                          className={`text-[11px] font-bold px-2.5 py-1 rounded-full cursor-pointer border ${
                            section.showProducts !== false
                              ? 'bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800'
                              : 'bg-slate-100 text-slate-400 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          {section.showProducts !== false ? t('পণ্য প্রদর্শন: চালু', 'Products: ON') : t('পণ্য প্রদর্শন: বন্ধ', 'Products: OFF')}
                        </button>
                      )}

                      {/* Section Active Toggle */}
                      <button
                        type="button"
                        onClick={() => updateSection(section.id, { enabled: !section.enabled })}
                        className={`text-xs font-bold px-3 py-1 rounded-full cursor-pointer ${
                          section.enabled
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                            : 'bg-slate-100 text-slate-400 dark:bg-slate-800'
                        }`}
                      >
                        {section.enabled ? t('সক্রিয়', 'Active') : t('নিষ্ক্রিয়', 'Inactive')}
                      </button>

                      {/* Edit Section */}
                      <button
                        type="button"
                        onClick={() => openEditSectionModal(section)}
                        className="p-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-emerald-500 text-slate-700 dark:text-slate-200 cursor-pointer"
                        aria-label={t('সেকশন সম্পাদনা', 'Edit section')}
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </button>

                      {/* Delete Section with inline confirm */}
                      {confirmDeleteSectionId === section.id ? (
                        <div className="inline-flex items-center gap-1 text-[10px]">
                          <button
                            type="button"
                            onClick={async () => {
                              await deleteSection(section.id);
                              setConfirmDeleteSectionId(null);
                              showFeedback(t('সেকশন মুছে ফেলা হয়েছে', 'Section deleted'), 'success');
                            }}
                            className="px-2 py-1 bg-rose-600 text-white rounded font-bold cursor-pointer"
                          >
                            {t('মুছুন', 'Confirm')}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteSectionId(null)}
                            className="px-2 py-1 bg-slate-200 dark:bg-slate-700 rounded font-bold cursor-pointer"
                          >
                            {t('না', 'No')}
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteSectionId(section.id)}
                          aria-label={t('সেকশন মুছুন', 'Delete section')}
                          className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ===================================================================
              TAB: THEME & STYLING
              =================================================================== */}
          {activeTab === 'theme' && (
            <div className="space-y-4">
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Palette className="w-4 h-4 text-emerald-600" />
                    <span>{t('থিম ও লেআউট কনফিগারেশন', 'Theme & Layout Configuration')}</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      updateTheme({
                        primaryColor: DEFAULT_PRIMARY_COLOR,
                        accentColor: DEFAULT_ACCENT_COLOR,
                        typography: DEFAULT_TYPOGRAPHY,
                        elementColors: DEFAULT_ELEMENT_COLORS,
                      })
                    }
                    className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{t('সব ডিফল্ট রিসেট', 'Reset All Defaults')}</span>
                  </button>
                </div>

                {/* Layout & Mode Row */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800">
                    <span className="font-bold text-xs block mb-2">{t('লেআউট মোড (Layout Width)', 'Layout Width Mode')}</span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => updateTheme({ layoutMode: 'container' })}
                        className={`flex-1 py-2 rounded-lg text-xs font-bold cursor-pointer ${theme.layoutMode === 'container' ? 'bg-emerald-600 text-white' : 'bg-slate-100 dark:bg-slate-800'}`}
                      >
                        {t('কন্টেইনার (1440px)', 'Container (1440px)')}
                      </button>
                      <button
                        type="button"
                        onClick={() => updateTheme({ layoutMode: 'full' })}
                        className={`flex-1 py-2 rounded-lg text-xs font-bold cursor-pointer ${theme.layoutMode === 'full' ? 'bg-emerald-600 text-white' : 'bg-slate-100 dark:bg-slate-800'}`}
                      >
                        {t('ফুল স্ক্রিন (Full Width)', 'Full Screen Width')}
                      </button>
                    </div>
                  </div>

                  <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800">
                    <span className="font-bold text-xs block mb-2">{t('কালার থিম মোড', 'Color Theme Mode')}</span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => updateTheme({ mode: 'light' })}
                        className={`flex-1 py-2 rounded-lg text-xs font-bold cursor-pointer ${theme.mode === 'light' ? 'bg-emerald-600 text-white' : 'bg-slate-100 dark:bg-slate-800'}`}
                      >
                        {t('লাইট মোড', 'Light Mode')}
                      </button>
                      <button
                        type="button"
                        onClick={() => updateTheme({ mode: 'dark' })}
                        className={`flex-1 py-2 rounded-lg text-xs font-bold cursor-pointer ${theme.mode === 'dark' ? 'bg-emerald-600 text-white' : 'bg-slate-100 dark:bg-slate-800'}`}
                      >
                        {t('ডার্ক মোড', 'Dark Mode')}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Primary & Accent Brand Colors Row */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Primary Color Manager */}
                  <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs">{t('প্রাইমারি ব্র্যান্ড কালার', 'Primary Brand Color')}</span>
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 uppercase">
                        {theme.primaryColor || DEFAULT_PRIMARY_COLOR}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {[
                        { name: 'Emerald', hex: '#059669' },
                        { name: 'Royal Blue', hex: '#2563eb' },
                        { name: 'Deep Teal', hex: '#0d9488' },
                        { name: 'Indigo', hex: '#4f46e5' },
                        { name: 'Violet', hex: '#7c3aed' },
                        { name: 'Crimson', hex: '#e11d48' },
                      ].map(preset => {
                        const isSelected = (theme.primaryColor || DEFAULT_PRIMARY_COLOR).toLowerCase() === preset.hex;
                        return (
                          <button
                            key={preset.hex}
                            type="button"
                            onClick={() => updateTheme({ primaryColor: preset.hex })}
                            aria-label={`Primary ${preset.name}`}
                            title={`${preset.name} (${preset.hex})`}
                            style={{ backgroundColor: preset.hex }}
                            className={`w-8 h-8 rounded-full flex items-center justify-center text-white transition-transform cursor-pointer ${
                              isSelected ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-white scale-110' : 'hover:scale-105'
                            }`}
                          >
                            {isSelected && <Check className="w-4 h-4" />}
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center gap-2.5 pt-1">
                      <input
                        type="color"
                        aria-label={t('কাস্টম প্রাইমারি কালার', 'Custom Primary Color')}
                        value={normalizeHexColor(theme.primaryColor, DEFAULT_PRIMARY_COLOR)}
                        onChange={e => updateTheme({ primaryColor: e.target.value.toLowerCase() })}
                        className="w-10 h-9 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer bg-transparent p-0.5"
                      />
                      <input
                        key={`primary-hex-${theme.primaryColor}`}
                        type="text"
                        aria-label={t('প্রাইমারি কালার কোড', 'Primary Color Hex')}
                        defaultValue={theme.primaryColor || DEFAULT_PRIMARY_COLOR}
                        onChange={e => {
                          const raw = e.target.value.trim();
                          if (/^#[0-9a-fA-F]{6}$/.test(raw)) {
                            updateTheme({ primaryColor: raw.toLowerCase() });
                          }
                        }}
                        onBlur={e => {
                          e.target.value = theme.primaryColor || DEFAULT_PRIMARY_COLOR;
                        }}
                        className="flex-1 px-3 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-emerald-500"
                        placeholder="#059669"
                      />
                    </div>
                  </div>

                  {/* Accent Color Manager */}
                  <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs">{t('অ্যাকসেন্ট ও হাইলাইট কালার', 'Accent & Highlight Color')}</span>
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 uppercase">
                        {theme.accentColor || DEFAULT_ACCENT_COLOR}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {[
                        { name: 'Amber Gold', hex: '#d97706' },
                        { name: 'Sunset Orange', hex: '#ea580c' },
                        { name: 'Warm Yellow', hex: '#ca8a04' },
                        { name: 'Sky Cyan', hex: '#0284c7' },
                        { name: 'Rose Pink', hex: '#db2777' },
                        { name: 'Mint', hex: '#10b981' },
                      ].map(preset => {
                        const isSelected = (theme.accentColor || DEFAULT_ACCENT_COLOR).toLowerCase() === preset.hex;
                        return (
                          <button
                            key={preset.hex}
                            type="button"
                            onClick={() => updateTheme({ accentColor: preset.hex })}
                            aria-label={`Accent ${preset.name}`}
                            title={`${preset.name} (${preset.hex})`}
                            style={{ backgroundColor: preset.hex }}
                            className={`w-8 h-8 rounded-full flex items-center justify-center text-white transition-transform cursor-pointer ${
                              isSelected ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-white scale-110' : 'hover:scale-105'
                            }`}
                          >
                            {isSelected && <Check className="w-4 h-4" />}
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center gap-2.5 pt-1">
                      <input
                        type="color"
                        aria-label={t('কাস্টম অ্যাকসেন্ট কালার', 'Custom Accent Color')}
                        value={normalizeHexColor(theme.accentColor, DEFAULT_ACCENT_COLOR)}
                        onChange={e => updateTheme({ accentColor: e.target.value.toLowerCase() })}
                        className="w-10 h-9 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer bg-transparent p-0.5"
                      />
                      <input
                        key={`accent-hex-${theme.accentColor}`}
                        type="text"
                        aria-label={t('অ্যাকসেন্ট কালার কোড', 'Accent Color Hex')}
                        defaultValue={theme.accentColor || DEFAULT_ACCENT_COLOR}
                        onChange={e => {
                          const raw = e.target.value.trim();
                          if (/^#[0-9a-fA-F]{6}$/.test(raw)) {
                            updateTheme({ accentColor: raw.toLowerCase() });
                          }
                        }}
                        onBlur={e => {
                          e.target.value = theme.accentColor || DEFAULT_ACCENT_COLOR;
                        }}
                        className="flex-1 px-3 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-emerald-500"
                        placeholder="#d97706"
                      />
                    </div>
                  </div>
                </div>

                {/* Responsive Typography Manager (Desktop >=1200px, Tablet >=575px, Mobile <575px) */}
                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="font-bold text-xs text-slate-900 dark:text-white flex items-center gap-2">
                        <Type className="w-4 h-4 text-emerald-600" />
                        <span>{t('রেসপন্সিভ টাইপোগ্রাফি ফন্ট সাইজ (px)', 'Responsive Typography Font Sizes (px)')}</span>
                      </h4>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {t(
                          'স্ক্রিন সাইজ অনুযায়ী স্টোরফ্রন্টের H1–H4 ও প্যারাগ্রাফ (P) ফন্ট সাইজ কাস্টমাইজ করুন।',
                          'Customize H1–H4 headings and paragraph (P) font sizes across Desktop, Tablet, and Mobile viewports.'
                        )}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => updateTheme({ typography: DEFAULT_TYPOGRAPHY })}
                      className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>{t('টাইপোগ্রাফি রিসেট', 'Reset Typography')}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                    {(
                      [
                        {
                          key: 'desktop' as const,
                          icon: <Laptop className="w-4 h-4 text-emerald-600" />,
                          titleBn: 'ডেস্কটপ (>= 1200px)',
                          titleEn: 'Desktop (>= 1200px)',
                          badge: '>= 1200px',
                        },
                        {
                          key: 'tablet' as const,
                          icon: <Tablet className="w-4 h-4 text-sky-600" />,
                          titleBn: 'ট্যাবলেট (>= 575px)',
                          titleEn: 'Tablet (>= 575px)',
                          badge: '>= 575px',
                        },
                        {
                          key: 'mobile' as const,
                          icon: <Smartphone className="w-4 h-4 text-amber-600" />,
                          titleBn: 'মোবাইল (< 575px)',
                          titleEn: 'Mobile (< 575px)',
                          badge: '< 575px',
                        },
                      ]
                    ).map(bp => (
                      <div
                        key={bp.key}
                        className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/70 space-y-3"
                      >
                        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 pb-2">
                          <span className="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                            {bp.icon}
                            <span>{t(bp.titleBn, bp.titleEn)}</span>
                          </span>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white dark:bg-slate-900 text-slate-500 border border-slate-200 dark:border-slate-700">
                            {bp.badge}
                          </span>
                        </div>
                        <div className="grid grid-cols-5 gap-2">
                          {(['h1', 'h2', 'h3', 'h4', 'p'] as const).map(tag => (
                            <label key={tag} className="block">
                              <span className="text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400 block mb-1 text-center">
                                {tag.toUpperCase()}
                              </span>
                              <input
                                type="number"
                                min={10}
                                max={72}
                                data-testid={`typo-${bp.key}-${tag}`}
                                aria-label={`${bp.titleEn} ${tag.toUpperCase()} size px`}
                                value={currentTypography[bp.key][tag]}
                                onChange={e => handleTypographyChange(bp.key, tag, e.target.value)}
                                className="w-full px-1.5 py-1.5 text-xs font-bold text-center font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-emerald-500"
                              />
                            </label>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Granular Element & Text Colors */}
                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="font-bold text-xs text-slate-900 dark:text-white flex items-center gap-2">
                        <Sliders className="w-4 h-4 text-emerald-600" />
                        <span>{t('হেডার, বাটন, প্রোডাক্ট ট্যাগ ও ফুটার কালার', 'Header, Button, Product Tag & Footer Colors')}</span>
                      </h4>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {t(
                          'স্টোরফ্রন্টের হেডার টেক্সট, বাটন, প্রোডাক্ট ট্যাগ এবং ফুটারের হেডিং ও টেক্সট কালার আলাদাভাবে নির্ধারণ করুন।',
                          'Customize storefront header heading, buttons, product tags, and footer heading & body text colors.'
                        )}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => updateTheme({ elementColors: DEFAULT_ELEMENT_COLORS })}
                      className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>{t('এলিমেন্ট কালার রিসেট', 'Reset Element Colors')}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                    {(
                      [
                        {
                          key: 'headerHeadingColor' as const,
                          labelBn: 'হেডার হেডিং কালার',
                          labelEn: 'Header Heading Color',
                        },
                        {
                          key: 'heroHeadingColor' as const,
                          labelBn: 'হিরো স্লাইডার হেডিং',
                          labelEn: 'Hero Slider Heading',
                        },
                        {
                          key: 'buttonBgColor' as const,
                          labelBn: 'বাটন ব্যাকগ্রাউন্ড',
                          labelEn: 'Button Background',
                        },
                        {
                          key: 'buttonTextColor' as const,
                          labelBn: 'বাটন টেক্সট কালার',
                          labelEn: 'Button Text Color',
                        },
                        {
                          key: 'productTagBgColor' as const,
                          labelBn: 'প্রোডাক্ট ট্যাগ ব্যাকগ্রাউন্ড',
                          labelEn: 'Product Tag Background',
                        },
                        {
                          key: 'productTagTextColor' as const,
                          labelBn: 'প্রোডাক্ট ট্যাগ টেক্সট',
                          labelEn: 'Product Tag Text Color',
                        },
                        {
                          key: 'footerHeadingColor' as const,
                          labelBn: 'ফুটার হেডিং কালার',
                          labelEn: 'Footer Heading Color',
                        },
                        {
                          key: 'footerTextColor' as const,
                          labelBn: 'ফুটার টেক্সট কালার',
                          labelEn: 'Footer Text Color',
                        },
                      ]
                    ).map(item => {
                      const val = currentElementColors[item.key];
                      return (
                        <div
                          key={item.key}
                          className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/70 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                              {t(item.labelBn, item.labelEn)}
                            </span>
                            <span
                              className="w-3.5 h-3.5 rounded-full border border-slate-300 dark:border-slate-600 shrink-0"
                              style={{ backgroundColor: val }}
                            />
                          </div>
                          <div className="flex items-center gap-2">
                            <input
                              type="color"
                              data-testid={`color-picker-${item.key}`}
                              aria-label={t(item.labelBn, item.labelEn)}
                              value={val}
                              onChange={e => handleElementColorChange(item.key, e.target.value)}
                              className="w-9 h-8 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer bg-transparent p-0.5 shrink-0"
                            />
                            <input
                              key={`${item.key}-${val}`}
                              type="text"
                              data-testid={`color-hex-${item.key}`}
                              aria-label={`${t(item.labelBn, item.labelEn)} Hex`}
                              defaultValue={val}
                              onChange={e => {
                                const raw = e.target.value.trim();
                                if (/^#[0-9a-fA-F]{6}$/.test(raw)) {
                                  handleElementColorChange(item.key, raw);
                                }
                              }}
                              onBlur={e => {
                                e.target.value = val;
                              }}
                              className="w-full px-2.5 py-1.5 text-[11px] font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-emerald-500 uppercase"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Live Theme Color & Typography Preview */}
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                        {t('লাইভ থিম ও এলিমেন্ট প্রিভিউ', 'Live Color & Element Preview')}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        {t('পরিবর্তনগুলো সাথে সাথে পুরো স্টোরফ্রন্টে প্রয়োগ ও ডাটাবেজে সংরক্ষিত হয়।', 'Changes save automatically to Cloud SQL and apply live across the storefront.')}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span
                        className="px-3 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-extrabold"
                        style={{ color: currentElementColors.headerHeadingColor }}
                      >
                        {t('হেডার ব্র্যান্ড', 'Header Brand')}
                      </span>
                      <span
                        className="px-3.5 py-1.5 rounded-lg text-xs font-bold shadow-xs"
                        style={{
                          backgroundColor: currentElementColors.buttonBgColor,
                          color: currentElementColors.buttonTextColor,
                        }}
                      >
                        {t('স্টোর বাটন', 'Store Button')}
                      </span>
                      <span
                        className="px-2.5 py-1 rounded-lg text-xs font-extrabold uppercase tracking-wider"
                        style={{
                          backgroundColor: currentElementColors.productTagBgColor,
                          color: currentElementColors.productTagTextColor,
                        }}
                      >
                        {t('প্রোডাক্ট ট্যাগ', 'Product Tag')}
                      </span>
                      <div className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 flex items-center gap-2 text-xs">
                        <span className="font-bold" style={{ color: currentElementColors.heroHeadingColor }}>
                          {t('হিরো টেক্সট', 'Hero')}
                        </span>
                        <span className="text-slate-600">|</span>
                        <span className="font-bold" style={{ color: currentElementColors.footerHeadingColor }}>
                          {t('ফুটার হেডিং', 'Footer Title')}
                        </span>
                        <span style={{ color: currentElementColors.footerTextColor }}>
                          {t('ফুটার টেক্সট', 'Footer Link')}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ===================================================================
              TAB: USER MANAGEMENT
              =================================================================== */}
          {activeTab === 'users' && (
            <div className="space-y-6">
              {/* Top User Metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                  <span className="text-[11px] text-slate-500 block mb-1">{t('মোট রেজিস্টার্ড ইউজার', 'Total Registered')}</span>
                  <strong className="text-2xl font-black text-slate-900 dark:text-white tabular-nums">
                    {allUsers.length}
                  </strong>
                  <span className="text-[10px] text-slate-400 block mt-1">{t('সব ধরনের অ্যাকাউন্ট', 'All account types')}</span>
                </div>

                <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                  <span className="text-[11px] text-slate-500 block mb-1">{t('কাস্টমার অ্যাকাউন্ট', 'Customers')}</span>
                  <strong className="text-2xl font-black text-sky-600 tabular-nums">
                    {allUsers.filter(u => u.role === 'customer').length}
                  </strong>
                  <span className="text-[10px] text-sky-500 block mt-1">{t('সাধারণ ক্রেতা', 'Store shoppers')}</span>
                </div>

                <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                  <span className="text-[11px] text-slate-500 block mb-1">{t('অ্যাডমিনিস্ট্রেটর', 'Administrators')}</span>
                  <strong className="text-2xl font-black text-emerald-600 tabular-nums">
                    {allUsers.filter(u => u.role === 'admin').length}
                  </strong>
                  <span className="text-[10px] text-emerald-500 block mt-1">{t('পূর্ণ নিয়ন্ত্রণ সুবিধা', 'Full control access')}</span>
                </div>

                <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                  <span className="text-[11px] text-slate-500 block mb-1">{t('ব্লকড অ্যাকাউন্ট', 'Blocked Users')}</span>
                  <strong className="text-2xl font-black text-rose-600 tabular-nums">
                    {allUsers.filter(u => u.status === 'blocked').length}
                  </strong>
                  <span className="text-[10px] text-rose-500 block mt-1">{t('লগইন স্থগিত', 'Login suspended')}</span>
                </div>
              </div>

              {/* Action & Filter Bar */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <Users className="w-5 h-5 text-emerald-600" />
                    <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                      {t('ইউজার ও কাস্টমার তালিকা', 'User & Customer Directory')}
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setNewUserName('');
                      setNewUserEmail('');
                      setNewUserPassword('');
                      setNewUserRole('customer');
                      setNewUserPhone('');
                      setNewUserAddress('');
                      setAddUserError(null);
                      setIsAddUserModalOpen(true);
                    }}
                    className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-emerald-600/20 cursor-pointer flex items-center justify-center gap-1.5 self-start sm:self-auto"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{t('নতুন ইউজার / অ্যাডমিন তৈরি', 'Create User / Admin')}</span>
                  </button>
                </div>

                {userActionMsg && (
                  <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs flex items-center justify-between">
                    <span className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      {userActionMsg}
                    </span>
                    <button type="button" onClick={() => setUserActionMsg(null)} className="text-xs font-bold text-slate-400">✕</button>
                  </div>
                )}

                {/* Filters */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    value={userSearch}
                    onChange={e => setUserSearch(e.target.value)}
                    placeholder={t('নাম, ইমেইল বা ফোন নম্বর দিয়ে খুঁজুন...', 'Search by name, email or phone...')}
                    className="w-full px-3.5 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-emerald-500 focus:outline-none dark:text-white"
                  />

                  <select
                    value={userRoleFilter}
                    onChange={e => setUserRoleFilter(e.target.value as any)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-emerald-500 focus:outline-none dark:text-white"
                  >
                    <option value="all">{t('সকল রোল (All Roles)', 'All Roles')}</option>
                    <option value="admin">{t('শুধু অ্যাডমিন', 'Admin Only')}</option>
                    <option value="customer">{t('শুধু কাস্টমার', 'Customer Only')}</option>
                  </select>

                  <select
                    value={userStatusFilter}
                    onChange={e => setUserStatusFilter(e.target.value as any)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-emerald-500 focus:outline-none dark:text-white"
                  >
                    <option value="all">{t('সকল স্ট্যাটাস', 'All Status')}</option>
                    <option value="active">{t('সক্রিয়', 'Active')}</option>
                    <option value="blocked">{t('স্থগিত / ব্লকড', 'Blocked')}</option>
                  </select>
                </div>

                {/* User Directory Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 font-bold">
                      <tr>
                        <th className="p-3">{t('ইউজার / প্রোফাইল', 'User Profile')}</th>
                        <th className="p-3">{t('মোবাইল ও জেলা', 'Phone & District')}</th>
                        <th className="p-3">{t('বর্তমান রোল', 'Role')}</th>
                        <th className="p-3">{t('অ্যাকাউন্ট স্ট্যাটাস', 'Status')}</th>
                        <th className="p-3">{t('মোট অর্ডার', 'Orders')}</th>
                        <th className="p-3">{t('সর্বমোট খরচ', 'Total Spend')}</th>
                        <th className="p-3 text-right">{t('ম্যানেজ অ্যাকশন', 'Actions')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {assignUniqueListKeys(
                        allUsers.filter(u => {
                          const matchesRole = userRoleFilter === 'all' ? true : u.role === userRoleFilter;
                          const matchesStatus = userStatusFilter === 'all' ? true : (u.status || 'active') === userStatusFilter;
                          const q = userSearch.toLowerCase().trim();
                          const matchesSearch = q === '' ? true : (
                            (u.displayName && u.displayName.toLowerCase().includes(q)) ||
                            (u.email && u.email.toLowerCase().includes(q)) ||
                            (u.phone && u.phone.includes(q))
                          );
                          return matchesRole && matchesStatus && matchesSearch;
                        }),
                        'user',
                        u => [u.id, u.uid, u.email]
                      ).map(({ item: u, key }) => {
                          const isCurrentUser = user?.id === u.id || user?.email === u.email;
                          const isProtectedAdmin = u.email === 'admin@amardokan.com' || u.email === 'bakker.dev@gmail.com';
                          return (
                            <tr key={key} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                              <td className="p-3">
                                <div className="flex items-center gap-2.5">
                                  <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 flex items-center justify-center font-bold text-xs shrink-0">
                                    {u.displayName ? u.displayName.charAt(0).toUpperCase() : 'U'}
                                  </div>
                                  <div>
                                    <strong className="block text-slate-900 dark:text-white font-bold">
                                      {u.displayName}
                                      {isCurrentUser && (
                                        <span className="ml-1.5 text-[9px] bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 px-1.5 py-0.2 rounded font-mono">
                                          {t('আপনি', 'YOU')}
                                        </span>
                                      )}
                                    </strong>
                                    <span className="text-[11px] text-slate-400 font-mono">{u.email}</span>
                                  </div>
                                </div>
                              </td>

                              <td className="p-3">
                                <span className="block font-medium text-slate-700 dark:text-slate-300">
                                  {u.phone || '—'}
                                </span>
                                <span className="text-[10px] text-slate-400">{u.district || t('অনির্ধারিত', 'Unset')}</span>
                              </td>

                              <td className="p-3">
                                <span
                                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                                    u.role === 'admin'
                                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                      : 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300'
                                  }`}
                                >
                                  {u.role === 'admin' ? t('অ্যাডমিন', 'Admin') : t('কাস্টমার', 'Customer')}
                                </span>
                              </td>

                              <td className="p-3">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                    u.status === 'blocked'
                                      ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                                      : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                  }`}
                                >
                                  {u.status === 'blocked' ? t('ব্লকড', 'Blocked') : t('সক্রিয়', 'Active')}
                                </span>
                              </td>

                              <td className="p-3 font-mono font-bold text-slate-700 dark:text-slate-300">
                                {u.ordersCount ?? 0} {t('টি', '')}
                              </td>

                              <td className="p-3 font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                                ৳{(u.totalSpend ?? 0).toLocaleString()}
                              </td>

                              <td className="p-3 text-right">
                                <div className="flex items-center justify-end gap-1.5">
                                  {/* Role Toggle Button */}
                                  <button
                                    type="button"
                                    disabled={isProtectedAdmin}
                                    onClick={async () => {
                                      if (!u.id) return;
                                      const newRole = u.role === 'admin' ? 'customer' : 'admin';
                                      await updateUserRole(u.id, newRole);
                                      setUserActionMsg(
                                        t(
                                          `${u.displayName}-এর রোল পরিবর্তন করে '${newRole}' করা হয়েছে।`,
                                          `Updated ${u.displayName}'s role to '${newRole}'.`
                                        )
                                      );
                                    }}
                                    className="px-2.5 py-1 rounded-lg text-[10px] font-bold border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                                  >
                                    {u.role === 'admin' ? t('কাস্টমার করুন', 'Make Customer') : t('অ্যাডমিন করুন', 'Make Admin')}
                                  </button>

                                  {/* Status Toggle Button */}
                                  <button
                                    type="button"
                                    disabled={isProtectedAdmin || isCurrentUser}
                                    onClick={async () => {
                                      if (!u.id) return;
                                      const newStatus = u.status === 'blocked' ? 'active' : 'blocked';
                                      await updateUserStatus(u.id, newStatus);
                                      setUserActionMsg(
                                        t(
                                          `${u.displayName}-এর একাউন্ট '${newStatus}' করা হয়েছে।`,
                                          `${u.displayName}'s account status set to '${newStatus}'.`
                                        )
                                      );
                                    }}
                                    className={`px-2 py-1 rounded-lg text-[10px] font-bold cursor-pointer disabled:opacity-30 ${
                                      u.status === 'blocked'
                                        ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                                        : 'bg-rose-100 text-rose-800 hover:bg-rose-200'
                                    }`}
                                  >
                                    {u.status === 'blocked' ? t('আনব্লক', 'Unblock') : t('ব্লক', 'Block')}
                                  </button>

                                  {/* Delete User with inline confirmation */}
                                  {!isProtectedAdmin && !isCurrentUser && u.id && (
                                    confirmDeleteUserId === u.id ? (
                                      <div className="inline-flex items-center gap-1 text-[10px]">
                                        <button
                                          type="button"
                                          onClick={async () => {
                                            await deleteUser(u.id!);
                                            setConfirmDeleteUserId(null);
                                            setUserActionMsg(t('অ্যাকাউন্টটি মুছে ফেলা হয়েছে।', 'User account deleted.'));
                                          }}
                                          className="px-2 py-1 bg-rose-600 text-white rounded font-bold cursor-pointer"
                                        >
                                          {t('মুছুন', 'Confirm')}
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setConfirmDeleteUserId(null)}
                                          className="px-2 py-1 bg-slate-200 dark:bg-slate-700 rounded font-bold cursor-pointer"
                                        >
                                          {t('না', 'No')}
                                        </button>
                                      </div>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteUserId(u.id!)}
                                        className="p-1 px-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg cursor-pointer"
                                        aria-label={t('ডিলিট করুন', 'Delete user')}
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    )
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ===================================================================
              TAB: FAQ & TERMS PAGES MANAGEMENT
              =================================================================== */}
          {activeTab === 'coupons' && <AdminCouponsPanel showFeedback={showFeedback} />}

          {activeTab === 'offers' && <AdminOfferPopupPanel showFeedback={showFeedback} />}

          {activeTab === 'pages' && <AdminPagesPanel showFeedback={showFeedback} />}

          {/* ===================================================================
              TAB: STORE BRANDING, NOTICES, SEO & WHATSAPP SETTINGS
              =================================================================== */}
          {activeTab === 'settings' && (
            <div className="space-y-6">
              {settingsSaveMsg && (
                <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs flex items-center justify-between font-bold">
                  <span className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    {settingsSaveMsg}
                  </span>
                  <button type="button" onClick={() => setSettingsSaveMsg(null)} className="text-xs cursor-pointer">✕</button>
                </div>
              )}

              {/* 1. Store Branding & Top Bar Notices */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-5">
                <div className="pb-3 border-b border-slate-100 dark:border-slate-800">
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-emerald-600" />
                    <span>{t('স্টোর ব্রান্ডিং, লোগো, ফ্যাভিকন ও টপ নোটিশ', 'Store Branding, Logo, Favicon & Notices')}</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {t('স্টোরের নাম, স্লোগান, লোগো, ফ্যাভিকন এবং হেডারের ফ্রি ডেলিভারি ও পেমেন্ট ব্যানার এখান থেকে নিয়ন্ত্রণ করুন।', 'Customize store name, slogan, logo, favicon, and top announcement bar.')}
                  </p>
                </div>

                {/* Logo & Favicon URL / Upload */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <label className="font-bold text-slate-800 dark:text-slate-200">
                        {t('স্টোর লোগো (Logo URL / Upload)', 'Store Logo')}
                      </label>
                      {settingsLogoUrl && (
                        <img src={settingsLogoUrl} alt="Logo preview" className="w-8 h-8 rounded-lg object-cover border border-slate-300" />
                      )}
                    </div>
                    <input
                      type="text"
                      value={settingsLogoUrl}
                      onChange={e => setSettingsLogoUrl(e.target.value)}
                      placeholder="https://.../logo.png"
                      className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl font-mono"
                    />
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg font-bold cursor-pointer hover:border-emerald-500">
                      <Upload className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{t('লোগো আপলোড করুন', 'Upload Logo File')}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={e => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const reader = new FileReader();
                          reader.onload = () => {
                            if (typeof reader.result === 'string') setSettingsLogoUrl(reader.result);
                          };
                          reader.readAsDataURL(file);
                        }}
                      />
                    </label>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <label className="font-bold text-slate-800 dark:text-slate-200">
                        {t('ব্রাউজার ফ্যাভিকন (Favicon)', 'Site Favicon')}
                      </label>
                      {settingsFaviconUrl && (
                        <img src={settingsFaviconUrl} alt="Favicon preview" className="w-7 h-7 rounded object-cover border border-slate-300" />
                      )}
                    </div>
                    <input
                      type="text"
                      value={settingsFaviconUrl}
                      onChange={e => setSettingsFaviconUrl(e.target.value)}
                      placeholder="https://.../favicon.png"
                      className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl font-mono"
                    />
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg font-bold cursor-pointer hover:border-emerald-500">
                      <Upload className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{t('ফ্যাভিকন আপলোড করুন', 'Upload Favicon File')}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={e => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const reader = new FileReader();
                          reader.onload = () => {
                            if (typeof reader.result === 'string') setSettingsFaviconUrl(reader.result);
                          };
                          reader.readAsDataURL(file);
                        }}
                      />
                    </label>
                  </div>
                </div>

                {/* Store Name & Slogan (BN/EN) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <label className="block font-bold text-slate-800 dark:text-slate-200 mb-1">
                      {t('স্টোরের নাম (বাংলা)', 'Store Name (Bengali)')}
                    </label>
                    <input
                      type="text"
                      value={settingsStoreNameBn}
                      onChange={e => setSettingsStoreNameBn(e.target.value)}
                      className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-800 dark:text-slate-200 mb-1">
                      {t('স্টোরের নাম (ইংরেজি)', 'Store Name (English)')}
                    </label>
                    <input
                      type="text"
                      value={settingsStoreNameEn}
                      onChange={e => setSettingsStoreNameEn(e.target.value)}
                      className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-800 dark:text-slate-200 mb-1">
                      {t('স্টোর স্লোগান (বাংলা)', 'Store Slogan (Bengali)')}
                    </label>
                    <input
                      type="text"
                      value={settingsStoreSloganBn}
                      onChange={e => setSettingsStoreSloganBn(e.target.value)}
                      className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-800 dark:text-slate-200 mb-1">
                      {t('স্টোর স্লোগান (ইংরেজি)', 'Store Slogan (English)')}
                    </label>
                    <input
                      type="text"
                      value={settingsStoreSloganEn}
                      onChange={e => setSettingsStoreSloganEn(e.target.value)}
                      className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl dark:text-white"
                    />
                  </div>
                </div>

                {/* Top Micro-Bar Notices */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <label className="block font-bold text-slate-800 dark:text-slate-200 mb-1">
                      {t('টপ বার প্রধান নোটিশ (বাংলা)', 'Top Bar Primary Notice (Bengali)')}
                    </label>
                    <input
                      type="text"
                      value={settingsTopBarNoticeBn}
                      onChange={e => setSettingsTopBarNoticeBn(e.target.value)}
                      className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-800 dark:text-slate-200 mb-1">
                      {t('টপ বার প্রধান নোটিশ (ইংরেজি)', 'Top Bar Primary Notice (English)')}
                    </label>
                    <input
                      type="text"
                      value={settingsTopBarNoticeEn}
                      onChange={e => setSettingsTopBarNoticeEn(e.target.value)}
                      className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-800 dark:text-slate-200 mb-1">
                      {t('টপ বার সাব-নোটিশ / পেমেন্ট তথ্য (বাংলা)', 'Top Bar Sub-Notice (Bengali)')}
                    </label>
                    <input
                      type="text"
                      value={settingsTopBarSubNoticeBn}
                      onChange={e => setSettingsTopBarSubNoticeBn(e.target.value)}
                      className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-800 dark:text-slate-200 mb-1">
                      {t('টপ বার সাব-নোটিশ / পেমেন্ট তথ্য (ইংরেজি)', 'Top Bar Sub-Notice (English)')}
                    </label>
                    <input
                      type="text"
                      value={settingsTopBarSubNoticeEn}
                      onChange={e => setSettingsTopBarSubNoticeEn(e.target.value)}
                      className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl dark:text-white"
                    />
                  </div>
                </div>
              </div>

              {/* 2. Storefront Global SEO Settings */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
                <div className="pb-3 border-b border-slate-100 dark:border-slate-800">
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                    <Globe className="w-4 h-4 text-emerald-600" />
                    <span>{t('গ্লোবাল স্টোর এসইও সেটিংস (Storefront SEO)', 'Global Storefront SEO Settings')}</span>
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <label className="block font-bold text-slate-800 dark:text-slate-200 mb-1">
                      {t('মেটা টাইটেল (বাংলা)', 'SEO Meta Title (Bengali)')}
                    </label>
                    <input
                      type="text"
                      value={settingsMetaTitleBn}
                      onChange={e => setSettingsMetaTitleBn(e.target.value)}
                      placeholder="আমারদোকান | অনলাইন শপিং"
                      className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-800 dark:text-slate-200 mb-1">
                      {t('মেটা টাইটেল (ইংরেজি)', 'SEO Meta Title (English)')}
                    </label>
                    <input
                      type="text"
                      value={settingsMetaTitleEn}
                      onChange={e => setSettingsMetaTitleEn(e.target.value)}
                      placeholder="AmarDokan | Online Store"
                      className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-800 dark:text-slate-200 mb-1">
                      {t('মেটা বিবরণ (বাংলা)', 'Meta Description (Bengali)')}
                    </label>
                    <textarea
                      rows={2}
                      value={settingsMetaDescriptionBn}
                      onChange={e => setSettingsMetaDescriptionBn(e.target.value)}
                      className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-800 dark:text-slate-200 mb-1">
                      {t('মেটা বিবরণ (ইংরেজি)', 'Meta Description (English)')}
                    </label>
                    <textarea
                      rows={2}
                      value={settingsMetaDescriptionEn}
                      onChange={e => setSettingsMetaDescriptionEn(e.target.value)}
                      className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl dark:text-white"
                    />
                  </div>
                </div>
                <div className="text-xs">
                  <label className="block font-bold text-slate-800 dark:text-slate-200 mb-1">
                    {t('এসইও কীওয়ার্ডস (কমা দিয়ে)', 'Meta Keywords (Comma separated)')}
                  </label>
                  <input
                    type="text"
                    value={settingsMetaKeywords}
                    onChange={e => setSettingsMetaKeywords(e.target.value)}
                    placeholder="ecommerce bangladesh, bkash shopping, amardokan"
                    className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl dark:text-white"
                  />
                </div>
              </div>

              {/* 2.5 Product Detail Image Magnifier & Popup Zoom Settings */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                      <ZoomIn className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                          {t('প্রোডাক্ট ডিটেইল ইমেজ ম্যাগনিফায়ার ও পপ-আপ জুম', 'Product Detail Magnifier & Popup Zoom')}
                        </h3>
                        <span
                          data-testid="product-zoom-status-badge"
                          className={`text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                            settingsProductZoomEnabled
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                          }`}
                        >
                          {settingsProductZoomEnabled ? t('চালু (ON)', 'ON') : t('বন্ধ (OFF)', 'OFF')}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        {t(
                          'চালু থাকলে পণ্যের বিস্তারিত পেজে মাউস হোভার ম্যাগনিফায়ার লেন্স এবং ক্লিকে ফুল-স্ক্রিন পপ-আপ জুম লাইটবক্স কাজ করবে।',
                          'When enabled, customers get interactive hover magnifier lens and click-to-open popup zoom lightbox on product detail pages.'
                        )}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={settingsProductZoomEnabled}
                    data-testid="toggle-product-zoom"
                    onClick={async () => {
                      const nextVal = !settingsProductZoomEnabled;
                      setSettingsProductZoomEnabled(nextVal);
                      await updateStoreSettings({ isProductZoomEnabled: nextVal });
                      setSettingsSaveMsg(
                        nextVal
                          ? t('প্রোডাক্ট ডিটেইল জুম ভিউ চালু করা হয়েছে!', 'Product detail magnifier & popup zoom enabled!')
                          : t('প্রোডাক্ট ডিটেইল জুম ভিউ বন্ধ করা হয়েছে!', 'Product detail magnifier & popup zoom disabled!')
                      );
                      setTimeout(() => setSettingsSaveMsg(null), 4000);
                    }}
                    aria-label={t('প্রোডাক্ট ইমেজ ম্যাগনিফায়ার ও জুম চালু/বন্ধ করুন', 'Toggle product detail magnifier & popup zoom')}
                    className={`w-12 h-6 rounded-full transition-colors relative cursor-pointer shrink-0 ${
                      settingsProductZoomEnabled ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
                    }`}
                  >
                    <span
                      className={`w-4 h-4 rounded-full bg-white block transition-transform absolute top-1 ${
                        settingsProductZoomEnabled ? 'left-7' : 'left-1'
                      }`}
                    />
                  </button>
                </div>
              </div>

              {/* 2.6 Customer Social Login Controls */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                      <Users className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                          {t('কাস্টমার সোশ্যাল লগইন নিয়ন্ত্রণ', 'Customer Social Login Controls')}
                        </h3>
                        <span
                          data-testid="social-login-status-badge"
                          className={`text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                            settingsSocialLoginEnabled
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                          }`}
                        >
                          {settingsSocialLoginEnabled ? t('চালু (ON)', 'ON') : t('বন্ধ (OFF)', 'OFF')}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        {t(
                          'লগইন/রেজিস্টার মোডালে গ্রাহকদের জন্য Google, Facebook ও Apple সোশ্যাল লগইন চালু বা বন্ধ করুন।',
                          'Enable or disable Google, Facebook, and Apple social login options for customers in the Sign In modal.'
                        )}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={settingsSocialLoginEnabled}
                    data-testid="toggle-social-login"
                    onClick={async () => {
                      const nextVal = !settingsSocialLoginEnabled;
                      setSettingsSocialLoginEnabled(nextVal);
                      await updateStoreSettings({ isSocialLoginEnabled: nextVal });
                      setSettingsSaveMsg(
                        nextVal
                          ? t('কাস্টমার সোশ্যাল লগইন চালু করা হয়েছে!', 'Customer social login enabled!')
                          : t('কাস্টমার সোশ্যাল লগইন বন্ধ করা হয়েছে!', 'Customer social login disabled!')
                      );
                      setTimeout(() => setSettingsSaveMsg(null), 4000);
                    }}
                    aria-label={t('কাস্টমার সোশ্যাল লগইন চালু বা বন্ধ করুন', 'Toggle customer social login')}
                    className={`w-12 h-6 rounded-full transition-colors relative cursor-pointer shrink-0 ${
                      settingsSocialLoginEnabled ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
                    }`}
                  >
                    <span
                      className={`w-4 h-4 rounded-full bg-white block transition-transform absolute top-1 ${
                        settingsSocialLoginEnabled ? 'left-7' : 'left-1'
                      }`}
                    />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  {/* Google Toggle */}
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2">
                    <div>
                      <span className="font-bold text-slate-900 dark:text-white block">Google Login</span>
                      <span className="text-[11px] text-slate-500">
                        {settingsGoogleLoginEnabled ? t('চালু আছে', 'Enabled') : t('বন্ধ আছে', 'Disabled')}
                      </span>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={settingsGoogleLoginEnabled}
                      data-testid="toggle-social-google"
                      onClick={async () => {
                        const nextVal = !settingsGoogleLoginEnabled;
                        setSettingsGoogleLoginEnabled(nextVal);
                        await updateStoreSettings({ isGoogleLoginEnabled: nextVal });
                        setSettingsSaveMsg(t('Google লগইন সেটিংস আপডেট হয়েছে!', 'Google login setting updated!'));
                        setTimeout(() => setSettingsSaveMsg(null), 4000);
                      }}
                      className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer shrink-0 ${
                        settingsGoogleLoginEnabled ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
                      }`}
                    >
                      <span
                        className={`w-4 h-4 rounded-full bg-white block transition-transform absolute top-1 ${
                          settingsGoogleLoginEnabled ? 'left-6' : 'left-1'
                        }`}
                      />
                    </button>
                  </div>

                  {/* Facebook Toggle */}
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2">
                    <div>
                      <span className="font-bold text-slate-900 dark:text-white block">Facebook Login</span>
                      <span className="text-[11px] text-slate-500">
                        {settingsFacebookLoginEnabled ? t('চালু আছে', 'Enabled') : t('বন্ধ আছে', 'Disabled')}
                      </span>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={settingsFacebookLoginEnabled}
                      data-testid="toggle-social-facebook"
                      onClick={async () => {
                        const nextVal = !settingsFacebookLoginEnabled;
                        setSettingsFacebookLoginEnabled(nextVal);
                        await updateStoreSettings({ isFacebookLoginEnabled: nextVal });
                        setSettingsSaveMsg(t('Facebook লগইন সেটিংস আপডেট হয়েছে!', 'Facebook login setting updated!'));
                        setTimeout(() => setSettingsSaveMsg(null), 4000);
                      }}
                      className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer shrink-0 ${
                        settingsFacebookLoginEnabled ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
                      }`}
                    >
                      <span
                        className={`w-4 h-4 rounded-full bg-white block transition-transform absolute top-1 ${
                          settingsFacebookLoginEnabled ? 'left-6' : 'left-1'
                        }`}
                      />
                    </button>
                  </div>

                  {/* Apple Toggle */}
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2">
                    <div>
                      <span className="font-bold text-slate-900 dark:text-white block">Apple Login</span>
                      <span className="text-[11px] text-slate-500">
                        {settingsAppleLoginEnabled ? t('চালু আছে', 'Enabled') : t('বন্ধ আছে', 'Disabled')}
                      </span>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={settingsAppleLoginEnabled}
                      data-testid="toggle-social-apple"
                      onClick={async () => {
                        const nextVal = !settingsAppleLoginEnabled;
                        setSettingsAppleLoginEnabled(nextVal);
                        await updateStoreSettings({ isAppleLoginEnabled: nextVal });
                        setSettingsSaveMsg(t('Apple লগইন সেটিংস আপডেট হয়েছে!', 'Apple login setting updated!'));
                        setTimeout(() => setSettingsSaveMsg(null), 4000);
                      }}
                      className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer shrink-0 ${
                        settingsAppleLoginEnabled ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
                      }`}
                    >
                      <span
                        className={`w-4 h-4 rounded-full bg-white block transition-transform absolute top-1 ${
                          settingsAppleLoginEnabled ? 'left-6' : 'left-1'
                        }`}
                      />
                    </button>
                  </div>
                </div>
              </div>

              {/* 2.7 Google Analytics & Facebook Pixel Tracking Controls */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                      <Activity className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                        {t('গুগল অ্যানালিটিক্স ও ফেসবুক পিক্সেল (Analytics & Pixel)', 'Google Analytics & Facebook Pixel')}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        {t(
                          'ট্র্যাকিং আইডি সেট করে প্রতিটি টুল আলাদাভাবে সক্রিয় (ON) বা নিষ্ক্রিয় (OFF) করুন।',
                          'Configure tracking IDs and individually enable (ON) or disable (OFF) Google Analytics (GA4) and Meta Facebook Pixel.'
                        )}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    data-testid="save-tracking-settings-btn"
                    onClick={async () => {
                      await updateStoreSettings({
                        googleAnalyticsId: settingsGaId.trim(),
                        isGoogleAnalyticsEnabled: settingsGaEnabled,
                        facebookPixelId: settingsFbPixelId.trim(),
                        isFacebookPixelEnabled: settingsFbPixelEnabled,
                      });
                      setSettingsSaveMsg(t('অ্যানালিটিক্স ও পিক্সেল সেটিংস সংরক্ষিত হয়েছে!', 'Analytics & Pixel settings saved!'));
                      setTimeout(() => setSettingsSaveMsg(null), 4000);
                    }}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer self-start sm:self-auto shrink-0"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{t('ট্র্যাকিং সেভ করুন', 'Save Tracking IDs')}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  {/* Google Analytics Card */}
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-sm text-slate-900 dark:text-white">Google Analytics (GA4)</span>
                          <span
                            data-testid="ga-status-badge"
                            className={`text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                              settingsGaEnabled
                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                            }`}
                          >
                            {settingsGaEnabled ? t('সক্রিয় (ON)', 'Active / ON') : t('নিষ্ক্রিয় (OFF)', 'Inactive / OFF')}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {t('PageView, ViewItem, AddToCart ও Purchase ইভেন্ট ট্র্যাক করে', 'Tracks PageView, ViewItem, AddToCart & Purchase events')}
                        </p>
                      </div>

                      <button
                        type="button"
                        role="switch"
                        aria-checked={settingsGaEnabled}
                        data-testid="toggle-google-analytics"
                        aria-label={t('গুগল অ্যানালিটিক্স সক্রিয় বা নিষ্ক্রিয় করুন', 'Toggle Google Analytics')}
                        onClick={async () => {
                          const nextVal = !settingsGaEnabled;
                          setSettingsGaEnabled(nextVal);
                          await updateStoreSettings({
                            isGoogleAnalyticsEnabled: nextVal,
                            googleAnalyticsId: settingsGaId.trim(),
                            facebookPixelId: settingsFbPixelId.trim(),
                          });
                          setSettingsSaveMsg(
                            nextVal
                              ? t('গুগল অ্যানালিটিক্স সক্রিয় করা হয়েছে!', 'Google Analytics enabled!')
                              : t('গুগল অ্যানালিটিক্স নিষ্ক্রিয় করা হয়েছে!', 'Google Analytics disabled!')
                          );
                          setTimeout(() => setSettingsSaveMsg(null), 4000);
                        }}
                        className={`w-12 h-6 rounded-full transition-colors relative cursor-pointer shrink-0 ${
                          settingsGaEnabled ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
                        }`}
                      >
                        <span
                          className={`w-4 h-4 rounded-full bg-white block transition-transform absolute top-1 ${
                            settingsGaEnabled ? 'left-7' : 'left-1'
                          }`}
                        />
                      </button>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                        {t('GA4 Measurement ID', 'GA4 Measurement ID')}
                      </label>
                      <input
                        type="text"
                        data-testid="input-ga-id"
                        value={settingsGaId}
                        onChange={e => setSettingsGaId(e.target.value)}
                        placeholder="G-XXXXXXXXXX"
                        className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl font-mono dark:text-white"
                      />
                    </div>
                  </div>

                  {/* Facebook Pixel Card */}
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-sm text-slate-900 dark:text-white">Facebook Pixel (Meta)</span>
                          <span
                            data-testid="fb-pixel-status-badge"
                            className={`text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                              settingsFbPixelEnabled
                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                            }`}
                          >
                            {settingsFbPixelEnabled ? t('সক্রিয় (ON)', 'Active / ON') : t('নিষ্ক্রিয় (OFF)', 'Inactive / OFF')}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {t('PageView, ViewContent, AddToCart ও Purchase ট্র্যাক করে', 'Tracks PageView, ViewContent, AddToCart & Purchase events')}
                        </p>
                      </div>

                      <button
                        type="button"
                        role="switch"
                        aria-checked={settingsFbPixelEnabled}
                        data-testid="toggle-facebook-pixel"
                        aria-label={t('ফেসবুক পিক্সেল সক্রিয় বা নিষ্ক্রিয় করুন', 'Toggle Facebook Pixel')}
                        onClick={async () => {
                          const nextVal = !settingsFbPixelEnabled;
                          setSettingsFbPixelEnabled(nextVal);
                          await updateStoreSettings({
                            isFacebookPixelEnabled: nextVal,
                            facebookPixelId: settingsFbPixelId.trim(),
                            googleAnalyticsId: settingsGaId.trim(),
                          });
                          setSettingsSaveMsg(
                            nextVal
                              ? t('ফেসবুক পিক্সেল সক্রিয় করা হয়েছে!', 'Facebook Pixel enabled!')
                              : t('ফেসবুক পিক্সেল নিষ্ক্রিয় করা হয়েছে!', 'Facebook Pixel disabled!')
                          );
                          setTimeout(() => setSettingsSaveMsg(null), 4000);
                        }}
                        className={`w-12 h-6 rounded-full transition-colors relative cursor-pointer shrink-0 ${
                          settingsFbPixelEnabled ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
                        }`}
                      >
                        <span
                          className={`w-4 h-4 rounded-full bg-white block transition-transform absolute top-1 ${
                            settingsFbPixelEnabled ? 'left-7' : 'left-1'
                          }`}
                        />
                      </button>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                        {t('Facebook Pixel ID', 'Facebook Pixel ID')}
                      </label>
                      <input
                        type="text"
                        data-testid="input-fb-pixel-id"
                        value={settingsFbPixelId}
                        onChange={e => setSettingsFbPixelId(e.target.value)}
                        placeholder="123456789012345"
                        className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl font-mono dark:text-white"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* 2.8 Smart Bundle, Bulk Savings & Guaranteed Safe Checkout Trust Badge */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                      <ShieldCheck className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                        {t('বান্ডেল, বাল্ক সেভিংস ও ট্রাস্ট ব্যাজ (Guaranteed Safe Checkout)', 'Bundle, Bulk Savings & Guaranteed Safe Checkout Badge')}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        {t(
                          'স্টোরফ্রন্টে স্মার্ট বান্ডেল, বাল্ক ডিসকাউন্ট ও "Guaranteed Safe Checkout" ট্রাস্ট ব্যাজ আলাদাভাবে ON/OFF এবং কাস্টমাইজ করুন।',
                          'Individually toggle Smart Bundles, Bulk Savings tiers, and customize the Guaranteed Safe Checkout Trust Badge.'
                        )}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    data-testid="save-trust-badge-settings-btn"
                    onClick={async () => {
                      await updateStoreSettings({
                        isBundleEnabled: settingsBundleEnabled,
                        isBulkSavingsEnabled: settingsBulkSavingsEnabled,
                        isTrustBadgeEnabled: settingsTrustBadgeEnabled,
                        isCustomizationEnabled: settingsCustomizationEnabled,
                        trustBadgeTitleBn: settingsTrustBadgeTitleBn.trim(),
                        trustBadgeTitleEn: settingsTrustBadgeTitleEn.trim(),
                        trustBadgeSubtitleBn: settingsTrustBadgeSubtitleBn.trim(),
                        trustBadgeSubtitleEn: settingsTrustBadgeSubtitleEn.trim(),
                      });
                      setSettingsSaveMsg(t('বান্ডেল ও ট্রাস্ট ব্যাজ সেটিংস সংরক্ষিত হয়েছে!', 'Bundle & Trust Badge settings saved!'));
                      setTimeout(() => setSettingsSaveMsg(null), 4000);
                    }}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{t('সেটিংস সেভ করুন', 'Save Trust & Modules')}</span>
                  </button>
                </div>

                {/* 4 Module Master Switches */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                  {/* Bundle Product Switch */}
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2">
                    <div>
                      <span className="font-bold text-slate-900 dark:text-white block">{t('স্মার্ট বান্ডেল প্রোডাক্ট', 'Smart Bundles')}</span>
                      <span className="text-[11px] text-slate-500">{settingsBundleEnabled ? t('চালু (ON)', 'ON') : t('বন্ধ (OFF)', 'OFF')}</span>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={settingsBundleEnabled}
                      data-testid="toggle-bundle-system"
                      aria-label={t('বান্ডেল প্রোডাক্ট সিস্টেম চালু বা বন্ধ করুন', 'Toggle Smart Bundle system')}
                      onClick={async () => {
                        const nextVal = !settingsBundleEnabled;
                        setSettingsBundleEnabled(nextVal);
                        await updateStoreSettings({ isBundleEnabled: nextVal });
                        setSettingsSaveMsg(nextVal ? t('স্মার্ট বান্ডেল সিস্টেম চালু হয়েছে!', 'Smart Bundle enabled!') : t('স্মার্ট বান্ডেল সিস্টেম বন্ধ হয়েছে!', 'Smart Bundle disabled!'));
                        setTimeout(() => setSettingsSaveMsg(null), 3500);
                      }}
                      className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer shrink-0 ${settingsBundleEnabled ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'}`}
                    >
                      <span className={`w-4 h-4 rounded-full bg-white block transition-transform absolute top-1 ${settingsBundleEnabled ? 'left-6' : 'left-1'}`} />
                    </button>
                  </div>

                  {/* Bulk Savings Switch */}
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2">
                    <div>
                      <span className="font-bold text-slate-900 dark:text-white block">{t('বাল্ক সেভিংস (Buy More)', 'Bulk Savings')}</span>
                      <span className="text-[11px] text-slate-500">{settingsBulkSavingsEnabled ? t('চালু (ON)', 'ON') : t('বন্ধ (OFF)', 'OFF')}</span>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={settingsBulkSavingsEnabled}
                      data-testid="toggle-bulk-savings-system"
                      aria-label={t('বাল্ক সেভিংস সিস্টেম চালু বা বন্ধ করুন', 'Toggle Bulk Savings system')}
                      onClick={async () => {
                        const nextVal = !settingsBulkSavingsEnabled;
                        setSettingsBulkSavingsEnabled(nextVal);
                        await updateStoreSettings({ isBulkSavingsEnabled: nextVal });
                        setSettingsSaveMsg(nextVal ? t('বাল্ক সেভিংস চালু হয়েছে!', 'Bulk Savings enabled!') : t('বাল্ক সেভিংস বন্ধ হয়েছে!', 'Bulk Savings disabled!'));
                        setTimeout(() => setSettingsSaveMsg(null), 3500);
                      }}
                      className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer shrink-0 ${settingsBulkSavingsEnabled ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'}`}
                    >
                      <span className={`w-4 h-4 rounded-full bg-white block transition-transform absolute top-1 ${settingsBulkSavingsEnabled ? 'left-6' : 'left-1'}`} />
                    </button>
                  </div>

                  {/* Trust Badge Switch */}
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2">
                    <div>
                      <span className="font-bold text-slate-900 dark:text-white block">{t('সেফ চেকআউট ট্রাস্ট ব্যাজ', 'Safe Checkout Badge')}</span>
                      <span className="text-[11px] text-slate-500">{settingsTrustBadgeEnabled ? t('চালু (ON)', 'ON') : t('বন্ধ (OFF)', 'OFF')}</span>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={settingsTrustBadgeEnabled}
                      data-testid="toggle-trust-badge-system"
                      aria-label={t('সেফ চেকআউট ট্রাস্ট ব্যাজ চালু বা বন্ধ করুন', 'Toggle Guaranteed Safe Checkout trust badge')}
                      onClick={async () => {
                        const nextVal = !settingsTrustBadgeEnabled;
                        setSettingsTrustBadgeEnabled(nextVal);
                        await updateStoreSettings({ isTrustBadgeEnabled: nextVal });
                        setSettingsSaveMsg(nextVal ? t('ট্রাস্ট ব্যাজ চালু করা হয়েছে!', 'Trust Badge enabled!') : t('ট্রাস্ট ব্যাজ বন্ধ করা হয়েছে!', 'Trust Badge disabled!'));
                        setTimeout(() => setSettingsSaveMsg(null), 3500);
                      }}
                      className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer shrink-0 ${settingsTrustBadgeEnabled ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'}`}
                    >
                      <span className={`w-4 h-4 rounded-full bg-white block transition-transform absolute top-1 ${settingsTrustBadgeEnabled ? 'left-6' : 'left-1'}`} />
                    </button>
                  </div>

                  {/* Product Customization Master Switch */}
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2">
                    <div>
                      <span className="font-bold text-slate-900 dark:text-white block">{t('প্রোডাক্ট কাস্টমাইজ', 'Product Customize')}</span>
                      <span className="text-[11px] text-slate-500">{settingsCustomizationEnabled ? t('চালু (ON)', 'ON') : t('বন্ধ (OFF)', 'OFF')}</span>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={settingsCustomizationEnabled}
                      data-testid="toggle-customization-system"
                      aria-label={t('প্রোডাক্ট কাস্টমাইজেশন সিস্টেম চালু বা বন্ধ করুন', 'Toggle Product Customization system')}
                      onClick={async () => {
                        const nextVal = !settingsCustomizationEnabled;
                        setSettingsCustomizationEnabled(nextVal);
                        await updateStoreSettings({ isCustomizationEnabled: nextVal });
                        setSettingsSaveMsg(nextVal ? t('প্রোডাক্ট কাস্টমাইজেশন চালু হয়েছে!', 'Product Customization enabled!') : t('প্রোডাক্ট কাস্টমাইজেশন বন্ধ হয়েছে!', 'Product Customization disabled!'));
                        setTimeout(() => setSettingsSaveMsg(null), 3500);
                      }}
                      className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer shrink-0 ${settingsCustomizationEnabled ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'}`}
                    >
                      <span className={`w-4 h-4 rounded-full bg-white block transition-transform absolute top-1 ${settingsCustomizationEnabled ? 'left-6' : 'left-1'}`} />
                    </button>
                  </div>
                </div>

                {/* Editable Trust Badge Copy + Live Preview */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                          {t('ট্রাস্ট ব্যাজ শিরোনাম (বাংলা)', 'Trust Badge Title (BN)')}
                        </label>
                        <input
                          type="text"
                          value={settingsTrustBadgeTitleBn}
                          onChange={e => setSettingsTrustBadgeTitleBn(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                          {t('ট্রাস্ট ব্যাজ শিরোনাম (ইংরেজি)', 'Trust Badge Title (EN)')}
                        </label>
                        <input
                          type="text"
                          data-testid="input-trust-badge-title-en"
                          value={settingsTrustBadgeTitleEn}
                          onChange={e => setSettingsTrustBadgeTitleEn(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl dark:text-white"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                          {t('সাবটাইটেল (বাংলা)', 'Trust Badge Subtitle (BN)')}
                        </label>
                        <input
                          type="text"
                          value={settingsTrustBadgeSubtitleBn}
                          onChange={e => setSettingsTrustBadgeSubtitleBn(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                          {t('সাবটাইটেল (ইংরেজি)', 'Trust Badge Subtitle (EN)')}
                        </label>
                        <input
                          type="text"
                          value={settingsTrustBadgeSubtitleEn}
                          onChange={e => setSettingsTrustBadgeSubtitleEn(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl dark:text-white"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <span className="text-[11px] font-bold text-slate-500 block">
                      {t('লাইভ ট্রাস্ট ব্যাজ প্রিভিউ:', 'Live Trust Badge Preview:')}
                    </span>
                    <TrustCheckoutBadge
                      forceShow
                      overrideTitleBn={settingsTrustBadgeTitleBn}
                      overrideTitleEn={settingsTrustBadgeTitleEn}
                      overrideSubtitleBn={settingsTrustBadgeSubtitleBn}
                      overrideSubtitleEn={settingsTrustBadgeSubtitleEn}
                    />
                  </div>
                </div>
              </div>

              {/* 2.9 Direct WhatsApp Order on Product Pages (Enable/Disable + Pre-Filled Message Template) */}
              <div
                data-testid="admin-whatsapp-order-config"
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                      <MessageSquare className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                        {t('ডাইরেক্ট হোয়াটসঅ্যাপ অর্ডার (প্রোডাক্ট পেজ)', 'Direct WhatsApp Order (Product Pages)')}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        {t(
                          'প্রতিটি প্রোডাক্ট পেজে "Direct WhatsApp Order" বাটন চালু/বন্ধ করুন এবং প্রোডাক্ট ও কাস্টমারের তথ্যসহ প্রি-ফিল্ড মেসেজ টেমপ্লেট কাস্টমাইজ করুন।',
                          'Enable or disable the Direct WhatsApp Order button on product pages and customize the pre-filled order message template.'
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs">
                      <span className="font-bold text-slate-700 dark:text-slate-200">
                        {settingsDirectWhatsappEnabled ? t('চালু (ON)', 'Enabled') : t('বন্ধ (OFF)', 'Disabled')}
                      </span>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={settingsDirectWhatsappEnabled}
                        data-testid="toggle-direct-whatsapp-order"
                        aria-label={t('ডাইরেক্ট হোয়াটসঅ্যাপ অর্ডার বাটন চালু বা বন্ধ করুন', 'Toggle Direct WhatsApp Order button')}
                        onClick={async () => {
                          const nextVal = !settingsDirectWhatsappEnabled;
                          setSettingsDirectWhatsappEnabled(nextVal);
                          await updateStoreSettings({ isDirectWhatsappOrderEnabled: nextVal });
                          setSettingsSaveMsg(
                            nextVal
                              ? t('ডাইরেক্ট হোয়াটসঅ্যাপ অর্ডার বাটন চালু করা হয়েছে!', 'Direct WhatsApp Order button enabled!')
                              : t('ডাইরেক্ট হোয়াটসঅ্যাপ অর্ডার বাটন বন্ধ করা হয়েছে!', 'Direct WhatsApp Order button disabled!')
                          );
                          setTimeout(() => setSettingsSaveMsg(null), 3500);
                        }}
                        className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer shrink-0 ${settingsDirectWhatsappEnabled ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'}`}
                      >
                        <span className={`w-4 h-4 rounded-full bg-white block transition-transform absolute top-1 ${settingsDirectWhatsappEnabled ? 'left-6' : 'left-1'}`} />
                      </button>
                    </div>

                    <button
                      type="button"
                      data-testid="save-wa-order-settings-btn"
                      onClick={async () => {
                        await updateStoreSettings({
                          isDirectWhatsappOrderEnabled: settingsDirectWhatsappEnabled,
                          directWhatsappOrderNumber: settingsDirectWhatsappNumber.trim(),
                          directWhatsappOrderLabelBn: settingsDirectWhatsappLabelBn.trim() || DEFAULT_WHATSAPP_ORDER_LABEL_BN,
                          directWhatsappOrderLabelEn: settingsDirectWhatsappLabelEn.trim() || DEFAULT_WHATSAPP_ORDER_LABEL_EN,
                          directWhatsappOrderTemplateBn: settingsDirectWhatsappTemplateBn.trim(),
                          directWhatsappOrderTemplateEn: settingsDirectWhatsappTemplateEn.trim(),
                        });
                        setSettingsSaveMsg(t('ডাইরেক্ট হোয়াটসঅ্যাপ অর্ডার সেটিংস সংরক্ষিত হয়েছে!', 'Direct WhatsApp Order settings saved!'));
                        setTimeout(() => setSettingsSaveMsg(null), 4000);
                      }}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>{t('সেভ করুন', 'Save WhatsApp Order')}</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 text-xs">
                  {/* Left: Number, Labels & Templates (7 Cols) */}
                  <div className="lg:col-span-7 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                          {t('অর্ডার হোয়াটসঅ্যাপ নম্বর', 'Order WhatsApp Number')}
                        </label>
                        <input
                          type="text"
                          data-testid="input-wa-order-number"
                          value={settingsDirectWhatsappNumber}
                          onChange={e => setSettingsDirectWhatsappNumber(e.target.value)}
                          placeholder={settingsWhatsappNumbers.split(',')[0]?.trim() || '01712345678'}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl dark:text-white font-mono"
                        />
                        <p className="text-[11px] text-slate-500 mt-1">
                          {t('খালি রাখলে অ্যাডমিন হোয়াটসঅ্যাপ নম্বর ব্যবহৃত হবে।', 'Defaults to Admin WhatsApp number if blank.')}
                        </p>
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                          {t('বাটন টেক্সট (বাংলা)', 'Button Label (BN)')}
                        </label>
                        <input
                          type="text"
                          data-testid="input-wa-order-label-bn"
                          value={settingsDirectWhatsappLabelBn}
                          onChange={e => setSettingsDirectWhatsappLabelBn(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                          {t('বাটন টেক্সট (ইংরেজি)', 'Button Label (EN)')}
                        </label>
                        <input
                          type="text"
                          data-testid="input-wa-order-label-en"
                          value={settingsDirectWhatsappLabelEn}
                          onChange={e => setSettingsDirectWhatsappLabelEn(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl dark:text-white"
                        />
                      </div>
                    </div>

                    {/* Available Template Variables */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-700 dark:text-slate-300">
                          {t('মেসেজ টেমপ্লেট ভেরিয়েবল (ক্লিক করে যোগ করুন):', 'Template Variables (Click to append):')}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setSettingsDirectWhatsappTemplateBn(DEFAULT_WHATSAPP_ORDER_TEMPLATE_BN);
                            setSettingsDirectWhatsappTemplateEn(DEFAULT_WHATSAPP_ORDER_TEMPLATE_EN);
                          }}
                          className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>{t('ডিফল্ট রিসেট', 'Reset Defaults')}</span>
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {WHATSAPP_ORDER_PLACEHOLDERS.map(token => (
                          <button
                            key={token}
                            type="button"
                            onClick={() => {
                              if (lang === 'bn') {
                                setSettingsDirectWhatsappTemplateBn(prev => `${prev}${prev.endsWith(' ') || prev.endsWith('\n') ? '' : ' '}${token}`);
                              } else {
                                setSettingsDirectWhatsappTemplateEn(prev => `${prev}${prev.endsWith(' ') || prev.endsWith('\n') ? '' : ' '}${token}`);
                              }
                            }}
                            className="px-2 py-1 rounded-md bg-slate-100 hover:bg-emerald-50 dark:bg-slate-800 dark:hover:bg-emerald-950/40 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 font-mono text-[11px] transition-colors cursor-pointer"
                          >
                            {token}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                          {t('মেসেজ টেমপ্লেট (ইংরেজি)', 'Message Template (English)')}
                        </label>
                        <textarea
                          rows={8}
                          data-testid="input-wa-order-template-en"
                          value={settingsDirectWhatsappTemplateEn}
                          onChange={e => setSettingsDirectWhatsappTemplateEn(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl dark:text-white font-mono text-[11px] leading-relaxed"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                          {t('মেসেজ টেমপ্লেট (বাংলা)', 'Message Template (Bangla)')}
                        </label>
                        <textarea
                          rows={8}
                          data-testid="input-wa-order-template-bn"
                          value={settingsDirectWhatsappTemplateBn}
                          onChange={e => setSettingsDirectWhatsappTemplateBn(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl dark:text-white font-mono text-[11px] leading-relaxed"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Right: Live WhatsApp Preview (5 Cols) */}
                  <div className="lg:col-span-5 space-y-2.5">
                    <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="font-bold text-slate-700 dark:text-slate-300">
                        {t('লাইভ হোয়াটসঅ্যাপ মেসেজ প্রিভিউ', 'Live WhatsApp Message Preview')}
                      </span>
                      <span className="font-mono">
                        wa.me/{normalizeWhatsappPhone(settingsDirectWhatsappNumber, settingsWhatsappNumbers, settingsSupportPhone)}
                      </span>
                    </div>
                    <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-4 space-y-3">
                      <pre
                        data-testid="admin-wa-order-preview"
                        className="whitespace-pre-wrap break-words font-sans text-xs text-slate-700 dark:text-slate-200 leading-relaxed max-h-64 overflow-y-auto"
                      >
                        {buildDirectWhatsappOrderMessage({
                          product: products[0] || {
                            id: 'sample-1',
                            slug: 'sample-premium-product',
                            name: { bn: 'স্যাম্পল প্রোডাক্ট', en: 'Sample Premium Product' },
                            description: { bn: '', en: '' },
                            category: 'general',
                            categoryName: { bn: 'সাধারণ', en: 'General' },
                            price: 2590,
                            rating: 4.9,
                            reviewCount: 12,
                            stock: 15,
                            sku: 'SKU-1001',
                            image: '',
                            salesCount: 0,
                            createdAt: '',
                          },
                          quantity: 2,
                          unitPrice: products[0]?.price || 2590,
                          lang,
                          storeSettings: {
                            ...(storeSettings || ({} as any)),
                            storeNameBn: settingsStoreNameBn,
                            storeNameEn: settingsStoreNameEn,
                            directWhatsappOrderTemplateBn: settingsDirectWhatsappTemplateBn,
                            directWhatsappOrderTemplateEn: settingsDirectWhatsappTemplateEn,
                          },
                          selectedColor: products[0]?.colors?.[0],
                          selectedSize: products[0]?.sizes?.[0],
                          customer: {
                            name: lang === 'bn' ? 'রাফি আহমেদ' : 'Rafi Ahmed',
                            phone: '01711223344',
                            address: lang === 'bn' ? 'বাড়ি ১২, রোড ৭, ধানমন্ডি' : 'House 12, Road 7, Dhanmondi',
                            district: lang === 'bn' ? 'ঢাকা সিটি' : 'Dhaka City',
                          },
                          productUrl: typeof window !== 'undefined' ? `${window.location.origin}/#store` : 'https://amardokan.com',
                        })}
                      </pre>
                    </div>
                  </div>
                </div>
              </div>

              {/* 2.10 Automated Low-Stock Alert Configuration */}
              <div
                data-testid="admin-low-stock-settings-card"
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                      <AlertTriangle className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                        {t('অটোমেটেড লো-স্টক অ্যালার্ট ও থ্রেশহোল্ড', 'Automated Low-Stock Alerts & Threshold')}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        {t(
                          'যেকোনো পণ্যের স্টক নির্ধারিত থ্রেশহোল্ডের নিচে নামলেই অ্যাডমিন ড্যাশবোর্ডে স্বয়ংক্রিয় সতর্কতা পাঠান।',
                          'Automatically alert the Admin Dashboard whenever any product quantity drops below your configured threshold.'
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs">
                      <span className="font-bold text-slate-700 dark:text-slate-200">
                        {settingsLowStockAlertsEnabled ? t('চালু (ON)', 'Enabled') : t('বন্ধ (OFF)', 'Disabled')}
                      </span>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={settingsLowStockAlertsEnabled}
                        data-testid="toggle-low-stock-alerts"
                        aria-label={t('লো-স্টক অ্যালার্ট চালু বা বন্ধ করুন', 'Toggle low-stock alerts')}
                        onClick={async () => {
                          const nextVal = !settingsLowStockAlertsEnabled;
                          setSettingsLowStockAlertsEnabled(nextVal);
                          await updateStoreSettings({ isLowStockAlertsEnabled: nextVal });
                          setSettingsSaveMsg(
                            nextVal
                              ? t('লো-স্টক অ্যালার্ট চালু করা হয়েছে!', 'Low-stock alerts enabled!')
                              : t('লো-স্টক অ্যালার্ট বন্ধ করা হয়েছে!', 'Low-stock alerts disabled!')
                          );
                          setTimeout(() => setSettingsSaveMsg(null), 3500);
                        }}
                        className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer shrink-0 ${settingsLowStockAlertsEnabled ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'}`}
                      >
                        <span className={`w-4 h-4 rounded-full bg-white block transition-transform absolute top-1 ${settingsLowStockAlertsEnabled ? 'left-6' : 'left-1'}`} />
                      </button>
                    </div>

                    <button
                      type="button"
                      data-testid="save-low-stock-settings-btn"
                      onClick={async () => {
                        const safeThreshold = sanitizeLowStockThreshold(settingsLowStockThreshold, DEFAULT_LOW_STOCK_THRESHOLD);
                        setSettingsLowStockThreshold(String(safeThreshold));
                        await updateStoreSettings({
                          isLowStockAlertsEnabled: settingsLowStockAlertsEnabled,
                          lowStockThreshold: safeThreshold,
                        });
                        setSettingsSaveMsg(
                          lang === 'bn'
                            ? `লো-স্টক থ্রেশহোল্ড (${safeThreshold}) সংরক্ষিত ও ইনভেন্টরি স্ক্যান সম্পন্ন!`
                            : `Low-stock threshold (${safeThreshold}) saved & inventory scanned!`
                        );
                        setTimeout(() => setSettingsSaveMsg(null), 4000);
                      }}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>{t('সেভ ও স্ক্যান করুন', 'Save & Scan')}</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs items-start">
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      {t('লো-স্টক থ্রেশহোল্ড পরিমাণ (ইউনিট)', 'Low-Stock Threshold Quantity (Units)')}
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={10000}
                      data-testid="input-low-stock-threshold"
                      value={settingsLowStockThreshold}
                      onChange={e => setSettingsLowStockThreshold(e.target.value)}
                      className="w-full max-w-xs px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl dark:text-white font-mono font-bold tabular-nums"
                    />
                    <p className="text-[11px] text-slate-500 mt-1.5">
                      {t(
                        `পণ্যের স্টক ${sanitizeLowStockThreshold(settingsLowStockThreshold, 5)} এর নিচে (অর্থাৎ ${Math.max(0, sanitizeLowStockThreshold(settingsLowStockThreshold, 5) - 1)} বা কম) হলেই সতর্কতা তৈরি হবে।`,
                        `Alerts trigger whenever stock falls below ${sanitizeLowStockThreshold(settingsLowStockThreshold, 5)} (i.e., ${Math.max(0, sanitizeLowStockThreshold(settingsLowStockThreshold, 5) - 1)} or fewer units left).`
                      )}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1">
                    <span className="font-bold text-slate-800 dark:text-slate-200 block">
                      {t('স্বয়ংক্রিয় ট্রিগার ও রিজোলিউশন', 'Automated Triggers & Resolution')}
                    </span>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                      {t(
                        'কাস্টমারের অর্ডার প্লেস হলে, স্টক এডিট করলে বা থ্রেশহোল্ড পরিবর্তন করলে অ্যালার্ট স্বয়ংক্রিয়ভাবে তৈরি হয় এবং রিস্টক করলে নিজে থেকেই রিজলভ হয়ে যায়।',
                        'Alerts fire automatically on customer orders, manual inventory edits, or threshold updates—and auto-resolve the moment a product is restocked above the threshold.'
                      )}
                    </p>
                  </div>
                </div>
              </div>

              {/* 3. Multi-Channel Order Notifications (SMS, WhatsApp & Email) */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center font-bold shrink-0">
                      <Bell className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                        {t('SMS, হোয়াটসঅ্যাপ ও ইমেইল অর্ডার নোটিফিকেশন ও API ক্রেডেনশিয়াল', 'SMS, WhatsApp & Email Credentials & Order Notifications')}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {t(
                          'এখান থেকে SMS_API_KEY, WHATSAPP_API_TOKEN, SMTP_PASS সহ সব গেটওয়ে API ও কাস্টম মেসেজ ইনপুট ও ম্যানেজ করুন। সব কী সার্ভারে নিরাপদে সংরক্ষিত থাকে।',
                          'Manage SMS_API_KEY, WHATSAPP_API_TOKEN, SMTP_PASS, endpoints, and per-status rules directly from Admin. Saved secrets stay protected on the server.'
                        )}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    data-testid="save-notification-settings-btn"
                    disabled={savingNotifications}
                    onClick={() => handleSaveNotificationSettings(false)}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm cursor-pointer shrink-0 disabled:opacity-60"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>
                      {savingNotifications
                        ? t('সংরক্ষণ হচ্ছে...', 'Saving...')
                        : t('API কী ও সেটিংস সেভ করুন', 'Save Notification Credentials')}
                    </span>
                  </button>
                </div>

                {/* Part A: Global Channel Active/Inactive & Credential Cards */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                  {/* Card 1: SMS Channel */}
                  <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 space-y-3">
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/70 dark:border-slate-700">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
                          <Phone className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-extrabold text-slate-900 dark:text-white">SMS</span>
                            <span
                              data-testid="sms-channel-status-badge"
                              className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
                                settingsSmsEnabled
                                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                  : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                              }`}
                            >
                              {settingsSmsEnabled ? t('সক্রিয় (ON)', 'Active / ON') : t('বন্ধ (OFF)', 'Inactive / OFF')}
                            </span>
                          </div>
                          <span className="text-[11px] text-slate-500 block">{t('কাস্টমার মোবাইল SMS', 'Customer Mobile SMS')}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={settingsSmsEnabled}
                        data-testid="toggle-sms-channel"
                        aria-label={t('SMS চ্যানেল চালু বা বন্ধ করুন', 'Toggle SMS notifications')}
                        onClick={async () => {
                          const nextVal = !settingsSmsEnabled;
                          setSettingsSmsEnabled(nextVal);
                          await updateStoreSettings({ isSmsEnabled: nextVal });
                          setSettingsSaveMsg(
                            nextVal ? t('SMS নোটিফিকেশন সক্রিয় করা হয়েছে!', 'SMS channel enabled!') : t('SMS নোটিফিকেশন নিষ্ক্রিয় করা হয়েছে!', 'SMS channel disabled!')
                          );
                          setTimeout(() => setSettingsSaveMsg(null), 4000);
                        }}
                        className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer shrink-0 ${
                          settingsSmsEnabled ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
                        }`}
                      >
                        <span className={`w-4 h-4 rounded-full bg-white block transition-transform absolute top-1 ${settingsSmsEnabled ? 'left-6' : 'left-1'}`} />
                      </button>
                    </div>

                    <div className="space-y-2.5 text-xs">
                      <div>
                        <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">{t('SMS গেটওয়ে প্রোভাইডার', 'SMS Gateway Provider')}</label>
                        <select
                          data-testid="select-sms-provider"
                          value={settingsSmsProvider}
                          onChange={e => {
                            const nextProv = e.target.value;
                            setSettingsSmsProvider(nextProv);
                            const defaultEndpoints: Record<string, string> = {
                              bulksmsbd: 'https://bulksmsbd.net/api/smsapi',
                              greenweb: 'https://api.greenweb.com.bd/api.php',
                              sslwireless: 'https://smsplus.sslwireless.com/api/v3/send-sms',
                            };
                            const knownDefaults = Object.values(defaultEndpoints);
                            if (!settingsSmsApiUrl.trim() || knownDefaults.includes(settingsSmsApiUrl.trim())) {
                              setSettingsSmsApiUrl(defaultEndpoints[nextProv] || '');
                            }
                          }}
                          className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl font-semibold dark:text-white"
                        >
                          <option value="bulksmsbd">BulkSMSBD (Bangladesh)</option>
                          <option value="sslwireless">SSL Wireless</option>
                          <option value="greenweb">GreenWeb SMS BD</option>
                          <option value="twilio">Twilio Global</option>
                          <option value="custom">Custom HTTP Webhook</option>
                        </select>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">{t('Sender ID', 'Sender ID')}</label>
                          <input
                            type="text"
                            data-testid="input-sms-sender-id"
                            value={settingsSmsSenderId}
                            onChange={e => setSettingsSmsSenderId(e.target.value)}
                            placeholder="AmarDokan"
                            className="w-full px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl font-mono dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                            {settingsSmsProvider === 'twilio'
                              ? 'Account SID'
                              : settingsSmsProvider === 'sslwireless'
                              ? 'SSL SID'
                              : t('Account SID / User ID', 'Account SID / ID')}
                          </label>
                          <input
                            type="text"
                            data-testid="input-sms-account-sid"
                            value={settingsSmsAccountSid}
                            onChange={e => setSettingsSmsAccountSid(e.target.value)}
                            placeholder={settingsSmsProvider === 'twilio' ? 'ACxxxxxxxx...' : 'Optional SID'}
                            className="w-full px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl font-mono dark:text-white"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">{t('SMS API Endpoint URL', 'SMS API Endpoint URL')}</label>
                        <input
                          type="url"
                          data-testid="input-sms-api-url"
                          value={settingsSmsApiUrl}
                          onChange={e => setSettingsSmsApiUrl(e.target.value)}
                          placeholder={
                            settingsSmsProvider === 'greenweb'
                              ? 'https://api.greenweb.com.bd/api.php'
                              : settingsSmsProvider === 'sslwireless'
                              ? 'https://smsplus.sslwireless.com/api/v3/send-sms'
                              : settingsSmsProvider === 'twilio'
                              ? 'Auto from Account SID or custom URL'
                              : 'https://bulksmsbd.net/api/smsapi'
                          }
                          className="w-full px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl font-mono dark:text-white"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="font-bold text-slate-700 dark:text-slate-300">SMS_API_KEY</label>
                          <div className="flex items-center gap-2">
                            {storeSettings?.hasSmsApiKey && (
                              <>
                                <span data-testid="sms-key-configured-badge" className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                                  <CheckCircle2 className="w-3 h-3" /> {t('সেভ আছে', 'Configured')}
                                </span>
                                <button
                                  type="button"
                                  data-testid="clear-sms-api-key-btn"
                                  onClick={async () => {
                                    await updateStoreSettings({ clearSmsApiKey: true });
                                    setSettingsSmsApiKey('');
                                    showFeedback(t('সংরক্ষিত SMS API Key মুছে ফেলা হয়েছে।', 'Saved SMS API Key cleared.'), 'info');
                                  }}
                                  className="text-[10px] font-bold text-rose-600 hover:underline cursor-pointer"
                                >
                                  {t('মুছুন', 'Clear')}
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                        <div className="relative">
                          <input
                            type={showSmsKey ? 'text' : 'password'}
                            data-testid="input-sms-api-key"
                            value={settingsSmsApiKey}
                            onChange={e => setSettingsSmsApiKey(e.target.value)}
                            placeholder={storeSettings?.hasSmsApiKey ? '•••••••• (Leave blank to keep)' : 'Enter SMS_API_KEY'}
                            className="w-full pl-3 pr-9 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl font-mono dark:text-white"
                          />
                          <button
                            type="button"
                            onClick={() => setShowSmsKey(!showSmsKey)}
                            aria-label="Toggle SMS API key visibility"
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                          >
                            {showSmsKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="font-bold text-slate-700 dark:text-slate-300">{t('SMS API Secret / Auth Token (ঐচ্ছিক)', 'SMS API Secret / Auth Token')}</label>
                          <div className="flex items-center gap-2">
                            {storeSettings?.hasSmsApiSecret && (
                              <>
                                <span data-testid="sms-secret-configured-badge" className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                                  <CheckCircle2 className="w-3 h-3" /> {t('সেভ আছে', 'Configured')}
                                </span>
                                <button
                                  type="button"
                                  data-testid="clear-sms-api-secret-btn"
                                  onClick={async () => {
                                    await updateStoreSettings({ clearSmsApiSecret: true });
                                    setSettingsSmsApiSecret('');
                                    showFeedback(t('সংরক্ষিত SMS API Secret মুছে ফেলা হয়েছে।', 'Saved SMS API Secret cleared.'), 'info');
                                  }}
                                  className="text-[10px] font-bold text-rose-600 hover:underline cursor-pointer"
                                >
                                  {t('মুছুন', 'Clear')}
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                        <div className="relative">
                          <input
                            type={showSmsSecret ? 'text' : 'password'}
                            data-testid="input-sms-api-secret"
                            value={settingsSmsApiSecret}
                            onChange={e => setSettingsSmsApiSecret(e.target.value)}
                            placeholder={storeSettings?.hasSmsApiSecret ? '•••••••• (Leave blank to keep)' : 'Optional secret / Twilio Auth Token'}
                            className="w-full pl-3 pr-9 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl font-mono dark:text-white"
                          />
                          <button
                            type="button"
                            onClick={() => setShowSmsSecret(!showSmsSecret)}
                            aria-label="Toggle SMS API secret visibility"
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                          >
                            {showSmsSecret ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </div>

                      <div className="pt-1 flex gap-1.5">
                        <input
                          type="tel"
                          value={testSmsRecipient}
                          onChange={e => setTestSmsRecipient(e.target.value)}
                          placeholder="017XXXXXXXX"
                          className="flex-1 min-w-0 px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-[11px] dark:text-white"
                        />
                        <button
                          type="button"
                          data-testid="test-sms-btn"
                          disabled={testingChannel === 'sms'}
                          onClick={async () => {
                            setTestingChannel('sms');
                            const saved = await handleSaveNotificationSettings(true);
                            if (!saved) {
                              setTestingChannel(null);
                              return;
                            }
                            const res = await sendTestNotification({ channel: 'sms', recipient: testSmsRecipient, status: 'confirmed' });
                            setTestingChannel(null);
                            showFeedback(
                              res.success
                                ? t('ক্রেডেনশিয়াল সেভ ও টেস্ট SMS ডিসপ্যাচ সম্পন্ন হয়েছে!', 'Credentials saved & Test SMS dispatched!')
                                : res.error || t('টেস্ট SMS ব্যর্থ হয়েছে।', 'Test SMS failed.'),
                              res.success ? 'success' : 'error'
                            );
                          }}
                          className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-[11px] font-bold cursor-pointer shrink-0 disabled:opacity-60"
                        >
                          {testingChannel === 'sms' ? '...' : t('টেস্ট SMS', 'Test SMS')}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Card 2: WhatsApp Channel */}
                  <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 space-y-3">
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/70 dark:border-slate-700">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-xl bg-[#25D366]/15 text-[#25D366] flex items-center justify-center">
                          <MessageSquare className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-extrabold text-slate-900 dark:text-white">WhatsApp</span>
                            <span
                              data-testid="whatsapp-channel-status-badge"
                              className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
                                settingsWhatsappEnabled
                                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                  : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                              }`}
                            >
                              {settingsWhatsappEnabled ? t('সক্রিয় (ON)', 'Active / ON') : t('বন্ধ (OFF)', 'Inactive / OFF')}
                            </span>
                          </div>
                          <span className="text-[11px] text-slate-500 block">{t('হোয়াটসঅ্যাপ অর্ডার ও ইনভয়েস', 'WhatsApp Updates & Invoice')}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={settingsWhatsappEnabled}
                        data-testid="toggle-whatsapp-channel"
                        aria-label={t('হোয়াটসঅ্যাপ সার্ভিস টগল', 'Toggle WhatsApp service')}
                        onClick={async () => {
                          const nextVal = !settingsWhatsappEnabled;
                          setSettingsWhatsappEnabled(nextVal);
                          await updateStoreSettings({ isWhatsappEnabled: nextVal });
                          setSettingsSaveMsg(
                            nextVal ? t('হোয়াটসঅ্যাপ নোটিফিকেশন সক্রিয় করা হয়েছে!', 'WhatsApp channel enabled!') : t('হোয়াটসঅ্যাপ নোটিফিকেশন নিষ্ক্রিয় করা হয়েছে!', 'WhatsApp channel disabled!')
                          );
                          setTimeout(() => setSettingsSaveMsg(null), 4000);
                        }}
                        className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer shrink-0 ${
                          settingsWhatsappEnabled ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
                        }`}
                      >
                        <span className={`w-4 h-4 rounded-full bg-white block transition-transform absolute top-1 ${settingsWhatsappEnabled ? 'left-6' : 'left-1'}`} />
                      </button>
                    </div>

                    <div className="space-y-2.5 text-xs">
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">{t('WhatsApp প্রোভাইডার', 'WhatsApp Provider')}</label>
                          <select
                            data-testid="select-whatsapp-provider"
                            value={settingsWhatsappProvider}
                            onChange={e => setSettingsWhatsappProvider(e.target.value)}
                            className="w-full px-2.5 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl font-semibold dark:text-white"
                          >
                            <option value="meta_cloud">Meta Cloud API</option>
                            <option value="ultramsg">UltraMsg API</option>
                            <option value="twilio">Twilio WhatsApp</option>
                            <option value="custom">Custom Webhook</option>
                          </select>
                        </div>
                        <div>
                          <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                            {settingsWhatsappProvider === 'ultramsg'
                              ? 'Instance ID'
                              : settingsWhatsappProvider === 'twilio'
                              ? 'From Number'
                              : 'Phone Number ID'}
                          </label>
                          <input
                            type="text"
                            data-testid="input-whatsapp-phone-id"
                            value={settingsWhatsappPhoneNumberId}
                            onChange={e => setSettingsWhatsappPhoneNumberId(e.target.value)}
                            placeholder={settingsWhatsappProvider === 'ultramsg' ? 'instance12345' : '109876543210987'}
                            className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl font-mono dark:text-white"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                          {t('অ্যাডমিন হোয়াটসঅ্যাপ নম্বরসমূহ (কমা দিয়ে)', 'Admin WhatsApp Numbers')}
                        </label>
                        <input
                          type="text"
                          data-testid="input-admin-whatsapp-numbers"
                          value={settingsWhatsappNumbers}
                          onChange={e => setSettingsWhatsappNumbers(e.target.value)}
                          placeholder="01712345678, 01812345678"
                          className="w-full px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl font-mono dark:text-white"
                        />
                      </div>

                      <div>
                        <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                          {t('WhatsApp API URL (Phone ID দিলে অটো তৈরি হয়)', 'WhatsApp API URL (Optional Override)')}
                        </label>
                        <input
                          type="url"
                          data-testid="input-whatsapp-api-url"
                          value={settingsWhatsappApiUrl}
                          onChange={e => setSettingsWhatsappApiUrl(e.target.value)}
                          placeholder={
                            settingsWhatsappPhoneNumberId.trim() && settingsWhatsappProvider === 'meta_cloud'
                              ? `Auto: graph.facebook.com/v19.0/${settingsWhatsappPhoneNumberId.trim()}/messages`
                              : 'https://graph.facebook.com/v19.0/{phoneId}/messages'
                          }
                          className="w-full px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl font-mono dark:text-white"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="font-bold text-slate-700 dark:text-slate-300">WHATSAPP_API_TOKEN</label>
                          <div className="flex items-center gap-2">
                            {storeSettings?.hasWhatsappApiToken && (
                              <>
                                <span data-testid="whatsapp-token-configured-badge" className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                                  <CheckCircle2 className="w-3 h-3" /> {t('সেভ আছে', 'Configured')}
                                </span>
                                <button
                                  type="button"
                                  data-testid="clear-whatsapp-token-btn"
                                  onClick={async () => {
                                    await updateStoreSettings({ clearWhatsappApiToken: true });
                                    setSettingsWhatsappApiToken('');
                                    showFeedback(t('সংরক্ষিত WhatsApp Token মুছে ফেলা হয়েছে।', 'Saved WhatsApp Token cleared.'), 'info');
                                  }}
                                  className="text-[10px] font-bold text-rose-600 hover:underline cursor-pointer"
                                >
                                  {t('মুছুন', 'Clear')}
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                        <div className="relative">
                          <input
                            type={showWhatsappToken ? 'text' : 'password'}
                            data-testid="input-whatsapp-api-token"
                            value={settingsWhatsappApiToken}
                            onChange={e => setSettingsWhatsappApiToken(e.target.value)}
                            placeholder={storeSettings?.hasWhatsappApiToken ? '•••••••• (Leave blank to keep)' : 'Enter WHATSAPP_API_TOKEN'}
                            className="w-full pl-3 pr-9 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl font-mono dark:text-white"
                          />
                          <button
                            type="button"
                            onClick={() => setShowWhatsappToken(!showWhatsappToken)}
                            aria-label="Toggle WhatsApp API token visibility"
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                          >
                            {showWhatsappToken ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1.5 py-0.5">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-700 dark:text-slate-300">{t('অ্যাডমিন নম্বরেও অটো API অ্যালার্ট', 'Also Notify Admin Numbers via API')}</span>
                          <button
                            type="button"
                            data-testid="toggle-whatsapp-notify-admin"
                            onClick={() => setSettingsWhatsappNotifyAdmin(!settingsWhatsappNotifyAdmin)}
                            className={`w-10 h-5 rounded-full transition-colors relative cursor-pointer ${
                              settingsWhatsappNotifyAdmin ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
                            }`}
                          >
                            <span className={`w-3.5 h-3.5 rounded-full bg-white block transition-transform absolute top-[3px] ${settingsWhatsappNotifyAdmin ? 'left-[22px]' : 'left-[3px]'}`} />
                          </button>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-700 dark:text-slate-300">{t('অর্ডার শেষে WhatsApp বাটন হাইলাইট', 'Highlight CTA on Checkout')}</span>
                          <button
                            type="button"
                            onClick={() => setSettingsAutoOpen(!settingsAutoOpen)}
                            aria-label={t('অটো ডিসপ্যাচ টগল', 'Toggle auto highlight')}
                            className={`w-10 h-5 rounded-full transition-colors relative cursor-pointer ${
                              settingsAutoOpen ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
                            }`}
                          >
                            <span className={`w-3.5 h-3.5 rounded-full bg-white block transition-transform absolute top-[3px] ${settingsAutoOpen ? 'left-[22px]' : 'left-[3px]'}`} />
                          </button>
                        </div>
                      </div>

                      <div className="pt-1 flex gap-1.5">
                        <input
                          type="tel"
                          value={testWhatsappRecipient}
                          onChange={e => setTestWhatsappRecipient(e.target.value)}
                          placeholder="017XXXXXXXX"
                          className="flex-1 min-w-0 px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-[11px] dark:text-white"
                        />
                        <button
                          type="button"
                          data-testid="test-whatsapp-btn"
                          disabled={testingChannel === 'whatsapp'}
                          onClick={async () => {
                            setTestingChannel('whatsapp');
                            const saved = await handleSaveNotificationSettings(true);
                            if (!saved) {
                              setTestingChannel(null);
                              return;
                            }
                            const res = await sendTestNotification({ channel: 'whatsapp', recipient: testWhatsappRecipient, status: 'confirmed' });
                            setTestingChannel(null);
                            showFeedback(
                              res.success
                                ? t('ক্রেডেনশিয়াল সেভ ও টেস্ট হোয়াটসঅ্যাপ ডিসপ্যাচ সম্পন্ন হয়েছে!', 'Credentials saved & Test WhatsApp dispatched!')
                                : res.error || t('টেস্ট হোয়াটসঅ্যাপ ব্যর্থ হয়েছে।', 'Test WhatsApp failed.'),
                              res.success ? 'success' : 'error'
                            );
                          }}
                          className="px-3 py-1.5 bg-[#25D366] hover:bg-[#1EBE5D] text-white rounded-lg text-[11px] font-bold cursor-pointer shrink-0 disabled:opacity-60"
                        >
                          {testingChannel === 'whatsapp' ? '...' : t('টেস্ট WA', 'Test WA')}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Card 3: Email (SMTP) Channel */}
                  <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 space-y-3">
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/70 dark:border-slate-700">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                          <Mail className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-extrabold text-slate-900 dark:text-white">Email (SMTP)</span>
                            <span
                              data-testid="email-channel-status-badge"
                              className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
                                settingsEmailEnabled
                                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                  : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                              }`}
                            >
                              {settingsEmailEnabled ? t('সক্রিয় (ON)', 'Active / ON') : t('বন্ধ (OFF)', 'Inactive / OFF')}
                            </span>
                          </div>
                          <span className="text-[11px] text-slate-500 block">{t('কাস্টমার ইমেইল অ্যালার্ট', 'Customer Order Emails')}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={settingsEmailEnabled}
                        data-testid="toggle-email-channel"
                        aria-label={t('ইমেইল চ্যানেল চালু বা বন্ধ করুন', 'Toggle Email notifications')}
                        onClick={async () => {
                          const nextVal = !settingsEmailEnabled;
                          setSettingsEmailEnabled(nextVal);
                          await updateStoreSettings({ isEmailEnabled: nextVal });
                          setSettingsSaveMsg(
                            nextVal ? t('ইমেইল নোটিফিকেশন সক্রিয় করা হয়েছে!', 'Email channel enabled!') : t('ইমেইল নোটিফিকেশন নিষ্ক্রিয় করা হয়েছে!', 'Email channel disabled!')
                          );
                          setTimeout(() => setSettingsSaveMsg(null), 4000);
                        }}
                        className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer shrink-0 ${
                          settingsEmailEnabled ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
                        }`}
                      >
                        <span className={`w-4 h-4 rounded-full bg-white block transition-transform absolute top-1 ${settingsEmailEnabled ? 'left-6' : 'left-1'}`} />
                      </button>
                    </div>

                    <div className="space-y-2.5 text-xs">
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="text-[11px] font-bold text-slate-500">{t('কুইক প্রিসেট:', 'Quick Preset:')}</span>
                        <div className="flex gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setSettingsSmtpHost('smtp.gmail.com');
                              setSettingsSmtpPort('587');
                              setSettingsSmtpEncryption('tls');
                            }}
                            className="px-2 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[10px] font-bold text-slate-700 dark:text-slate-300 hover:border-indigo-400 cursor-pointer"
                          >
                            Gmail (:587 TLS)
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSettingsSmtpPort('465');
                              setSettingsSmtpEncryption('ssl');
                            }}
                            className="px-2 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[10px] font-bold text-slate-700 dark:text-slate-300 hover:border-indigo-400 cursor-pointer"
                          >
                            cPanel (:465 SSL)
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-12 gap-2">
                        <div className="col-span-6">
                          <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">SMTP Host</label>
                          <input
                            type="text"
                            data-testid="input-smtp-host"
                            value={settingsSmtpHost}
                            onChange={e => setSettingsSmtpHost(e.target.value)}
                            placeholder="smtp.gmail.com"
                            className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl font-mono dark:text-white"
                          />
                        </div>
                        <div className="col-span-3">
                          <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Port</label>
                          <input
                            type="number"
                            data-testid="input-smtp-port"
                            value={settingsSmtpPort}
                            onChange={e => setSettingsSmtpPort(e.target.value)}
                            placeholder="587"
                            className="w-full px-2 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl font-mono dark:text-white"
                          />
                        </div>
                        <div className="col-span-3">
                          <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Security</label>
                          <select
                            data-testid="select-smtp-encryption"
                            value={settingsSmtpEncryption}
                            onChange={e => {
                              const enc = e.target.value;
                              setSettingsSmtpEncryption(enc);
                              if (enc === 'ssl') setSettingsSmtpPort('465');
                              else if (enc === 'tls') setSettingsSmtpPort('587');
                            }}
                            className="w-full px-1.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl font-semibold dark:text-white"
                          >
                            <option value="tls">TLS</option>
                            <option value="ssl">SSL</option>
                            <option value="none">None</option>
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">SMTP User</label>
                          <input
                            type="text"
                            data-testid="input-smtp-user"
                            value={settingsSmtpUser}
                            onChange={e => setSettingsSmtpUser(e.target.value)}
                            placeholder="orders@store.com"
                            className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl font-mono dark:text-white"
                          />
                        </div>
                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label className="font-bold text-slate-700 dark:text-slate-300">SMTP_PASS</label>
                            <div className="flex items-center gap-1.5">
                              {storeSettings?.hasSmtpPass && (
                                <>
                                  <span data-testid="smtp-pass-configured-badge" className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">✓</span>
                                  <button
                                    type="button"
                                    data-testid="clear-smtp-pass-btn"
                                    onClick={async () => {
                                      await updateStoreSettings({ clearSmtpPass: true });
                                      setSettingsSmtpPass('');
                                      showFeedback(t('সংরক্ষিত SMTP Password মুছে ফেলা হয়েছে।', 'Saved SMTP password cleared.'), 'info');
                                    }}
                                    className="text-[10px] font-bold text-rose-600 hover:underline cursor-pointer"
                                  >
                                    {t('মুছুন', 'Clear')}
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                          <div className="relative">
                            <input
                              type={showSmtpPass ? 'text' : 'password'}
                              data-testid="input-smtp-pass"
                              value={settingsSmtpPass}
                              onChange={e => setSettingsSmtpPass(e.target.value)}
                              placeholder={storeSettings?.hasSmtpPass ? '••••••••' : 'App password'}
                              className="w-full pl-2.5 pr-8 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl font-mono dark:text-white"
                            />
                            <button
                              type="button"
                              onClick={() => setShowSmtpPass(!showSmtpPass)}
                              aria-label="Toggle SMTP password visibility"
                              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                            >
                              {showSmtpPass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                            </button>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">From Name</label>
                          <input
                            type="text"
                            data-testid="input-smtp-from-name"
                            value={settingsSmtpFromName}
                            onChange={e => setSettingsSmtpFromName(e.target.value)}
                            placeholder="AmarDokan"
                            className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">From Email</label>
                          <input
                            type="email"
                            data-testid="input-smtp-from-email"
                            value={settingsSmtpFromEmail}
                            onChange={e => setSettingsSmtpFromEmail(e.target.value)}
                            placeholder="no-reply@store.com"
                            className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl font-mono dark:text-white"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">{t('Reply-To Email (ঐচ্ছিক)', 'Reply-To Email (Optional)')}</label>
                        <input
                          type="email"
                          data-testid="input-smtp-reply-to"
                          value={settingsSmtpReplyTo}
                          onChange={e => setSettingsSmtpReplyTo(e.target.value)}
                          placeholder="support@amardokan.com"
                          className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl font-mono dark:text-white"
                        />
                      </div>

                      <div className="pt-1 flex gap-1.5">
                        <input
                          type="email"
                          value={testEmailRecipient}
                          onChange={e => setTestEmailRecipient(e.target.value)}
                          placeholder="customer@example.com"
                          className="flex-1 min-w-0 px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-[11px] dark:text-white"
                        />
                        <button
                          type="button"
                          data-testid="test-email-btn"
                          disabled={testingChannel === 'email'}
                          onClick={async () => {
                            setTestingChannel('email');
                            const saved = await handleSaveNotificationSettings(true);
                            if (!saved) {
                              setTestingChannel(null);
                              return;
                            }
                            const res = await sendTestNotification({ channel: 'email', recipient: testEmailRecipient, status: 'confirmed' });
                            setTestingChannel(null);
                            showFeedback(
                              res.success
                                ? t('ক্রেডেনশিয়াল সেভ ও টেস্ট ইমেইল ডিসপ্যাচ সম্পন্ন হয়েছে!', 'Credentials saved & Test Email dispatched!')
                                : res.error || t('টেস্ট ইমেইল ব্যর্থ হয়েছে।', 'Test Email failed.'),
                              res.success ? 'success' : 'error'
                            );
                          }}
                          className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[11px] font-bold cursor-pointer shrink-0 disabled:opacity-60"
                        >
                          {testingChannel === 'email' ? '...' : t('টেস্ট Email', 'Test Email')}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Part B: Per-Order-Status Enable/Disable Rules & Custom Message Templates Matrix */}
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                  <div className="px-4 py-3 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h4 className="text-xs font-extrabold text-slate-900 dark:text-white">
                        {t('অর্ডার স্ট্যাটাস অনুযায়ী নোটিফিকেশন ও কাস্টম মেসেজ নিয়ন্ত্রণ (Enabled / Disabled)', 'Order Status Notification Rules & Templates (Enabled / Disabled)')}
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        {t(
                          'প্রতিটি স্ট্যাটাসের জন্য আলাদাভাবে Enable/Disable, SMS/WhatsApp/Email এবং কাস্টম মেসেজ টেমপ্লেট এডিট করুন।',
                          'Toggle Enabled/Disabled, channels, and custom BN/EN message templates per order lifecycle status.'
                        )}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        setSettingsOrderRules(DEFAULT_ORDER_NOTIFICATION_RULES);
                        await updateStoreSettings({ orderNotificationRules: DEFAULT_ORDER_NOTIFICATION_RULES });
                        setSettingsSaveMsg(t('সব স্ট্যাটাস রুল ডিফল্ট (Enabled) করা হয়েছে।', 'Reset all status rules to Enabled.'));
                        setTimeout(() => setSettingsSaveMsg(null), 4000);
                      }}
                      className="text-[11px] font-bold text-emerald-600 hover:text-emerald-700 cursor-pointer self-start sm:self-auto"
                    >
                      {t('সবগুলো Enable করুন', 'Enable All Defaults')}
                    </button>
                  </div>

                  <div data-testid="order-status-notification-matrix" className="divide-y divide-slate-100 dark:divide-slate-800">
                    {ALL_ORDER_STATUSES.map((statusKey: OrderStatusKey) => {
                      const rule = settingsOrderRules[statusKey];
                      const isExpanded = expandedRuleStatus === statusKey;
                      const updateRule = async (patch: Partial<typeof rule>) => {
                        const nextRules: OrderNotificationRules = {
                          ...settingsOrderRules,
                          [statusKey]: { ...rule, ...patch },
                        };
                        setSettingsOrderRules(nextRules);
                        await updateStoreSettings({ orderNotificationRules: nextRules });
                        setSettingsSaveMsg(
                          t(
                            `${translateOrderStatus(statusKey, 'bn')} নোটিফিকেশন সেটিংস আপডেট হয়েছে!`,
                            `${translateOrderStatus(statusKey, 'en')} notification rule updated!`
                          )
                        );
                        setTimeout(() => setSettingsSaveMsg(null), 3500);
                      };

                      const statusSubtitles: Record<OrderStatusKey, { bn: string; en: string }> = {
                        pending: { bn: 'গ্রাহক অর্ডার প্লেস করলে', en: 'On new customer checkout / payment pending' },
                        confirmed: { bn: 'অর্ডার কনফার্ম হলে', en: 'On COD order or Admin confirm' },
                        processing: { bn: 'পণ্য প্যাকিং শুরু হলে', en: 'When packing & preparing parcel' },
                        shipped: { bn: 'কুরিয়ারে হস্তান্তর করলে', en: 'Courier dispatch handover' },
                        delivered: { bn: 'ডেলিভারি সম্পন্ন হলে', en: 'When order reaches customer' },
                        cancelled: { bn: 'অর্ডার বাতিল হলে', en: 'When order is cancelled' },
                      };

                      return (
                        <div
                          key={statusKey}
                          data-testid={`status-rule-row-${statusKey}`}
                          className="p-3.5 sm:px-4 bg-white dark:bg-slate-900 space-y-3"
                        >
                          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                            <div className="min-w-[200px]">
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                                  {translateOrderStatus(statusKey, lang)}
                                </span>
                                <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500">
                                  {statusKey}
                                </span>
                                {(rule.customMessageBn || rule.customMessageEn) && (
                                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                                    {t('কাস্টম মেসেজ', 'Custom')}
                                  </span>
                                )}
                              </div>
                              <span className="text-[11px] text-slate-500 block mt-0.5">
                                {lang === 'bn' ? statusSubtitles[statusKey].bn : statusSubtitles[statusKey].en}
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
                              {/* Master Status Enabled / Disabled Button */}
                              <button
                                type="button"
                                role="switch"
                                aria-checked={rule.enabled}
                                data-testid={`toggle-status-rule-${statusKey}`}
                                onClick={() => updateRule({ enabled: !rule.enabled })}
                                className={`px-3 py-1.5 rounded-lg text-[11px] font-extrabold transition-colors cursor-pointer inline-flex items-center gap-1.5 border ${
                                  rule.enabled
                                    ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700'
                                }`}
                              >
                                <span className={`w-2 h-2 rounded-full ${rule.enabled ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                                <span>{rule.enabled ? t('Enabled', 'Enabled') : t('Disabled', 'Disabled')}</span>
                              </button>

                              {/* Per-channel switches */}
                              <div className={`flex items-center gap-1.5 ${!rule.enabled ? 'opacity-50' : ''}`}>
                                <button
                                  type="button"
                                  data-testid={`toggle-status-${statusKey}-sms`}
                                  disabled={!rule.enabled}
                                  onClick={() => updateRule({ sms: !rule.sms })}
                                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer disabled:cursor-not-allowed ${
                                    rule.sms && rule.enabled
                                      ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                                      : 'bg-slate-50 dark:bg-slate-800 text-slate-400 border-slate-200 dark:border-slate-700'
                                  }`}
                                >
                                  SMS {rule.sms ? '✓' : '✕'}
                                </button>
                                <button
                                  type="button"
                                  data-testid={`toggle-status-${statusKey}-whatsapp`}
                                  disabled={!rule.enabled}
                                  onClick={() => updateRule({ whatsapp: !rule.whatsapp })}
                                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer disabled:cursor-not-allowed ${
                                    rule.whatsapp && rule.enabled
                                      ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                                      : 'bg-slate-50 dark:bg-slate-800 text-slate-400 border-slate-200 dark:border-slate-700'
                                  }`}
                                >
                                  WhatsApp {rule.whatsapp ? '✓' : '✕'}
                                </button>
                                <button
                                  type="button"
                                  data-testid={`toggle-status-${statusKey}-email`}
                                  disabled={!rule.enabled}
                                  onClick={() => updateRule({ email: !rule.email })}
                                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer disabled:cursor-not-allowed ${
                                    rule.email && rule.enabled
                                      ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800'
                                      : 'bg-slate-50 dark:bg-slate-800 text-slate-400 border-slate-200 dark:border-slate-700'
                                  }`}
                                >
                                  Email {rule.email ? '✓' : '✕'}
                                </button>
                              </div>

                              <button
                                type="button"
                                data-testid={`edit-status-template-${statusKey}`}
                                onClick={() => setExpandedRuleStatus(isExpanded ? null : statusKey)}
                                className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Edit className="w-3 h-3" />
                                <span>{t('মেসেজ এডিট', 'Message')}</span>
                              </button>
                            </div>
                          </div>

                          {isExpanded && (
                            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2.5 text-xs">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                                  {t('প্লেসহোল্ডার:', 'Placeholders:')} {'{{orderNumber}}, {{customerName}}, {{total}}, {{status}}, {{storeName}}, {{supportPhone}}'}
                                </span>
                                <button
                                  type="button"
                                  data-testid={`save-status-template-${statusKey}`}
                                  onClick={async () => {
                                    await updateStoreSettings({ orderNotificationRules: settingsOrderRules });
                                    setExpandedRuleStatus(null);
                                    showFeedback(
                                      t('কাস্টম মেসেজ টেমপ্লেট সংরক্ষিত হয়েছে!', 'Custom message template saved!'),
                                      'success'
                                    );
                                  }}
                                  className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-bold cursor-pointer"
                                >
                                  {t('মেসেজ সেভ করুন', 'Save Template')}
                                </button>
                              </div>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                <div>
                                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                                    {t('কাস্টম বাংলা মেসেজ (খালি রাখলে ডিফল্ট যাবে)', 'Custom Bangla Message')}
                                  </label>
                                  <textarea
                                    rows={2}
                                    data-testid={`input-rule-msg-bn-${statusKey}`}
                                    value={rule.customMessageBn || ''}
                                    onChange={e => {
                                      const val = e.target.value;
                                      setSettingsOrderRules(prev => ({
                                        ...prev,
                                        [statusKey]: { ...prev[statusKey], customMessageBn: val },
                                      }));
                                    }}
                                    placeholder="{{storeName}}: প্রিয় {{customerName}}, আপনার অর্ডার #{{orderNumber}} এখন {{status}}।"
                                    className="w-full px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs dark:text-white"
                                  />
                                </div>
                                <div>
                                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                                    {t('কাস্টম ইংরেজি মেসেজ (খালি রাখলে ডিফল্ট যাবে)', 'Custom English Message')}
                                  </label>
                                  <textarea
                                    rows={2}
                                    data-testid={`input-rule-msg-en-${statusKey}`}
                                    value={rule.customMessageEn || ''}
                                    onChange={e => {
                                      const val = e.target.value;
                                      setSettingsOrderRules(prev => ({
                                        ...prev,
                                        [statusKey]: { ...prev[statusKey], customMessageEn: val },
                                      }));
                                    }}
                                    placeholder="{{storeName}}: Dear {{customerName}}, order #{{orderNumber}} is {{status}}. Total: ৳{{total}}"
                                    className="w-full px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs dark:text-white"
                                  />
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Store Support & Sender Contact Fields */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  <div>
                    <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1.5">
                      {t('ইনভয়েস সেন্ডার নাম', 'Invoice Sender Title')}
                    </label>
                    <input
                      type="text"
                      value={settingsSenderName}
                      onChange={e => setSettingsSenderName(e.target.value)}
                      placeholder="AmarDokan Online Store"
                      className="w-full px-3.5 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-emerald-500 focus:outline-none dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1.5">
                      {t('কাস্টমার যোগাযোগ / হেল্পলাইন নম্বর (ইনভয়েস, SMS ও ফুটারে দৃশ্যমান)', 'Customer Contact / Helpline Number')}
                    </label>
                    <input
                      type="text"
                      value={settingsSupportPhone}
                      onChange={e => setSettingsSupportPhone(e.target.value)}
                      placeholder="09612-000000"
                      className="w-full px-3.5 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-emerald-500 focus:outline-none dark:text-white"
                    />
                  </div>
                </div>

                {/* Part C: Recent Notification Delivery Logs */}
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                  <div className="px-4 py-3 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                    <h4 className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                      <FileText className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{t('সাম্প্রতিক নোটিফিকেশন ডেলিভারি লগ', 'Recent Notification Delivery Logs')} ({notificationLogs.length})</span>
                    </h4>
                    <button
                      type="button"
                      onClick={() => fetchNotificationLogs()}
                      className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-700 dark:text-slate-300 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>{t('রিফ্রেশ', 'Refresh')}</span>
                    </button>
                  </div>

                  {notificationLogs.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-500">
                      {t('এখনো কোনো নোটিফিকেশন লগ তৈরি হয়নি। উপরের টেস্ট বাটন বা অর্ডার স্ট্যাটাস পরিবর্তন করে দেখুন।', 'No notification logs yet. Trigger a test or update an order status.')}
                    </div>
                  ) : (
                    <div className="overflow-x-auto max-h-72">
                      <table data-testid="notification-logs-table" className="w-full text-[11px] text-left">
                        <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 font-bold sticky top-0">
                          <tr>
                            <th className="p-2.5">{t('অর্ডার', 'Order')}</th>
                            <th className="p-2.5">{t('স্ট্যাটাস', 'Status')}</th>
                            <th className="p-2.5">{t('চ্যানেল', 'Channel')}</th>
                            <th className="p-2.5">{t('প্রাপক', 'Recipient')}</th>
                            <th className="p-2.5">{t('অবস্থা', 'Delivery')}</th>
                            <th className="p-2.5">{t('বার্তা', 'Message')}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-900">
                          {assignUniqueListKeys(
                            notificationLogs.slice(0, 20),
                            'notif-log',
                            l => [l.id, l.orderNumber ? `${l.orderNumber}-${l.channel}-${l.createdAt || ''}` : '']
                          ).map(({ item: log, key }) => (
                            <tr key={key}>
                              <td className="p-2.5 font-mono font-bold text-slate-900 dark:text-white whitespace-nowrap">
                                #{log.orderNumber}
                              </td>
                              <td className="p-2.5 uppercase font-mono text-[10px] text-slate-600 dark:text-slate-300">
                                {log.orderStatus}
                              </td>
                              <td className="p-2.5">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                    log.channel === 'sms'
                                      ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                                      : log.channel === 'whatsapp'
                                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                      : 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300'
                                  }`}
                                >
                                  {log.channel}
                                </span>
                              </td>
                              <td className="p-2.5 font-mono text-slate-700 dark:text-slate-300 whitespace-nowrap">
                                {log.recipient}
                              </td>
                              <td className="p-2.5 whitespace-nowrap">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                    log.deliveryStatus === 'sent'
                                      ? 'bg-emerald-100 text-emerald-700'
                                      : log.deliveryStatus === 'failed'
                                      ? 'bg-rose-100 text-rose-700'
                                      : log.deliveryStatus === 'skipped'
                                      ? 'bg-slate-100 text-slate-600'
                                      : 'bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300'
                                  }`}
                                >
                                  {log.deliveryStatus}
                                </span>
                              </td>
                              <td className="p-2.5 max-w-xs truncate text-slate-600 dark:text-slate-400" title={log.message}>
                                {log.message}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Bilingual WhatsApp Template Preview Box */}
                <div className="p-4 rounded-2xl bg-emerald-50/50 dark:bg-slate-800/60 border border-emerald-200 dark:border-emerald-800/50 space-y-2">
                  <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
                    {t('হোয়াটসঅ্যাপ ইনভয়েস প্রিভিউ টেমপ্লেট:', 'WhatsApp Invoice Message Template Preview:')}
                  </span>
                  <pre className="text-[11px] font-mono bg-white dark:bg-slate-900 p-3 rounded-xl border border-emerald-100 dark:border-slate-800 overflow-x-auto whitespace-pre-wrap leading-relaxed text-slate-800 dark:text-slate-200">
{lang === 'en'
  ? `🧾 *${settingsStoreNameEn || settingsSenderName} - Order Invoice*
📞 *Customer Helpline:* ${settingsSupportPhone}
----------------------------------------
*Order No:* #BD-123456
*Name:* Sakib Ahmed | *Phone:* 01712345678
----------------------------------------
1. Premium T-Shirt (Color: Black, Size: XL) × 1 = ৳1,450
----------------------------------------
*Total Payable:* ৳1,510 | *Payment:* bKash (PAID)
🎉 Thank you! Call us for support: ${settingsSupportPhone}`
  : `🧾 *${settingsStoreNameBn || settingsSenderName} - অর্ডার ইনভয়েস*
📞 *হেল্পলাইন / যোগাযোগ:* ${settingsSupportPhone}
----------------------------------------
*অর্ডার নং:* #BD-123456
*নাম:* সাকিব আহমেদ | *মোবাইল:* 01712345678
----------------------------------------
1. প্রিমিয়াম টি-শার্ট (Color: কালো, Size: XL) × 1 = ৳1,450
----------------------------------------
*সর্বমোট প্রদেয়:* ৳1,510 | *পেমেন্ট:* bKash (PAID)
🎉 ধন্যবাদ! যেকোনো প্রয়োজনে যোগাযোগ করুন: ${settingsSupportPhone}`}
                  </pre>

                  <div className="pt-2 flex gap-2">
                    <a
                      href={`https://api.whatsapp.com/send?phone=${(settingsWhatsappNumbers.split(',')[0]?.trim() || '01712345678').replace(/[^0-9]/g, '').replace(/^0/, '880')}&text=${encodeURIComponent(
                        lang === 'en'
                          ? `🧾 *${settingsStoreNameEn || settingsSenderName} - Test Invoice*\n📞 Support: ${settingsSupportPhone}\nOrder #BD-TEST`
                          : `🧾 *${settingsStoreNameBn || settingsSenderName} - টেস্ট ইনভয়েস*\n📞 যোগাযোগ: ${settingsSupportPhone}\nঅর্ডার #BD-TEST`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3.5 py-1.5 bg-[#25D366] hover:bg-[#1EBE5D] text-white rounded-lg text-xs font-bold inline-flex items-center gap-1.5 shadow-xs"
                    >
                      <Send className="w-3 h-3" />
                      <span>{t('টেস্ট হোয়াটসঅ্যাপ মেসেজ প্রিভিউ', 'Open Test WhatsApp Message')}</span>
                    </a>
                  </div>
                </div>

                {/* Unified Save All Settings Button */}
                <div className="pt-2">
                  <button
                    type="button"
                    data-testid="save-all-settings-btn"
                    onClick={handleSaveAllSettings}
                    className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-emerald-600/20 cursor-pointer flex items-center gap-2"
                  >
                    <Save className="w-4 h-4" />
                    <span>{t('সকল স্টোর ও ব্রান্ডিং সেটিংস সংরক্ষণ করুন', 'Save All Store Settings')}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Quick Add User Modal */}
          {isAddUserModalOpen && (
            <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden my-auto p-5">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800 mb-4">
                  <h3 className="font-extrabold text-slate-900 dark:text-white text-sm flex items-center gap-2">
                    <Plus className="w-4 h-4 text-emerald-600" />
                    <span>{t('নতুন ইউজার / অ্যাডমিন যুক্ত করুন', 'Create New User / Admin')}</span>
                  </h3>
                  <button type="button" onClick={() => setIsAddUserModalOpen(false)} className="text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer">
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {addUserError && (
                  <div className="mb-3 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{addUserError}</span>
                  </div>
                )}

                <form
                  onSubmit={async e => {
                    e.preventDefault();
                    setAddUserError(null);
                    try {
                      const res = await fetch('/api/auth/register', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                          displayName: newUserName,
                          email: newUserEmail,
                          password: newUserPassword,
                          role: newUserRole,
                          phone: newUserPhone,
                          address: newUserAddress,
                          district: newUserDistrict,
                        }),
                      });
                      if (res.ok) {
                        setIsAddUserModalOpen(false);
                        fetchAllUsers();
                        setUserActionMsg(t(`নতুন ইউজার '${newUserName}' তৈরি হয়েছে।`, `Created user '${newUserName}'.`));
                      } else {
                        const d = await res.json();
                        setAddUserError(d.error || t('ইউজার তৈরি করা সম্ভব হয়নি।', 'Failed to create user.'));
                      }
                    } catch (err: any) {
                      setAddUserError(err.message || t('সমস্যা হয়েছে।', 'An unexpected error occurred.'));
                    }
                  }}
                  className="space-y-3 text-xs"
                >
                  <div>
                    <label className="block font-semibold mb-1">{t('পূর্ণ নাম', 'Full Name')} *</label>
                    <input
                      type="text"
                      required
                      value={newUserName}
                      onChange={e => setNewUserName(e.target.value)}
                      placeholder={t('মোঃ সাকিব আহমেদ', 'Sakib Ahmed')}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold mb-1">{t('ইমেইল ঠিকানা', 'Email Address')} *</label>
                    <input
                      type="email"
                      required
                      value={newUserEmail}
                      onChange={e => setNewUserEmail(e.target.value)}
                      placeholder="user@example.com"
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold mb-1">{t('পাসওয়ার্ড', 'Password')} *</label>
                    <input
                      type="password"
                      required
                      value={newUserPassword}
                      onChange={e => setNewUserPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl dark:text-white"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block font-semibold mb-1">{t('রোল (Role)', 'Role')} *</label>
                      <select
                        value={newUserRole}
                        onChange={e => setNewUserRole(e.target.value as any)}
                        className="w-full px-2.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl dark:text-white font-bold"
                      >
                        <option value="customer">{t('কাস্টমার (Customer)', 'Customer')}</option>
                        <option value="admin">{t('অ্যাডমিন (Admin)', 'Admin')}</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-semibold mb-1">{t('মোবাইল নম্বর', 'Phone Number')}</label>
                      <input
                        type="tel"
                        value={newUserPhone}
                        onChange={e => setNewUserPhone(e.target.value)}
                        placeholder="017XXXXXXXX"
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl dark:text-white"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-3">
                    <button
                      type="button"
                      onClick={() => setIsAddUserModalOpen(false)}
                      className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl font-bold cursor-pointer"
                    >
                      {t('বাতিল', 'Cancel')}
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold cursor-pointer"
                    >
                      {t('তৈরি করুন', 'Create User')}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* WhatsApp Order Dispatch Modal (Avoids window.open/alert in iframe) */}
          {waDispatchModal && (
            <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-5 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-[#25D366]" />
                    <span>{t(`হোয়াটসঅ্যাপ ইনভয়েস (#${waDispatchModal.orderNumber})`, `WhatsApp Dispatch (#${waDispatchModal.orderNumber})`)}</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => setWaDispatchModal(null)}
                    className="text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-2.5 text-xs">
                  {waDispatchModal.customerLink && (
                    <a
                      href={waDispatchModal.customerLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-2.5 px-4 bg-[#25D366] hover:bg-[#1EBE5D] text-white rounded-xl font-bold flex items-center justify-center gap-2"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{t('গ্রাহকের হোয়াটসঅ্যাপে ইনভয়েস পাঠান', 'Send Invoice to Customer WhatsApp')}</span>
                    </a>
                  )}

                  {waDispatchModal.adminLinks.map((adm, idx) => (
                    <a
                      key={`${adm.phone || 'adm'}-${idx}`}
                      href={adm.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-2 px-4 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-xl font-bold flex items-center justify-between"
                    >
                      <span>{t(`অ্যাডমিন #${idx + 1} (${adm.phone})`, `Admin #${idx + 1} (${adm.phone})`)}</span>
                      <ExternalLink className="w-3.5 h-3.5 text-emerald-600" />
                    </a>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Modular Admin Modals */}
          <AdminProductModal
            isOpen={isProductModalOpen}
            onClose={() => setIsProductModalOpen(false)}
            onSave={handleSaveProduct}
            editingProduct={editingProduct}
            productModalTab={productModalTab}
            setProductModalTab={setProductModalTab}
            categories={categories}
            lang={lang}
            t={t}
            pNameBn={pNameBn}
            setPNameBn={setPNameBn}
            pNameEn={pNameEn}
            setPNameEn={setPNameEn}
            pDescBn={pDescBn}
            setPDescBn={setPDescBn}
            pDescEn={pDescEn}
            setPDescEn={setPDescEn}
            pPrice={pPrice}
            setPPrice={setPPrice}
            pCompareAtPrice={pCompareAtPrice}
            setPCompareAtPrice={setPCompareAtPrice}
            pCategory={pCategory}
            setPCategory={setPCategory}
            pStock={pStock}
            setPStock={setPStock}
            pRating={pRating}
            setPRating={setPRating}
            pReviewCount={pReviewCount}
            setPReviewCount={setPReviewCount}
            pSalesCount={pSalesCount}
            setPSalesCount={setPSalesCount}
            pImages={pImages}
            setPImages={setPImages}
            pPrimaryImage={pPrimaryImage}
            setPPrimaryImage={setPPrimaryImage}
            newImageUrl={newImageUrl}
            setNewImageUrl={setNewImageUrl}
            pVideoUrl={pVideoUrl}
            setPVideoUrl={setPVideoUrl}
            pHasVariants={pHasVariants}
            setPHasVariants={setPHasVariants}
            pAvailableColors={pAvailableColors}
            setPAvailableColors={setPAvailableColors}
            pAvailableSizes={pAvailableSizes}
            setPAvailableSizes={setPAvailableSizes}
            pNewColor={pNewColor}
            setPNewColor={setPNewColor}
            pNewSize={pNewSize}
            setPNewSize={setPNewSize}
            pVariants={pVariants}
            setPVariants={setPVariants}
            pIsNewArrival={pIsNewArrival}
            setPIsNewArrival={setPIsNewArrival}
            pIsTopSelling={pIsTopSelling}
            setPIsTopSelling={setPIsTopSelling}
            pIsJustForYou={pIsJustForYou}
            setPIsJustForYou={setPIsJustForYou}
            pMetaTitle={pMetaTitle}
            setPMetaTitle={setPMetaTitle}
            pMetaDescription={pMetaDescription}
            setPMetaDescription={setPMetaDescription}
            pMetaKeywords={pMetaKeywords}
            setPMetaKeywords={setPMetaKeywords}
            pOption1LabelBn={pOption1LabelBn}
            setPOption1LabelBn={setPOption1LabelBn}
            pOption1LabelEn={pOption1LabelEn}
            setPOption1LabelEn={setPOption1LabelEn}
            pOption2LabelBn={pOption2LabelBn}
            setPOption2LabelBn={setPOption2LabelBn}
            pOption2LabelEn={pOption2LabelEn}
            setPOption2LabelEn={setPOption2LabelEn}
            pTotalSeen={pTotalSeen}
            setPTotalSeen={setPTotalSeen}
            pTodaySeen={pTodaySeen}
            setPTodaySeen={setPTodaySeen}
            pShowSeenStats={pShowSeenStats}
            setPShowSeenStats={setPShowSeenStats}
            pProductType={pProductType}
            setPProductType={(nextType: 'simple' | 'bundle') => {
              setPProductType(nextType);
              if (nextType === 'bundle' && !editingProduct) {
                setPHasVariants(false);
              }
            }}
            pBundleConfig={pBundleConfig}
            setPBundleConfig={setPBundleConfig}
            pBulkDiscountConfig={pBulkDiscountConfig}
            setPBulkDiscountConfig={setPBulkDiscountConfig}
            pCustomizationConfig={pCustomizationConfig}
            setPCustomizationConfig={setPCustomizationConfig}
            allProducts={activeProducts}
            isBundleSystemEnabled={storeSettings?.isBundleEnabled !== false}
            isBulkSystemEnabled={storeSettings?.isBulkSavingsEnabled !== false}
            isCustomizationSystemEnabled={storeSettings?.isCustomizationEnabled !== false}
          />

          <AdminCategoryModal
            isOpen={isCategoryModalOpen}
            onClose={() => setIsCategoryModalOpen(false)}
            onSave={handleSaveCategory}
            editingCategory={editingCategory}
            cNameBn={cNameBn}
            setCNameBn={setCNameBn}
            cNameEn={cNameEn}
            setCNameEn={setCNameEn}
            cSlug={cSlug}
            setCSlug={setCSlug}
            cIcon={cIcon}
            setCIcon={setCIcon}
            t={t}
          />

          <AdminGatewayModal
            isOpen={isAddingGateway}
            onClose={() => {
              setIsAddingGateway(false);
              setEditingGateway(null);
            }}
            onSave={handleSaveGateway}
            editingGateway={editingGateway}
            gwCode={gwCode}
            setGwCode={setGwCode}
            gwNameBn={gwNameBn}
            setGwNameBn={setGwNameBn}
            gwNameEn={gwNameEn}
            setGwNameEn={setGwNameEn}
            gwType={gwType}
            setGwType={setGwType}
            gwIsActive={gwIsActive}
            setGwIsActive={setGwIsActive}
            gwIsSandbox={gwIsSandbox}
            setGwIsSandbox={setGwIsSandbox}
            gwMerchantNumber={gwMerchantNumber}
            setGwMerchantNumber={setGwMerchantNumber}
            gwStoreId={gwStoreId}
            setGwStoreId={setGwStoreId}
            gwPublicKey={gwPublicKey}
            setGwPublicKey={setGwPublicKey}
            gwPrivateKey={gwPrivateKey}
            setGwPrivateKey={setGwPrivateKey}
            gwInstructionsBn={gwInstructionsBn}
            setGwInstructionsBn={setGwInstructionsBn}
            gwInstructionsEn={gwInstructionsEn}
            setGwInstructionsEn={setGwInstructionsEn}
            gwChargePercent={gwChargePercent}
            setGwChargePercent={setGwChargePercent}
            t={t}
          />

          <AdminSectionModal
            isOpen={isAddSectionModalOpen}
            onClose={() => {
              setIsAddSectionModalOpen(false);
              setEditingSection(null);
            }}
            onSave={handleSaveSection}
            editingSection={editingSection}
            categories={categories}
            lang={lang}
            t={t}
            secTitleBn={newSecTitleBn}
            setSecTitleBn={setNewSecTitleBn}
            secTitleEn={newSecTitleEn}
            setSecTitleEn={setNewSecTitleEn}
            secSubtitleBn={newSecSubtitleBn}
            setSecSubtitleBn={setNewSecSubtitleBn}
            secSubtitleEn={newSecSubtitleEn}
            setSecSubtitleEn={setNewSecSubtitleEn}
            secType={newSecType}
            setSecType={setNewSecType}
            secCategory={newSecCategory}
            setSecCategory={setNewSecCategory}
            secShowSubtitle={newSecShowSubtitle}
            setSecShowSubtitle={setNewSecShowSubtitle}
            secShowProducts={newSecShowProducts}
            setSecShowProducts={setNewSecShowProducts}
            secColumns={newSecColumns}
            setSecColumns={setNewSecColumns}
            secLimit={newSecLimit}
            setSecLimit={setNewSecLimit}
            secDisplayMode={newSecDisplayMode}
            setSecDisplayMode={setNewSecDisplayMode}
            secShowViewAll={newSecShowViewAll}
            setSecShowViewAll={setNewSecShowViewAll}
          />

          <AdminDistrictModal
            isOpen={isDistrictModalOpen}
            onClose={() => {
              setIsDistrictModalOpen(false);
              setEditingDistrict(null);
            }}
            onSave={handleSaveDistrict}
            editingDistrict={editingDistrict}
            dNameBn={dNameBn}
            setDNameBn={setDNameBn}
            dNameEn={dNameEn}
            setDNameEn={setDNameEn}
            dCharge={dCharge}
            setDCharge={setDCharge}
            dIsActive={dIsActive}
            setDIsActive={setDIsActive}
            t={t}
          />

          {/* Order Customer Customization Preview & Download Modal */}
          {viewingOrderCustomization && (
            <div
              data-testid="order-customization-modal"
              onClick={() => setViewingOrderCustomization(null)}
              className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
            >
              <div
                onClick={e => e.stopPropagation()}
                className="bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-200 dark:border-slate-800 max-h-[88vh] flex flex-col overflow-hidden"
              >
                <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between shrink-0">
                  <div>
                    <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                      <ImageIcon className="w-4 h-4 text-emerald-600" />
                      <span>
                        {t('কাস্টমাইজড ছবি ও নোট', 'Customer Customization Files')} · #{viewingOrderCustomization.orderNumber}
                      </span>
                    </h3>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {viewingOrderCustomization.customerName} ({viewingOrderCustomization.customerPhone})
                    </p>
                  </div>
                  <button
                    type="button"
                    data-testid="close-order-customization-modal"
                    onClick={() => setViewingOrderCustomization(null)}
                    aria-label={t('বন্ধ করুন', 'Close')}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-6 space-y-5 text-xs">
                  {viewingOrderCustomization.items
                    .filter(
                      it =>
                        it.customization &&
                        (it.customization.mainImage ||
                          (it.customization.extraImages && it.customization.extraImages.length > 0) ||
                          it.customization.noteText)
                    )
                    .map((item, idx) => (
                      <div
                        key={`${item.product.id}-${idx}`}
                        className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-3"
                      >
                        <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/70 dark:border-slate-700/70">
                          <span className="font-bold text-sm text-slate-900 dark:text-white">
                            {item.product.name[lang]} × {item.quantity}
                          </span>
                          {(item.selectedColor || item.selectedSize) && (
                            <span className="text-[11px] text-slate-500 font-medium">
                              {[item.selectedColor, item.selectedSize].filter(Boolean).join(' / ')}
                            </span>
                          )}
                        </div>

                        {item.customization?.mainImage && (
                          <div className="space-y-1.5">
                            <span className="font-bold text-slate-700 dark:text-slate-300 block">
                              {t('প্রধান ছবি (Main Image):', 'Main Uploaded Image:')}
                            </span>
                            <div className="flex flex-wrap items-center gap-3">
                              <img
                                src={item.customization.mainImage}
                                alt="Custom Main"
                                className="w-28 h-28 rounded-xl object-cover border border-slate-200 dark:border-slate-700 bg-white"
                              />
                              <a
                                href={item.customization.mainImage}
                                download={`order-${viewingOrderCustomization.orderNumber}-main-${idx + 1}.jpg`}
                                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center gap-1.5 shadow-xs"
                              >
                                <Download className="w-3.5 h-3.5" />
                                <span>{t('ডাউনলোড করুন', 'Download Main Image')}</span>
                              </a>
                            </div>
                          </div>
                        )}

                        {item.customization?.extraImages && item.customization.extraImages.length > 0 && (
                          <div className="space-y-1.5">
                            <span className="font-bold text-slate-700 dark:text-slate-300 block">
                              {t(
                                `অতিরিক্ত ছবি (${item.customization.extraImages.length}টি):`,
                                `Additional Images (${item.customization.extraImages.length}):`
                              )}
                            </span>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                              {item.customization.extraImages.map((imgUrl, eIdx) => (
                                <div
                                  key={eIdx}
                                  className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1.5 space-y-1.5"
                                >
                                  <img
                                    src={imgUrl}
                                    alt={`Custom Extra ${eIdx + 1}`}
                                    className="w-full aspect-square rounded-lg object-cover"
                                  />
                                  <a
                                    href={imgUrl}
                                    download={`order-${viewingOrderCustomization.orderNumber}-extra-${idx + 1}-${eIdx + 1}.jpg`}
                                    className="w-full py-1 px-2 rounded-md bg-slate-100 hover:bg-emerald-600 hover:text-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-[10px] font-bold flex items-center justify-center gap-1 transition-colors"
                                  >
                                    <Download className="w-3 h-3" />
                                    <span>{t(`ছবি #${eIdx + 1}`, `Save #${eIdx + 1}`)}</span>
                                  </a>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {item.customization?.noteText && (
                          <div className="space-y-1">
                            <span className="font-bold text-slate-700 dark:text-slate-300 block">
                              {t('গ্রাহকের টেক্সট / নোট:', 'Customer Custom Note:')}
                            </span>
                            <p
                              data-testid="order-customization-note-text"
                              className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed"
                            >
                              {item.customization.noteText}
                            </p>
                          </div>
                        )}
                      </div>
                    ))}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
