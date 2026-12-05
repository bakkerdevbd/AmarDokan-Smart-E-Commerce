import React, { createContext, useContext, useEffect, useState, useMemo } from 'react';
import {
  Banner,
  BulkDiscountConfig,
  BundleConfig,
  CartBundleSelection,
  CartItem,
  CartItemCustomization,
  Category,
  CouponConfig,
  CourierProviderConfig,
  CourierShipment,
  DeliveryDistrict,
  FaqItem,
  HomepageSectionConfig,
  Language,
  LegalPageConfig,
  LowStockAlert,
  NotificationLog,
  OfferPopupConfig,
  Order,
  PaymentGatewayConfig,
  PaymentMethod,
  Product,
  StoreSettings,
  ThemeConfig,
  UserProfile
} from '../types/ecommerce';
import {
  calculateBundleAvailableStock,
  resolveBulkSavingsTier,
  sanitizeBulkDiscountConfig,
  sanitizeBundleConfig,
} from '../utils/bundlePricing';
import {
  getCustomizationSignature,
  sanitizeCartItemCustomization,
  sanitizeCustomizationConfig,
} from '../utils/customization';
import {
  CouponEvaluationResult,
  normalizeCouponCode,
  pickActiveOfferPopup,
} from '../utils/promotions';
import {
  appleAuthProvider,
  auth,
  facebookAuthProvider,
  googleAuthProvider,
} from '../lib/firebase';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { AppView, resolveViewFromUrl } from '../utils/localization';
import { sortBannersByPosition } from '../utils/heroBanner';
import { filterActiveFaqs, sortFaqItems } from '../utils/contentPages';
import {
  buildCategorySlug,
  dedupeByKey,
  resolveDefaultLanguage,
  resolveDistrictShippingFee,
  sanitizeEntityId,
  sortCategoriesByPosition,
  sortDistrictsByPosition,
  sortPaymentGatewaysByPosition,
  sortProductsByCategoryAndPosition,
} from '../utils/inventory';
import {
  applyThemePaletteToRoot,
  DEFAULT_ELEMENT_COLORS,
  DEFAULT_TYPOGRAPHY,
  mergeThemeElementColors,
  mergeThemeTypography,
} from '../utils/themePalette';
import {
  syncAnalyticsScripts,
  trackAddToCartEvent,
  trackAnalyticsPageView,
  trackPurchaseEvent,
  trackViewProductEvent,
} from '../utils/analytics';

interface StoreContextType {
  // Localization
  lang: Language;
  setLang: (lang: Language) => void;
  t: (bn: string, en: string) => string;

  // Theme & Layout (Stored in DB + Admin Managed)
  theme: ThemeConfig;
  updateTheme: (partial: Partial<ThemeConfig>) => Promise<void>;
  toggleThemeMode: () => Promise<void>;

  // User Auth Profile
  user: UserProfile | null;
  loginWithGoogle: () => Promise<void>;
  loginWithSocial: (provider: 'google' | 'facebook' | 'apple') => Promise<{ success: boolean; error?: string }>;
  loginWithCredentials: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  registerUser: (data: { email: string; password: string; displayName?: string; phone?: string; address?: string; district?: string }) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  isAuthLoading: boolean;
  isAuthModalOpen: boolean;
  setIsAuthModalOpen: (open: boolean) => void;
  authModalMode: 'login' | 'register';
  setAuthModalMode: (mode: 'login' | 'register') => void;

  // Admin User Management
  allUsers: (UserProfile & { ordersCount?: number; totalSpend?: number })[];
  fetchAllUsers: () => Promise<void>;
  updateUserRole: (id: number, role: 'admin' | 'customer') => Promise<void>;
  updateUserStatus: (id: number, status: 'active' | 'blocked') => Promise<void>;
  deleteUser: (id: number) => Promise<void>;

  // Store Settings & Multi-Channel Notification Config
  storeSettings: StoreSettings | null;
  fetchStoreSettings: () => Promise<void>;
  updateStoreSettings: (
    updates: Partial<StoreSettings> & {
      smsApiKey?: string;
      smsApiSecret?: string;
      whatsappApiToken?: string;
      smtpPass?: string;
      clearSmsApiKey?: boolean;
      clearSmsApiSecret?: boolean;
      clearWhatsappApiToken?: boolean;
      clearSmtpPass?: boolean;
    }
  ) => Promise<{ success: boolean; error?: string }>;
  getWhatsAppInvoiceLinks: (order: Order) => Promise<{ customerLink: string | null; adminLinks: Array<{ phone: string; cleanPhone: string; url: string }>; message: string }>;
  notificationLogs: NotificationLog[];
  fetchNotificationLogs: () => Promise<void>;
  lowStockAlerts: LowStockAlert[];
  fetchLowStockAlerts: () => Promise<void>;
  scanLowStockAlerts: () => Promise<void>;
  markLowStockAlertRead: (alertId: number) => Promise<void>;
  markAllLowStockAlertsRead: () => Promise<void>;
  resolveLowStockAlert: (alertId: number) => Promise<void>;
  restockFromLowStockAlert: (
    alertId: number,
    payload: { addQty?: number; newStock?: number }
  ) => Promise<{ success: boolean; error?: string }>;
  sendTestNotification: (payload: {
    channel: 'sms' | 'whatsapp' | 'email';
    recipient: string;
    status?: Order['orderStatus'];
  }) => Promise<{ success: boolean; results?: NotificationLog[]; error?: string }>;
  resendOrderNotifications: (orderId: string) => Promise<{ success: boolean; plan?: any; results?: NotificationLog[]; error?: string }>;

  // Catalog (Stored in PostgreSQL Database)
  products: Product[];
  activeProducts: Product[];
  trashProducts: Product[];
  categories: Category[];
  addProduct: (product: Omit<Product, 'id' | 'createdAt' | 'salesCount'>) => Promise<void>;
  updateProduct: (id: string, updates: Partial<Product>) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  softDeleteProduct: (id: string) => Promise<void>;
  restoreProduct: (id: string) => Promise<void>;
  permanentDeleteProduct: (id: string) => Promise<{ success: boolean; error?: string }>;
  refreshCatalog: () => Promise<void>;

  // Categories CRUD & Sorting
  addCategory: (cat: { name: { bn: string; en: string }; slug?: string; icon?: string }) => Promise<void>;
  updateCategory: (slug: string, updates: Partial<Category>) => Promise<void>;
  deleteCategory: (slug: string) => Promise<void>;
  reorderCategories: (orderedSlugs: string[]) => Promise<void>;
  reorderCategoryProducts: (categorySlug: string, orderedProductIds: string[]) => Promise<void>;

  // Homepage Sections & Grid Layout (Stored in DB + Admin Managed)
  sections: HomepageSectionConfig[];
  updateSection: (id: string, updates: Partial<HomepageSectionConfig>) => Promise<void>;
  reorderSections: (newSections: HomepageSectionConfig[]) => void;
  addSection: (section: Omit<HomepageSectionConfig, 'id'>) => Promise<void>;
  deleteSection: (id: string) => Promise<void>;

  // Dynamic Hero Banners (Stored in DB + Admin Managed)
  banners: Banner[];
  activeBanners: Banner[];
  fetchBanners: () => Promise<void>;
  addBanner: (banner: Partial<Banner>) => Promise<{ success: boolean; error?: string }>;
  updateBanner: (id: number, updates: Partial<Banner>) => Promise<{ success: boolean; error?: string }>;
  deleteBanner: (id: number) => Promise<void>;

  // Cart & Persistent Wishlist (Stored in DB + Synced)
  cart: CartItem[];
  addToCart: (
    product: Product,
    quantity?: number,
    selectedColor?: string,
    selectedSize?: string,
    selectedVariant?: any,
    extras?: {
      bundleSelections?: CartBundleSelection[];
      customUnitPrice?: number;
      appliedBulkTierLabel?: string;
      customization?: CartItemCustomization;
    }
  ) => void;
  updateCartQuantity: (cartIndex: number, quantity: number) => void;
  removeFromCart: (cartIndex: number) => void;
  clearCart: () => void;
  cartTotal: number;
  cartCount: number;

  // Coupons & Discounts
  coupons: CouponConfig[];
  activePublicCoupons: CouponConfig[];
  appliedCoupon: {
    code: string;
    discountAmount: number;
    freeShipping: boolean;
    messageBn?: string;
    messageEn?: string;
  } | null;
  fetchCoupons: () => Promise<void>;
  addCoupon: (data: Partial<CouponConfig>) => Promise<{ success: boolean; coupon?: CouponConfig; error?: string }>;
  updateCoupon: (id: number, updates: Partial<CouponConfig>) => Promise<{ success: boolean; coupon?: CouponConfig; error?: string }>;
  deleteCoupon: (id: number) => Promise<{ success: boolean; error?: string }>;
  applyCouponCode: (
    code: string,
    opts?: { district?: string; paymentMethod?: string; customerPhone?: string; customerEmail?: string }
  ) => Promise<CouponEvaluationResult>;
  removeCoupon: () => void;

  // Offer Popups
  offerPopups: OfferPopupConfig[];
  activeOfferPopup: OfferPopupConfig | null;
  isOfferPopupOpen: boolean;
  setIsOfferPopupOpen: (open: boolean) => void;
  fetchOfferPopups: () => Promise<void>;
  addOfferPopup: (data: Partial<OfferPopupConfig>) => Promise<{ success: boolean; offer?: OfferPopupConfig; error?: string }>;
  updateOfferPopup: (id: number, updates: Partial<OfferPopupConfig>) => Promise<{ success: boolean; offer?: OfferPopupConfig; error?: string }>;
  deleteOfferPopup: (id: number) => Promise<{ success: boolean; error?: string }>;

  wishlist: string[];
  toggleWishlist: (productId: string) => Promise<void>;
  isWishlistLoading: boolean;

  // Orders & Payment (Stored in PostgreSQL Database)
  orders: Order[];
  sessionOrderNumbers: string[];
  createOrder: (orderData: {
    customerName: string;
    customerPhone: string;
    customerEmail: string;
    shippingAddress: string;
    district: string;
    paymentMethod: PaymentMethod;
    transactionId?: string;
    couponCode?: string;
  }) => Promise<Order>;
  updateOrderStatus: (
    orderId: string,
    status: Order['orderStatus'],
    paymentStatus?: Order['paymentStatus']
  ) => Promise<{ notificationResults?: { plan?: any; results?: NotificationLog[] } | null } | void>;

  // Dynamic Payment Gateways (Admin CRUD, Sorting, Active/Deactive Toggle & API Key Settings)
  paymentGateways: PaymentGatewayConfig[];
  activeGateways: PaymentGatewayConfig[];
  fetchPaymentGateways: () => Promise<void>;
  addPaymentGateway: (data: Partial<PaymentGatewayConfig>) => Promise<void>;
  updatePaymentGateway: (id: number, data: Partial<PaymentGatewayConfig>) => Promise<void>;
  deletePaymentGateway: (id: number) => Promise<void>;
  reorderPaymentGateways: (orderedGatewayIds: number[]) => Promise<void>;

  // Delivery Districts CRUD & Sorting
  deliveryDistricts: DeliveryDistrict[];
  activeDistricts: DeliveryDistrict[];
  fetchDistricts: () => Promise<void>;
  addDistrict: (data: { nameBn: string; nameEn: string; deliveryCharge: number; isActive?: boolean }) => Promise<void>;
  updateDistrict: (id: number, updates: Partial<DeliveryDistrict>) => Promise<void>;
  deleteDistrict: (id: number) => Promise<void>;
  reorderDistricts: (orderedDistrictIds: number[]) => Promise<void>;

  // Extensible Courier Management & Steadfast Dispatch (Server-side secrets)
  courierProviders: CourierProviderConfig[];
  courierShipments: CourierShipment[];
  fetchCouriers: () => Promise<void>;
  fetchCourierShipments: () => Promise<void>;
  addCourierProvider: (
    data: Partial<CourierProviderConfig> & { apiKey?: string; apiSecret?: string }
  ) => Promise<{ success: boolean; provider?: CourierProviderConfig; error?: string }>;
  updateCourierProvider: (
    id: number,
    updates: Partial<CourierProviderConfig> & {
      apiKey?: string;
      apiSecret?: string;
      clearApiKey?: boolean;
      clearApiSecret?: boolean;
    }
  ) => Promise<{ success: boolean; provider?: CourierProviderConfig; error?: string }>;
  deleteCourierProvider: (id: number) => Promise<{ success: boolean; error?: string }>;
  checkCourierBalance: (code: string) => Promise<{
    success: boolean;
    configured?: boolean;
    currentBalance?: number;
    error?: string;
  }>;
  dispatchOrderToCourier: (params: {
    courierCode: string;
    orderId: string;
    codAmount?: number;
    note?: string;
  }) => Promise<{
    success: boolean;
    isSimulated?: boolean;
    shipment?: CourierShipment;
    order?: Order;
    error?: string;
  }>;
  bulkDispatchToCourier: (params: {
    courierCode: string;
    orderIds: string[];
    note?: string;
  }) => Promise<{
    success: boolean;
    isSimulated?: boolean;
    count?: number;
    shipments?: CourierShipment[];
    error?: string;
  }>;
  syncCourierShipmentStatus: (shipmentId: number) => Promise<{
    success: boolean;
    isSimulated?: boolean;
    shipment?: CourierShipment;
    message?: string;
    error?: string;
  }>;

  // Dynamic Tokenized Payment Checkout Session
  activePaymentSession: {
    token: string;
    orderNumber: string;
    total: number;
    gateway: any;
    order: Order;
  } | null;
  setActivePaymentSession: (session: any) => void;
  initiatePaymentSession: (orderData: {
    customerName: string;
    customerPhone: string;
    customerEmail: string;
    shippingAddress: string;
    district: string;
    paymentMethod: PaymentMethod;
    couponCode?: string;
  }) => Promise<{ token: string; order: Order; gateway: any }>;
  verifyPaymentSession: (payload: {
    paymentToken: string;
    payerAccount?: string;
    otp?: string;
    pin?: string;
    transactionId?: string;
  }) => Promise<Order>;
  cancelPaymentSession: (paymentToken: string) => Promise<void>;

  // Content Pages (FAQ & Terms & Conditions)
  faqs: FaqItem[];
  activeFaqs: FaqItem[];
  termsPage: LegalPageConfig | null;
  fetchFaqs: () => Promise<void>;
  addFaq: (data: Omit<FaqItem, 'id' | 'createdAt' | 'updatedAt'>) => Promise<{ success: boolean; faq?: FaqItem; error?: string }>;
  updateFaq: (id: number, updates: Partial<FaqItem>) => Promise<{ success: boolean; faq?: FaqItem; error?: string }>;
  deleteFaq: (id: number) => Promise<{ success: boolean; error?: string }>;
  reorderFaqs: (orderedFaqIds: number[]) => Promise<void>;
  fetchTermsPage: () => Promise<void>;
  updateTermsPage: (payload: Omit<LegalPageConfig, 'id' | 'slug' | 'updatedAt'>) => Promise<{ success: boolean; page?: LegalPageConfig; error?: string }>;

  // Print Invoice Modal View (Accessible globally)
  viewingInvoiceOrder: Order | null;
  setViewingInvoiceOrder: (order: Order | null) => void;

  // Active View / Navigation in Preview
  currentView: AppView;
  setCurrentView: (view: AppView) => void;
  selectedProduct: Product | null;
  setSelectedProduct: (product: Product | null) => void;
  lastPlacedOrder: Order | null;

  // Search & Filter
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  selectedCategory: string | null;
  setSelectedCategory: (catId: string | null) => void;
}

const StoreContext = createContext<StoreContextType | undefined>(undefined);

const LOCAL_STORAGE_WISHLIST_KEY = 'amardokan_wishlist_guest';

const DEFAULT_THEME: ThemeConfig = {
  id: 'theme-db-default',
  name: 'Modern Emerald & Slate',
  mode: 'light',
  primaryColor: '#059669',
  accentColor: '#d97706',
  layoutMode: 'container',
  containerMaxWidth: '1440px',
  cardStyle: 'bordered',
  borderRadius: 'rounded-xl',
  typography: DEFAULT_TYPOGRAPHY,
  elementColors: DEFAULT_ELEMENT_COLORS,
};

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<Language>(() => {
    try {
      return resolveDefaultLanguage(localStorage.getItem('amardokan_lang'));
    } catch {
      return 'en';
    }
  });
  const setLang = (nextLang: Language) => {
    setLangState(nextLang);
    try {
      localStorage.setItem('amardokan_lang', nextLang);
    } catch {
      // ignore storage quota errors
    }
  };
  const [theme, setTheme] = useState<ThemeConfig>(DEFAULT_THEME);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const dynamicCategories = useMemo(() => {
    const activeOnly = products.filter(p => !p.isDeleted);
    return sortCategoriesByPosition(categories).map(cat => {
      const count = activeOnly.filter(p => {
        const catId = String(p.category || '').toLowerCase().trim();
        const catSlug = String(cat.slug || '').toLowerCase().trim();
        const catIdStr = String(cat.id || '').toLowerCase().trim();
        return catId === catSlug || catId === catIdStr;
      }).length;
      return {
        ...cat,
        itemCount: count,
      };
    });
  }, [categories, products]);

  const activeProducts = useMemo(
    () => sortProductsByCategoryAndPosition(products.filter(p => !p.isDeleted), dynamicCategories),
    [products, dynamicCategories]
  );
  const trashProducts = useMemo(() => products.filter(p => Boolean(p.isDeleted)), [products]);

  const [banners, setBanners] = useState<Banner[]>([]);
  const activeBanners = useMemo(
    () => sortBannersByPosition(banners.filter(b => b.isActive)),
    [banners]
  );

  const [sections, setSections] = useState<HomepageSectionConfig[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [isWishlistLoading, setIsWishlistLoading] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);
  const [paymentGateways, setPaymentGateways] = useState<PaymentGatewayConfig[]>([]);
  const sortedPaymentGateways = useMemo(
    () => sortPaymentGatewaysByPosition(paymentGateways),
    [paymentGateways]
  );
  const activeGateways = useMemo(
    () => sortedPaymentGateways.filter(gw => gw.isActive),
    [sortedPaymentGateways]
  );
  const [deliveryDistricts, setDeliveryDistricts] = useState<DeliveryDistrict[]>([]);
  const sortedDistricts = useMemo(
    () => sortDistrictsByPosition(deliveryDistricts),
    [deliveryDistricts]
  );
  const activeDistricts = useMemo(
    () => sortedDistricts.filter(d => d.isActive !== false),
    [sortedDistricts]
  );
  const [activePaymentSession, setActivePaymentSession] = useState<{
    token: string;
    orderNumber: string;
    total: number;
    gateway: any;
    order: Order;
  } | null>(null);
  const [viewingInvoiceOrder, setViewingInvoiceOrder] = useState<Order | null>(null);
  const [sessionOrderNumbers, setSessionOrderNumbers] = useState<string[]>(() => {
    try {
      const saved = sessionStorage.getItem('amardokan_session_orders');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const recordSessionOrder = (orderNumber: string) => {
    setSessionOrderNumbers(prev => {
      if (prev.includes(orderNumber)) return prev;
      const next = [orderNumber, ...prev];
      try {
        sessionStorage.setItem('amardokan_session_orders', JSON.stringify(next));
      } catch (e) {}
      return next;
    });
  };

  const getInitialView = (): AppView => {
    if (typeof window !== 'undefined') {
      return resolveViewFromUrl(window.location.hash, window.location.pathname);
    }
    return 'store';
  };

  const [currentView, setCurrentViewState] = useState<AppView>(getInitialView);

  const setCurrentView = (view: AppView) => {
    setCurrentViewState(view);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
      const isCurrentlyOnAdminPath = window.location.pathname === '/admin' || window.location.pathname.startsWith('/admin/');
      if (view === 'admin') {
        try {
          if (!isCurrentlyOnAdminPath) {
            window.history.pushState(null, '', '/admin');
          }
        } catch (e) {
          window.location.hash = 'admin';
        }
      } else if (view === 'store') {
        try {
          if (isCurrentlyOnAdminPath || window.location.hash) {
            window.history.pushState(null, '', '/');
          }
        } catch (e) {
          window.location.hash = '';
        }
      } else {
        const targetHash = `#${view}`;
        if (isCurrentlyOnAdminPath) {
          try {
            window.history.pushState(null, '', `/${targetHash}`);
          } catch (e) {
            window.location.hash = view;
          }
        } else if (window.location.hash !== targetHash) {
          window.location.hash = view;
        }
      }
    }
  };

  // Sync with browser back/forward and hash changes
  useEffect(() => {
    const handleLocationChange = () => {
      const resolved = resolveViewFromUrl(window.location.hash, window.location.pathname);
      setCurrentViewState(resolved);
    };

    window.addEventListener('hashchange', handleLocationChange);
    window.addEventListener('popstate', handleLocationChange);
    return () => {
      window.removeEventListener('hashchange', handleLocationChange);
      window.removeEventListener('popstate', handleLocationChange);
    };
  }, []);

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [lastPlacedOrder, setLastPlacedOrder] = useState<Order | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  // Authentication state
  const [user, setUser] = useState<UserProfile | null>(() => {
    try {
      const saved = localStorage.getItem('amardokan_logged_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register'>('login');

  // Admin User Management State
  const [allUsers, setAllUsers] = useState<(UserProfile & { ordersCount?: number; totalSpend?: number })[]>([]);

  // Store Settings & Multi-Channel Notification State
  const [storeSettings, setStoreSettings] = useState<StoreSettings | null>(null);
  const [notificationLogs, setNotificationLogs] = useState<NotificationLog[]>([]);
  const [lowStockAlerts, setLowStockAlerts] = useState<LowStockAlert[]>([]);
  const [courierProviders, setCourierProviders] = useState<CourierProviderConfig[]>([]);
  const [courierShipments, setCourierShipments] = useState<CourierShipment[]>([]);

  // Content Pages (FAQ & Terms & Conditions) State
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const activeFaqs = useMemo(() => filterActiveFaqs(faqs), [faqs]);
  const [termsPage, setTermsPage] = useState<LegalPageConfig | null>(null);

  // Coupons & Offer Popups State
  const [coupons, setCoupons] = useState<CouponConfig[]>([]);
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountAmount: number;
    freeShipping: boolean;
    messageBn?: string;
    messageEn?: string;
  } | null>(null);
  const [offerPopups, setOfferPopups] = useState<OfferPopupConfig[]>([]);
  const [isOfferPopupOpen, setIsOfferPopupOpen] = useState(false);

  const activePublicCoupons = useMemo(() => {
    if (storeSettings?.isCouponEnabled === false) return [];
    const now = Date.now();
    return coupons.filter(c => {
      if (!c.isActive || !c.isPublic) return false;
      if (c.startsAt && now < new Date(c.startsAt).getTime()) return false;
      if (c.expiresAt && now > new Date(c.expiresAt).getTime()) return false;
      if (c.usageLimit && (c.usedCount || 0) >= c.usageLimit) return false;
      return true;
    });
  }, [coupons, storeSettings?.isCouponEnabled]);

  const activeOfferPopup = useMemo(() => {
    if (storeSettings?.isOfferPopupEnabled === false) return null;
    return pickActiveOfferPopup(offerPopups);
  }, [offerPopups, storeSettings?.isOfferPopupEnabled]);

  // -------------------------------------------------------------------------
  // 1. Initial Load from PostgreSQL Database via REST APIs
  // -------------------------------------------------------------------------
  const fetchAllFromDatabase = async () => {
    try {
      // 1. Fetch Products
      const prodRes = await fetch('/api/products');
      if (prodRes.ok) {
        const prodData = await prodRes.json();
        const rawProducts = Array.isArray(prodData) ? prodData : [];
        const mappedProducts: Product[] = dedupeByKey(
          rawProducts.map((p: any, idx: number) => ({
            id: sanitizeEntityId(p.id) || sanitizeEntityId(p.slug) || `prod-${idx}`,
            slug: p.slug,
            name: { bn: p.nameBn, en: p.nameEn },
            description: { bn: p.descriptionBn, en: p.descriptionEn },
            category: p.categoryId,
            categoryName: { bn: p.categoryNameBn, en: p.categoryNameEn },
            price: p.price,
            compareAtPrice: p.compareAtPrice,
            rating: Number(p.rating),
            reviewCount: p.reviewCount,
            stock: p.stock,
            sku: p.sku,
            badge: p.badgeBn ? { bn: p.badgeBn, en: p.badgeEn || p.badgeBn } : undefined,
            image: p.image,
            images: Array.isArray(p.images) && p.images.length > 0 ? p.images : (p.image ? [p.image] : []),
            videoUrl: p.videoUrl || undefined,
            salesCount: p.salesCount || 0,
            isNewArrival: p.isNewArrival,
            isTopSelling: p.isTopSelling,
            isJustForYou: p.isJustForYou,
            colors: p.colors || undefined,
            sizes: p.sizes || undefined,
            option1Label: {
              bn: p.option1LabelBn || 'কালার',
              en: p.option1LabelEn || 'Color',
            },
            option2Label: {
              bn: p.option2LabelBn || 'সাইজ',
              en: p.option2LabelEn || 'Size',
            },
            totalSeen: Number(p.totalSeen ?? 0),
            todaySeen: Number(p.todaySeen ?? 0),
            showSeenStats: p.showSeenStats !== false,
            variants: p.variants || undefined,
            hasVariants: Boolean(p.variants && p.variants.length > 0),
            productType: p.productType === 'bundle' ? 'bundle' : 'simple',
            bundleConfig: sanitizeBundleConfig(p.bundleConfig) || undefined,
            bulkDiscountConfig: sanitizeBulkDiscountConfig(p.bulkDiscountConfig) || undefined,
            customizationConfig: sanitizeCustomizationConfig(p.customizationConfig) || undefined,
            isDeleted: Boolean(p.isDeleted || p.is_deleted),
            metaTitle: p.metaTitle,
            metaDescription: p.metaDescription,
            metaKeywords: p.metaKeywords,
            position: Number(p.position ?? 0),
            createdAt: p.createdAt,
          })),
          p => p.id
        );
        setProducts(mappedProducts);
      }

      // 2. Fetch Categories
      const catRes = await fetch('/api/categories');
      if (catRes.ok) {
        const catData = await catRes.json();
        const rawCats = Array.isArray(catData) ? catData : [];
        const mappedCategories: Category[] = dedupeByKey(
          rawCats.map((c: any, idx: number) => {
            const safeSlug = sanitizeEntityId(c.slug) || sanitizeEntityId(c.id) || `cat-${idx}`;
            return {
              id: safeSlug,
              slug: safeSlug,
              name: { bn: c.nameBn, en: c.nameEn },
              itemCount: c.itemCount,
              icon: c.icon,
              position: Number(c.position ?? 0),
            };
          }),
          c => c.slug
        );
        setCategories(mappedCategories);
      }

      // 3. Fetch Homepage Sections & Grids
      const secRes = await fetch('/api/homepage/sections');
      if (secRes.ok) {
        const secData = await secRes.json();
        const rawSections = Array.isArray(secData) ? secData : [];
        const mappedSections: HomepageSectionConfig[] = dedupeByKey(
          rawSections.map((s: any, idx: number) => ({
            id: sanitizeEntityId(s.id) || sanitizeEntityId(s.sectionKey) || `sec-${idx}`,
            type: s.type,
            title: { bn: s.titleBn, en: s.titleEn },
            subtitle: s.subtitleBn ? { bn: s.subtitleBn, en: s.subtitleEn || s.subtitleBn } : undefined,
            showSubtitle: s.showSubtitle !== false,
            showProducts: s.showProducts !== false,
            categoryId: s.categoryId || undefined,
            enabled: s.enabled,
            displayMode: s.displayMode as any,
            columns: s.columns as any,
            limit: s.limitCount,
            showViewAll: s.showViewAll,
            position: s.position,
          })),
          s => s.id
        );
        setSections(mappedSections);
      }

      // 4. Fetch Theme Settings
      const themeRes = await fetch('/api/theme');
      if (themeRes.ok) {
        const themeData = await themeRes.json();
        if (themeData) {
          setTheme({
            id: String(themeData.id),
            name: themeData.themeName,
            mode: themeData.mode as any,
            primaryColor: themeData.primaryColor,
            accentColor: themeData.accentColor,
            layoutMode: themeData.layoutMode as any,
            containerMaxWidth: themeData.containerMaxWidth as any,
            cardStyle: themeData.cardStyle as any,
            borderRadius: themeData.borderRadius as any,
            typography: mergeThemeTypography(themeData.typography),
            elementColors: mergeThemeElementColors(themeData.elementColors),
          });
        }
      }

      // 5. Fetch Orders
      const orderRes = await fetch('/api/orders');
      if (orderRes.ok) {
        const orderData = await orderRes.json();
        const rawOrders = Array.isArray(orderData) ? orderData : [];
        const mappedOrders: Order[] = dedupeByKey(
          rawOrders.map((o: any, idx: number) => ({
            id: sanitizeEntityId(o.id) || sanitizeEntityId(o.orderNumber) || `ord-${idx}`,
            orderNumber: o.orderNumber,
            customerName: o.customerName,
            customerPhone: o.customerPhone,
            customerEmail: o.customerEmail,
            shippingAddress: o.shippingAddress,
            district: o.district,
            items: o.items,
            subtotal: o.subtotal,
            shippingFee: o.shippingFee,
            discount: o.discount,
            couponCode: o.couponCode || undefined,
            total: o.total,
            paymentMethod: o.paymentMethod,
            paymentStatus: o.paymentStatus,
            orderStatus: o.orderStatus,
            transactionId: o.transactionId,
            courierCode: o.courierCode || undefined,
            courierName: o.courierName || undefined,
            courierTrackingCode: o.courierTrackingCode || undefined,
            courierConsignmentId: o.courierConsignmentId || undefined,
            courierStatus: o.courierStatus || undefined,
            createdAt: o.createdAt,
          })),
          o => o.id || o.orderNumber
        );
        setOrders(mappedOrders);
      }

      // 6. Fetch Payment Gateways (sorted by admin position)
      const gwRes = await fetch('/api/payment-gateways');
      if (gwRes.ok) {
        const gwData = await gwRes.json();
        setPaymentGateways(
          sortPaymentGatewaysByPosition(
            dedupeByKey(Array.isArray(gwData) ? gwData : [], (g: any) => g?.id ?? g?.code)
          )
        );
      }

      // 6.2 Fetch Delivery Districts
      const distRes = await fetch('/api/districts');
      if (distRes.ok) {
        const distData = await distRes.json();
        setDeliveryDistricts(
          sortDistrictsByPosition(
            dedupeByKey(Array.isArray(distData) ? distData : [], (d: any) => d?.id ?? d?.nameEn)
          )
        );
      }

      // 7. Fetch Hero Banners
      const bannerRes = await fetch('/api/banners');
      if (bannerRes.ok) {
        const bannerData = await bannerRes.json();
        setBanners(
          sortBannersByPosition(
            dedupeByKey(Array.isArray(bannerData) ? bannerData : [], (b: any) => b?.id)
          )
        );
      }

      // 8. Fetch Store Settings & Notification Config
      const settingsRes = await fetch('/api/settings');
      if (settingsRes.ok) {
        const settingsData = await settingsRes.json();
        setStoreSettings(settingsData);
      }

      // 8.1 Fetch Notification Logs
      const logsRes = await fetch('/api/notifications/logs');
      if (logsRes.ok) {
        const logsData = await logsRes.json();
        setNotificationLogs(
          dedupeByKey(Array.isArray(logsData) ? logsData : [], (l: any) => l?.id)
        );
      }

      // 8.2 Fetch Automated Low-Stock Alerts
      const lowStockRes = await fetch('/api/low-stock-alerts');
      if (lowStockRes.ok) {
        const lsData = await lowStockRes.json();
        setLowStockAlerts(
          dedupeByKey(Array.isArray(lsData?.alerts) ? lsData.alerts : [], (a: any) => a?.id)
        );
      }

      // 9. Fetch Users
      const usersRes = await fetch('/api/users');
      if (usersRes.ok) {
        const usersData = await usersRes.json();
        setAllUsers(
          dedupeByKey(Array.isArray(usersData) ? usersData : [], (u: any) => u?.id ?? u?.uid ?? u?.email)
        );
      }

      // 10. Fetch Extensible Courier Providers & Shipments
      const couriersRes = await fetch('/api/couriers');
      if (couriersRes.ok) {
        const cData = await couriersRes.json();
        setCourierProviders(
          dedupeByKey(Array.isArray(cData) ? cData : [], (c: any) => c?.id ?? c?.code)
        );
      }

      const shipmentsRes = await fetch('/api/couriers/shipments');
      if (shipmentsRes.ok) {
        const sData = await shipmentsRes.json();
        setCourierShipments(
          dedupeByKey(Array.isArray(sData) ? sData : [], (s: any) => s?.id ?? s?.trackingCode)
        );
      }

      // 11. Fetch FAQ items & Terms & Conditions
      const faqsRes = await fetch('/api/faqs');
      if (faqsRes.ok) {
        const fData = await faqsRes.json();
        setFaqs(
          sortFaqItems(dedupeByKey(Array.isArray(fData) ? fData : [], (f: any) => f?.id))
        );
      }

      const termsRes = await fetch('/api/legal-pages/terms');
      if (termsRes.ok) {
        const tData = await termsRes.json();
        setTermsPage(tData || null);
      }

      // 12. Fetch Coupons & Offer Popups
      const couponsRes = await fetch('/api/coupons');
      if (couponsRes.ok) {
        const cpData = await couponsRes.json();
        setCoupons(dedupeByKey(Array.isArray(cpData) ? cpData : [], (c: any) => c?.id ?? c?.code));
      }

      const offersRes = await fetch('/api/offers');
      if (offersRes.ok) {
        const ofData = await offersRes.json();
        setOfferPopups(dedupeByKey(Array.isArray(ofData) ? ofData : [], (o: any) => o?.id));
      }
    } catch (err) {
      console.error('Error loading data from PostgreSQL backend:', err);
    }
  };

  useEffect(() => {
    fetchAllFromDatabase();
  }, []);

  // -------------------------------------------------------------------------
  // 2. Authentication and Persistent Wishlist
  // -------------------------------------------------------------------------
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        const isAdmin = firebaseUser.email === 'admin@amardokan.com' || firebaseUser.email === 'bakker.dev@gmail.com';
        const profile: UserProfile = {
          uid: firebaseUser.uid,
          email: firebaseUser.email || 'customer@example.com',
          displayName: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Customer',
          photoURL: firebaseUser.photoURL || undefined,
          role: isAdmin ? 'admin' : 'customer',
        };
        setUser(profile);
        try {
          localStorage.setItem('amardokan_logged_user', JSON.stringify(profile));
        } catch (e) {}
      }
      setIsAuthLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Fetch persistent wishlist from server
  useEffect(() => {
    const fetchWishlist = async () => {
      setIsWishlistLoading(true);
      try {
        if (user?.uid) {
          const res = await fetch(`/api/wishlist?userId=${encodeURIComponent(user.uid)}`);
          if (res.ok) {
            const data: string[] = await res.json();
            setWishlist(data);
          } else {
            loadLocalWishlist();
          }
        } else {
          loadLocalWishlist();
        }
      } catch (err) {
        loadLocalWishlist();
      } finally {
        setIsWishlistLoading(false);
      }
    };

    const loadLocalWishlist = () => {
      try {
        const stored = localStorage.getItem(LOCAL_STORAGE_WISHLIST_KEY);
        if (stored) {
          setWishlist(JSON.parse(stored));
        }
      } catch (e) {}
    };

    fetchWishlist();
  }, [user?.uid]);

  // Sync dark class and custom primary/accent CSS palette on document element
  useEffect(() => {
    if (theme.mode === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme.mode]);

  useEffect(() => {
    applyThemePaletteToRoot(theme.primaryColor, theme.accentColor, theme);
  }, [theme]);

  // Sync Dynamic Store Branding, Favicon, Title, and SEO meta tags
  useEffect(() => {
    if (typeof document === 'undefined') return;

    const brandName = (lang === 'bn' ? storeSettings?.storeNameBn : storeSettings?.storeNameEn) || 'AmarDokan';
    const brandSlogan = (lang === 'bn' ? storeSettings?.storeSloganBn : storeSettings?.storeSloganEn) || (lang === 'bn' ? 'নেক্সট-জেন ই-কমার্স' : 'Next-Gen E-Commerce');

    // Favicon
    if (storeSettings?.faviconUrl) {
      let link: HTMLLinkElement | null = document.querySelector("link[rel*='icon']");
      if (!link) {
        link = document.createElement('link');
        link.type = 'image/x-icon';
        link.rel = 'shortcut icon';
        document.getElementsByTagName('head')[0].appendChild(link);
      }
      link.href = storeSettings.faviconUrl;
    }

    // Do not overwrite product-specific SEO when viewing product details
    if (currentView === 'product-detail' && selectedProduct) return;

    const seoTitle = currentView === 'admin'
      ? `${brandName} - ${lang === 'bn' ? 'অ্যাডমিন প্যানেল' : 'Admin Panel'}`
      : (lang === 'bn' ? storeSettings?.metaTitleBn : storeSettings?.metaTitleEn) || `${brandName} - ${brandSlogan}`;
    document.title = seoTitle;

    const seoDesc = (lang === 'bn' ? storeSettings?.metaDescriptionBn : storeSettings?.metaDescriptionEn) || brandSlogan;
    if (seoDesc) {
      let metaDesc = document.querySelector('meta[name="description"]');
      if (!metaDesc) {
        metaDesc = document.createElement('meta');
        metaDesc.setAttribute('name', 'description');
        document.head.appendChild(metaDesc);
      }
      metaDesc.setAttribute('content', seoDesc);

      let ogDesc = document.querySelector('meta[property="og:description"]');
      if (ogDesc) ogDesc.setAttribute('content', seoDesc);
    }

    let ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) ogTitle.setAttribute('content', seoTitle);

    if (storeSettings?.metaKeywords) {
      let metaKw = document.querySelector('meta[name="keywords"]');
      if (!metaKw) {
        metaKw = document.createElement('meta');
        metaKw.setAttribute('name', 'keywords');
        document.head.appendChild(metaKw);
      }
      metaKw.setAttribute('content', storeSettings.metaKeywords);
    }
  }, [storeSettings, lang, currentView, selectedProduct]);

  // Sync Google Analytics (GA4) & Facebook Pixel tags dynamically on storefront views
  useEffect(() => {
    syncAnalyticsScripts(currentView === 'admin' ? null : storeSettings);
  }, [storeSettings, currentView]);

  // Fire page / product view analytics events when enabled in Admin
  useEffect(() => {
    if (currentView === 'admin' || !storeSettings) return;
    if (currentView === 'product-detail' && selectedProduct) {
      trackViewProductEvent(storeSettings, selectedProduct);
    } else {
      trackAnalyticsPageView(storeSettings, window.location.pathname + window.location.hash, document.title);
    }
  }, [currentView, selectedProduct?.id, storeSettings?.isGoogleAnalyticsEnabled, storeSettings?.googleAnalyticsId, storeSettings?.isFacebookPixelEnabled, storeSettings?.facebookPixelId]);

  const t = (bn: string, en: string) => (lang === 'bn' ? bn : en);

  // -------------------------------------------------------------------------
  // 3. Theme & Layout Management (Persisted in DB)
  // -------------------------------------------------------------------------
  const updateTheme = async (partial: Partial<ThemeConfig>) => {
    const updatedTheme: ThemeConfig = {
      ...theme,
      ...partial,
      typography: partial.typography
        ? mergeThemeTypography(partial.typography)
        : mergeThemeTypography(theme.typography),
      elementColors: partial.elementColors
        ? mergeThemeElementColors(partial.elementColors)
        : mergeThemeElementColors(theme.elementColors),
    };
    setTheme(updatedTheme);

    try {
      await fetch('/api/theme', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          themeName: updatedTheme.name,
          mode: updatedTheme.mode,
          primaryColor: updatedTheme.primaryColor,
          accentColor: updatedTheme.accentColor,
          layoutMode: updatedTheme.layoutMode,
          containerMaxWidth: updatedTheme.containerMaxWidth,
          cardStyle: updatedTheme.cardStyle,
          borderRadius: updatedTheme.borderRadius,
          typography: updatedTheme.typography,
          elementColors: updatedTheme.elementColors,
        }),
      });
    } catch (err) {
      console.error('Failed to update theme in database:', err);
    }
  };

  const toggleThemeMode = async () => {
    const newMode = theme.mode === 'dark' ? 'light' : 'dark';
    await updateTheme({ mode: newMode });
  };

  const loginWithSocial = async (
    provider: 'google' | 'facebook' | 'apple'
  ): Promise<{ success: boolean; error?: string }> => {
    const providerObj =
      provider === 'facebook'
        ? facebookAuthProvider
        : provider === 'apple'
        ? appleAuthProvider
        : googleAuthProvider;

    try {
      setIsAuthLoading(true);
      const res = await signInWithPopup(auth, providerObj);
      if (res.user) {
        let profile: UserProfile = {
          uid: res.user.uid,
          email: res.user.email || `${provider}.customer@example.com`,
          displayName: res.user.displayName || 'Customer',
          photoURL: res.user.photoURL || undefined,
          authProvider: provider,
          role:
            res.user.email === 'admin@amardokan.com' || res.user.email === 'bakker.dev@gmail.com'
              ? 'admin'
              : 'customer',
        };
        try {
          const syncRes = await fetch('/api/auth/sync-social', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              uid: res.user.uid,
              email: res.user.email,
              displayName: res.user.displayName,
              photoURL: res.user.photoURL,
              provider,
            }),
          });
          if (syncRes.ok) {
            const data = await syncRes.json();
            if (data.user) {
              profile = { ...profile, ...data.user };
            }
          }
        } catch (e) {
          console.warn('Social auth sync error:', e);
        }
        setUser(profile);
        localStorage.setItem('amardokan_logged_user', JSON.stringify(profile));
        setIsAuthModalOpen(false);
        fetchAllUsers();
        return { success: true };
      }
      return {
        success: false,
        error: lang === 'bn' ? 'সোশ্যাল সাইন-ইন সম্পন্ন হয়নি।' : 'Social sign-in did not complete.',
      };
    } catch (err: any) {
      const code = String(err?.code || '');
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return {
          success: false,
          error: lang === 'bn' ? 'সাইন-ইন বাতিল করা হয়েছে।' : 'Sign-in popup was closed.',
        };
      }
      console.warn(`Firebase ${provider} popup signin fallback:`, err);
      const fallbackLabels: Record<'google' | 'facebook' | 'apple', { name: string; email: string }> = {
        google: { name: 'Google Customer', email: 'google.customer@amardokan.com' },
        facebook: { name: 'Facebook Customer', email: 'facebook.customer@amardokan.com' },
        apple: { name: 'Apple Customer', email: 'apple.customer@amardokan.com' },
      };
      const fb = fallbackLabels[provider];
      let demoProfile: UserProfile = {
        uid: `usr_${provider}_${Math.floor(1000 + Math.random() * 9000)}`,
        email: fb.email,
        displayName: fb.name,
        role: 'customer',
        authProvider: provider,
      };
      try {
        const syncRes = await fetch('/api/auth/sync-social', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            uid: demoProfile.uid,
            email: demoProfile.email,
            displayName: demoProfile.displayName,
            provider,
          }),
        });
        if (syncRes.ok) {
          const data = await syncRes.json();
          if (data.user) demoProfile = { ...demoProfile, ...data.user };
        }
      } catch {}
      setUser(demoProfile);
      localStorage.setItem('amardokan_logged_user', JSON.stringify(demoProfile));
      setIsAuthModalOpen(false);
      fetchAllUsers();
      return { success: true };
    } finally {
      setIsAuthLoading(false);
    }
  };

  const loginWithGoogle = async () => {
    await loginWithSocial('google');
  };

  const loginWithCredentials = async (email: string, password: string): Promise<{ success: boolean; error?: string }> => {
    try {
      setIsAuthLoading(true);
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        return { success: false, error: data.error || 'লগইন ব্যর্থ হয়েছে।' };
      }
      setUser(data.user);
      localStorage.setItem('amardokan_logged_user', JSON.stringify(data.user));
      setIsAuthModalOpen(false);
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message || 'সার্ভার সমস্যা। আবার চেষ্টা করুন।' };
    } finally {
      setIsAuthLoading(false);
    }
  };

  const registerUser = async (data: { email: string; password: string; displayName?: string; phone?: string; address?: string; district?: string }): Promise<{ success: boolean; error?: string }> => {
    try {
      setIsAuthLoading(true);
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const result = await res.json();
      if (!res.ok || !result.success) {
        return { success: false, error: result.error || 'রেজিস্ট্রেশন ব্যর্থ হয়েছে।' };
      }
      setUser(result.user);
      localStorage.setItem('amardokan_logged_user', JSON.stringify(result.user));
      setIsAuthModalOpen(false);
      fetchAllUsers();
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message || 'সার্ভার সমস্যা। আবার চেষ্টা করুন।' };
    } finally {
      setIsAuthLoading(false);
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
    } catch (e) {}
    setUser(null);
    localStorage.removeItem('amardokan_logged_user');
    try {
      const stored = localStorage.getItem(LOCAL_STORAGE_WISHLIST_KEY);
      setWishlist(stored ? JSON.parse(stored) : []);
    } catch (e) {
      setWishlist([]);
    }
  };

  // User Management
  const fetchAllUsers = async () => {
    try {
      const res = await fetch('/api/users');
      if (res.ok) {
        const data = await res.json();
        setAllUsers(
          dedupeByKey(Array.isArray(data) ? data : [], (u: any) => u?.id ?? u?.uid ?? u?.email)
        );
      }
    } catch (err) {
      console.error('Failed to fetch users:', err);
    }
  };

  const updateUserRole = async (id: number, role: 'admin' | 'customer') => {
    setAllUsers(prev => prev.map(u => u.id === id ? { ...u, role } : u));
    if (user && user.id === id) {
      const updated = { ...user, role };
      setUser(updated);
      localStorage.setItem('amardokan_logged_user', JSON.stringify(updated));
    }
    try {
      await fetch(`/api/users/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role }),
      });
    } catch (err) {
      console.error('Failed to update user role:', err);
    }
  };

  const updateUserStatus = async (id: number, status: 'active' | 'blocked') => {
    setAllUsers(prev => prev.map(u => u.id === id ? { ...u, status } : u));
    try {
      await fetch(`/api/users/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
    } catch (err) {
      console.error('Failed to update user status:', err);
    }
  };

  const deleteUser = async (id: number) => {
    setAllUsers(prev => prev.filter(u => u.id !== id));
    try {
      await fetch(`/api/users/${id}`, { method: 'DELETE' });
    } catch (err) {
      console.error('Failed to delete user:', err);
    }
  };

  // Store Settings & Multi-Channel Notification Helpers
  const fetchStoreSettings = async () => {
    try {
      const res = await fetch('/api/settings');
      if (res.ok) {
        const data = await res.json();
        setStoreSettings(data);
      }
    } catch (err) {
      console.error('Failed to fetch store settings:', err);
    }
  };

  const fetchNotificationLogs = async () => {
    try {
      const res = await fetch('/api/notifications/logs');
      if (res.ok) {
        const data = await res.json();
        setNotificationLogs(
          dedupeByKey(Array.isArray(data) ? data : [], (l: any) => l?.id)
        );
      }
    } catch (err) {
      console.error('Failed to fetch notification logs:', err);
    }
  };

  const fetchLowStockAlerts = async () => {
    try {
      const res = await fetch('/api/low-stock-alerts');
      if (res.ok) {
        const data = await res.json();
        setLowStockAlerts(
          dedupeByKey(Array.isArray(data?.alerts) ? data.alerts : [], (a: any) => a?.id)
        );
      }
    } catch (err) {
      console.error('Failed to fetch low-stock alerts:', err);
    }
  };

  const scanLowStockAlerts = async () => {
    try {
      const [res, prodRes] = await Promise.all([
        fetch('/api/low-stock-alerts/scan', { method: 'POST' }),
        fetch('/api/products'),
      ]);
      if (res.ok) {
        const data = await res.json();
        setLowStockAlerts(
          dedupeByKey(Array.isArray(data?.alerts) ? data.alerts : [], (a: any) => a?.id)
        );
      }
      if (prodRes.ok) {
        const freshProds = await prodRes.json();
        if (Array.isArray(freshProds)) {
          const stockMap = new Map<string, number>();
          freshProds.forEach((p: any) => {
            if (p?.id != null) stockMap.set(String(p.id), Number(p.stock ?? 0));
          });
          setProducts(prev =>
            prev.map(p => (stockMap.has(String(p.id)) ? { ...p, stock: stockMap.get(String(p.id))! } : p))
          );
        }
      }
    } catch (err) {
      console.error('Failed to scan low-stock alerts:', err);
    }
  };

  const markLowStockAlertRead = async (alertId: number) => {
    setLowStockAlerts(prev => prev.map(a => (a.id === alertId ? { ...a, isRead: true } : a)));
    try {
      await fetch(`/api/low-stock-alerts/${alertId}/read`, { method: 'PATCH' });
    } catch (err) {
      console.error('Failed to mark low-stock alert read:', err);
    }
  };

  const markAllLowStockAlertsRead = async () => {
    setLowStockAlerts(prev => prev.map(a => (!a.isResolved ? { ...a, isRead: true } : a)));
    try {
      await fetch('/api/low-stock-alerts/read-all', { method: 'PATCH' });
    } catch (err) {
      console.error('Failed to mark all low-stock alerts read:', err);
    }
  };

  const resolveLowStockAlert = async (alertId: number) => {
    setLowStockAlerts(prev => prev.map(a => (a.id === alertId ? { ...a, isResolved: true, isRead: true } : a)));
    try {
      await fetch(`/api/low-stock-alerts/${alertId}/resolve`, { method: 'PATCH' });
    } catch (err) {
      console.error('Failed to resolve low-stock alert:', err);
    }
  };

  const restockFromLowStockAlert = async (
    alertId: number,
    payload: { addQty?: number; newStock?: number }
  ): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await fetch(`/api/low-stock-alerts/${alertId}/restock`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { success: false, error: data?.error || 'Failed to restock product' };
      }
      await Promise.all([fetchAllFromDatabase(), fetchLowStockAlerts()]);
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Failed to restock product' };
    }
  };

  const updateStoreSettings = async (
    updates: Partial<StoreSettings> & {
      smsApiKey?: string;
      smsApiSecret?: string;
      whatsappApiToken?: string;
      smtpPass?: string;
      clearSmsApiKey?: boolean;
      clearSmsApiSecret?: boolean;
      clearWhatsappApiToken?: boolean;
      clearSmtpPass?: boolean;
    }
  ): Promise<{ success: boolean; error?: string }> => {
    if (storeSettings) {
      const {
        smsApiKey,
        smsApiSecret,
        whatsappApiToken,
        smtpPass,
        clearSmsApiKey,
        clearSmsApiSecret,
        clearWhatsappApiToken,
        clearSmtpPass,
        ...safeLocal
      } = updates;
      setStoreSettings({ ...storeSettings, ...safeLocal });
    }
    try {
      const res = await fetch('/api/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setStoreSettings(data);
        if (updates.lowStockThreshold !== undefined || updates.isLowStockAlertsEnabled !== undefined) {
          await fetchLowStockAlerts();
        }
        return { success: true };
      }
      return { success: false, error: data?.error || 'Failed to update settings' };
    } catch (err: any) {
      console.error('Failed to update store settings:', err);
      return { success: false, error: err?.message || 'Failed to update settings' };
    }
  };

  const sendTestNotification = async (payload: {
    channel: 'sms' | 'whatsapp' | 'email';
    recipient: string;
    status?: Order['orderStatus'];
  }): Promise<{ success: boolean; results?: NotificationLog[]; error?: string }> => {
    try {
      const res = await fetch('/api/notifications/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...payload, lang }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { success: false, error: data?.error || 'Failed to send test notification' };
      }
      await fetchNotificationLogs();
      return { success: true, results: data?.results || [] };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Test notification error' };
    }
  };

  const resendOrderNotifications = async (
    orderId: string
  ): Promise<{ success: boolean; plan?: any; results?: NotificationLog[]; error?: string }> => {
    try {
      const res = await fetch(`/api/orders/${orderId}/notify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lang }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { success: false, error: data?.error || 'Failed to dispatch order notification' };
      }
      await fetchNotificationLogs();
      return { success: true, plan: data?.plan, results: data?.results || [] };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Dispatch error' };
    }
  };

  const getWhatsAppInvoiceLinks = async (order: Order) => {
    try {
      const res = await fetch('/api/orders/whatsapp-links', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderData: order, lang }),
      });
      if (res.ok) {
        return await res.json();
      }
    } catch (err) {
      console.error('Failed to generate WhatsApp invoice links:', err);
    }
    return { customerLink: null, adminLinks: [], message: '' };
  };

  // -------------------------------------------------------------------------
  // 4. Products & Catalog Management (Persisted in DB)
  // -------------------------------------------------------------------------
  const addProduct = async (newProd: Omit<Product, 'id' | 'createdAt' | 'salesCount'> & { salesCount?: number }) => {
    try {
      const dbPayload = {
        slug: newProd.slug,
        nameBn: newProd.name.bn,
        nameEn: newProd.name.en,
        descriptionBn: newProd.description.bn,
        descriptionEn: newProd.description.en,
        categoryId: newProd.category,
        categoryNameBn: newProd.categoryName.bn,
        categoryNameEn: newProd.categoryName.en,
        price: newProd.price,
        compareAtPrice: newProd.compareAtPrice,
        stock: newProd.stock ?? 50,
        rating: String(newProd.rating || 4.8),
        reviewCount: newProd.reviewCount || 0,
        badgeBn: newProd.badge?.bn,
        badgeEn: newProd.badge?.en,
        image: newProd.image,
        images: newProd.images || (newProd.image ? [newProd.image] : []),
        videoUrl: newProd.videoUrl?.trim() || null,
        salesCount: newProd.salesCount || 0,
        isNewArrival: Boolean(newProd.isNewArrival),
        isTopSelling: Boolean(newProd.isTopSelling),
        isJustForYou: Boolean(newProd.isJustForYou),
        colors: newProd.colors || null,
        sizes: newProd.sizes || null,
        option1LabelBn: newProd.option1Label?.bn || 'কালার',
        option1LabelEn: newProd.option1Label?.en || 'Color',
        option2LabelBn: newProd.option2Label?.bn || 'সাইজ',
        option2LabelEn: newProd.option2Label?.en || 'Size',
        totalSeen: Number(newProd.totalSeen ?? 0),
        todaySeen: Number(newProd.todaySeen ?? 0),
        showSeenStats: newProd.showSeenStats !== false,
        variants: newProd.variants || null,
        productType: newProd.productType === 'bundle' ? 'bundle' : 'simple',
        bundleConfig: newProd.bundleConfig || null,
        bulkDiscountConfig: newProd.bulkDiscountConfig || null,
        customizationConfig: newProd.customizationConfig || null,
        metaTitle: newProd.metaTitle || null,
        metaDescription: newProd.metaDescription || null,
        metaKeywords: newProd.metaKeywords || null,
        isDeleted: false,
      };

      const res = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dbPayload),
      });

      if (res.ok) {
        const saved = await res.json();
        const mappedProduct: Product = {
          ...newProd,
          id: sanitizeEntityId(saved?.id) || sanitizeEntityId(saved?.slug) || `prod-${Date.now()}`,
          images: newProd.images || (newProd.image ? [newProd.image] : []),
          videoUrl: saved?.videoUrl || newProd.videoUrl?.trim() || undefined,
          customizationConfig: sanitizeCustomizationConfig(saved?.customizationConfig) || newProd.customizationConfig || undefined,
          isDeleted: false,
          position: Number(saved?.position ?? 0),
          createdAt: saved?.createdAt || new Date().toISOString(),
          salesCount: newProd.salesCount || 0,
        };
        setProducts(prev => dedupeByKey([mappedProduct, ...prev], p => p.id));
        void fetchLowStockAlerts();
      }
    } catch (err) {
      console.error('Failed to create product in database:', err);
    }
  };

  const updateProduct = async (id: string, updates: Partial<Product>) => {
    const normalizedUpdates: Partial<Product> = {
      ...updates,
      ...(updates.videoUrl !== undefined
        ? { videoUrl: updates.videoUrl.trim() || undefined }
        : {}),
    };
    // Optimistic UI update
    setProducts(prev => prev.map(p => (p.id === id ? { ...p, ...normalizedUpdates } : p)));
    if (selectedProduct && selectedProduct.id === id) {
      setSelectedProduct(prev => prev ? { ...prev, ...normalizedUpdates } : null);
    }

    try {
      const dbPayload: any = {};
      if (updates.name) {
        dbPayload.nameBn = updates.name.bn;
        dbPayload.nameEn = updates.name.en;
      }
      if (updates.description) {
        dbPayload.descriptionBn = updates.description.bn;
        dbPayload.descriptionEn = updates.description.en;
      }
      if (updates.category) dbPayload.categoryId = updates.category;
      if (updates.categoryName) {
        dbPayload.categoryNameBn = updates.categoryName.bn;
        dbPayload.categoryNameEn = updates.categoryName.en;
      }
      if (updates.price !== undefined) dbPayload.price = updates.price;
      if (updates.compareAtPrice !== undefined) dbPayload.compareAtPrice = updates.compareAtPrice;
      if (updates.rating !== undefined) dbPayload.rating = String(updates.rating);
      if (updates.reviewCount !== undefined) dbPayload.reviewCount = updates.reviewCount;
      if (updates.salesCount !== undefined) dbPayload.salesCount = updates.salesCount;
      if (updates.stock !== undefined) dbPayload.stock = updates.stock;
      if (updates.image) dbPayload.image = updates.image;
      if (updates.images) dbPayload.images = updates.images;
      if (updates.videoUrl !== undefined) dbPayload.videoUrl = updates.videoUrl.trim() || null;
      if (updates.colors !== undefined) dbPayload.colors = updates.colors;
      if (updates.sizes !== undefined) dbPayload.sizes = updates.sizes;
      if (updates.option1Label !== undefined) {
        dbPayload.option1LabelBn = updates.option1Label.bn || 'কালার';
        dbPayload.option1LabelEn = updates.option1Label.en || 'Color';
      }
      if (updates.option2Label !== undefined) {
        dbPayload.option2LabelBn = updates.option2Label.bn || 'সাইজ';
        dbPayload.option2LabelEn = updates.option2Label.en || 'Size';
      }
      if (updates.totalSeen !== undefined) dbPayload.totalSeen = Number(updates.totalSeen);
      if (updates.todaySeen !== undefined) dbPayload.todaySeen = Number(updates.todaySeen);
      if (updates.showSeenStats !== undefined) dbPayload.showSeenStats = Boolean(updates.showSeenStats);
      if (updates.variants !== undefined) dbPayload.variants = updates.variants;
      if (updates.productType !== undefined) dbPayload.productType = updates.productType === 'bundle' ? 'bundle' : 'simple';
      if (updates.bundleConfig !== undefined) dbPayload.bundleConfig = updates.bundleConfig;
      if (updates.bulkDiscountConfig !== undefined) dbPayload.bulkDiscountConfig = updates.bulkDiscountConfig;
      if (updates.customizationConfig !== undefined) dbPayload.customizationConfig = updates.customizationConfig;
      if (updates.metaTitle !== undefined) dbPayload.metaTitle = updates.metaTitle;
      if (updates.metaDescription !== undefined) dbPayload.metaDescription = updates.metaDescription;
      if (updates.metaKeywords !== undefined) dbPayload.metaKeywords = updates.metaKeywords;
      if (updates.isNewArrival !== undefined) dbPayload.isNewArrival = updates.isNewArrival;
      if (updates.isTopSelling !== undefined) dbPayload.isTopSelling = updates.isTopSelling;
      if (updates.isJustForYou !== undefined) dbPayload.isJustForYou = updates.isJustForYou;

      await fetch(`/api/products/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dbPayload),
      });
      await fetchLowStockAlerts();
    } catch (err) {
      console.error('Failed to update product in database:', err);
    }
  };

  const softDeleteProduct = async (id: string) => {
    setProducts(prev => prev.map(p => p.id === id ? { ...p, isDeleted: true, deletedAt: new Date().toISOString() } : p));
    try {
      await fetch(`/api/products/${id}`, { method: 'DELETE' });
      await fetchLowStockAlerts();
    } catch (err) {
      console.error('Failed to soft delete product from database:', err);
    }
  };

  const deleteProduct = softDeleteProduct;

  const restoreProduct = async (id: string) => {
    setProducts(prev => prev.map(p => p.id === id ? { ...p, isDeleted: false, deletedAt: undefined } : p));
    try {
      await fetch(`/api/products/${id}/restore`, { method: 'POST' });
      await fetchLowStockAlerts();
    } catch (err) {
      console.error('Failed to restore product in database:', err);
    }
  };

  const permanentDeleteProduct = async (id: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await fetch(`/api/products/${id}/permanent`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok || data.error) {
        return { success: false, error: data.message || 'পণ্যটি স্থায়ীভাবে ডিলিট করা যায়নি।' };
      }
      setProducts(prev => prev.filter(p => p.id !== id));
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message || 'ডিলিট করতে সমস্যা হয়েছে।' };
    }
  };

  // Categories CRUD
  const addCategory = async (cat: { name: { bn: string; en: string }; slug?: string; icon?: string }) => {
    try {
      const slug = buildCategorySlug(cat.slug, cat.name.en, cat.name.bn);
      const res = await fetch('/api/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slug,
          nameBn: cat.name.bn,
          nameEn: cat.name.en,
          icon: cat.icon || 'Package',
          itemCount: 0,
        }),
      });
      if (res.ok) {
        const saved = await res.json();
        const safeSlug = sanitizeEntityId(saved?.slug) || slug;
        const newCat: Category = {
          id: safeSlug,
          slug: safeSlug,
          name: { bn: saved?.nameBn || cat.name.bn, en: saved?.nameEn || cat.name.en },
          icon: saved?.icon || cat.icon || 'Package',
          itemCount: Number(saved?.itemCount ?? 0),
        };
        setCategories(prev => dedupeByKey([...prev, newCat], c => c.slug));
      }
    } catch (err) {
      console.error('Failed to add category:', err);
    }
  };

  const updateCategory = async (slug: string, updates: Partial<Category>) => {
    setCategories(prev => prev.map(c => c.slug === slug ? { ...c, ...updates } : c));
    try {
      const payload: any = {};
      if (updates.name) {
        payload.nameBn = updates.name.bn;
        payload.nameEn = updates.name.en;
      }
      if (updates.icon) payload.icon = updates.icon;
      if (updates.slug) payload.slug = updates.slug;

      await fetch(`/api/categories/${slug}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
    } catch (err) {
      console.error('Failed to update category:', err);
    }
  };

  const deleteCategory = async (slug: string) => {
    setCategories(prev => prev.filter(c => c.slug !== slug && c.id !== slug));
    try {
      await fetch(`/api/categories/${slug}`, { method: 'DELETE' });
    } catch (err) {
      console.error('Failed to delete category:', err);
    }
  };

  const reorderCategories = async (orderedSlugs: string[]) => {
    const rankMap = new Map<string, number>();
    orderedSlugs.forEach((slug, idx) => rankMap.set(slug, idx + 1));

    setCategories(prev =>
      sortCategoriesByPosition(
        prev.map(c => ({
          ...c,
          position: rankMap.has(c.slug) ? rankMap.get(c.slug)! : c.position ?? 999,
        }))
      )
    );

    try {
      await fetch('/api/categories/reorder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderedSlugs }),
      });
    } catch (err) {
      console.error('Failed to reorder categories:', err);
    }
  };

  const reorderCategoryProducts = async (categorySlug: string, orderedProductIds: string[]) => {
    const rankMap = new Map<string, number>();
    orderedProductIds.forEach((id, idx) => rankMap.set(String(id), idx + 1));
    const targetCat = String(categorySlug || '').trim().toLowerCase();

    setProducts(prev =>
      prev.map(p => {
        if (String(p.category || '').trim().toLowerCase() === targetCat && rankMap.has(String(p.id))) {
          return {
            ...p,
            position: rankMap.get(String(p.id))!,
          };
        }
        return p;
      })
    );

    try {
      await fetch('/api/products/reorder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ categoryId: categorySlug, orderedProductIds }),
      });
    } catch (err) {
      console.error('Failed to reorder products in category:', err);
    }
  };

  const refreshCatalog = async () => {
    await fetchAllFromDatabase();
  };

  // -------------------------------------------------------------------------
  // 5. Homepage Sections & Grid Columns (Persisted in DB)
  // -------------------------------------------------------------------------
  const updateSection = async (id: string, updates: Partial<HomepageSectionConfig>) => {
    setSections(prev => prev.map(sec => (sec.id === id ? { ...sec, ...updates } : sec)));

    try {
      const dbPayload: any = {};
      if (updates.type !== undefined) dbPayload.type = updates.type;
      if (updates.categoryId !== undefined) dbPayload.categoryId = updates.categoryId || null;
      if (updates.displayMode) dbPayload.displayMode = updates.displayMode;
      if (updates.columns) dbPayload.columns = updates.columns;
      if (updates.enabled !== undefined) dbPayload.enabled = updates.enabled;
      if (updates.showViewAll !== undefined) dbPayload.showViewAll = updates.showViewAll;
      if (updates.showSubtitle !== undefined) dbPayload.showSubtitle = updates.showSubtitle;
      if (updates.showProducts !== undefined) dbPayload.showProducts = updates.showProducts;
      if (updates.limit) dbPayload.limitCount = updates.limit;
      if (updates.position !== undefined) dbPayload.position = updates.position;
      if (updates.title) {
        dbPayload.titleBn = updates.title.bn;
        dbPayload.titleEn = updates.title.en;
      }
      if (updates.subtitle !== undefined) {
        dbPayload.subtitleBn = updates.subtitle?.bn ?? null;
        dbPayload.subtitleEn = updates.subtitle?.en ?? null;
      }

      await fetch(`/api/homepage/sections/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dbPayload),
      });
    } catch (err) {
      console.error('Failed to update homepage section in database:', err);
    }
  };

  const reorderSections = (newSections: HomepageSectionConfig[]) => {
    setSections(newSections);
  };

  const addSection = async (section: Omit<HomepageSectionConfig, 'id'>) => {
    try {
      const dbPayload = {
        sectionKey: `sec-cat-${Date.now()}`,
        type: section.type,
        titleBn: section.title.bn,
        titleEn: section.title.en,
        subtitleBn: section.subtitle?.bn ?? null,
        subtitleEn: section.subtitle?.en ?? null,
        showSubtitle: section.showSubtitle !== false,
        showProducts: section.showProducts !== false,
        categoryId: section.categoryId ?? null,
        enabled: section.enabled,
        displayMode: section.displayMode,
        columns: section.columns,
        limitCount: section.limit,
        showViewAll: section.showViewAll,
        position: section.position,
      };

      const res = await fetch('/api/homepage/sections', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dbPayload),
      });

      if (res.ok) {
        const saved = await res.json();
        const safeId = sanitizeEntityId(saved?.id) || `sec-${Date.now()}`;
        setSections(prev =>
          dedupeByKey(
            [
              ...prev,
              {
                ...section,
                id: safeId,
              },
            ],
            s => s.id
          )
        );
      }
    } catch (err) {
      console.error('Failed to add homepage section to database:', err);
    }
  };

  const deleteSection = async (id: string) => {
    setSections(prev => prev.filter(sec => sec.id !== id));
    try {
      await fetch(`/api/homepage/sections/${id}`, { method: 'DELETE' });
    } catch (err) {
      console.error('Failed to delete section from database:', err);
    }
  };

  // -------------------------------------------------------------------------
  // 6. Cart, Smart Bundles, Bulk Savings & Coupons
  // -------------------------------------------------------------------------
  const addToCart = (
    product: Product,
    quantity = 1,
    selectedColor?: string,
    selectedSize?: string,
    selectedVariant?: any,
    extras?: {
      bundleSelections?: CartBundleSelection[];
      customUnitPrice?: number;
      appliedBulkTierLabel?: string;
      customization?: CartItemCustomization;
    }
  ) => {
    const baseUnitPrice = extras?.customUnitPrice ?? selectedVariant?.price ?? product.price;
    const isBundleProduct =
      product.productType === 'bundle' &&
      storeSettings?.isBundleEnabled !== false &&
      Boolean(product.bundleConfig?.enabled);

    const customBundleMap: Record<string, number> = {};
    if (extras?.bundleSelections) {
      for (const s of extras.bundleSelections) {
        customBundleMap[String(s.productId)] = s.qty;
      }
    }
    const maxStock = isBundleProduct
      ? calculateBundleAvailableStock({
          product,
          catalogProducts: products,
          customQuantities: Object.keys(customBundleMap).length > 0 ? customBundleMap : undefined,
        })
      : Math.max(0, Number(selectedVariant?.stock ?? product.stock ?? 0));

    if (maxStock <= 0) return;

    const bundleKey = extras?.bundleSelections
      ? extras.bundleSelections.map(s => `${s.productId}:${s.qty}`).join('|')
      : '';

    const cleanCustomization = sanitizeCartItemCustomization(
      extras?.customization,
      product.customizationConfig?.maxExtraImages || 10
    );
    const customSignature = getCustomizationSignature(cleanCustomization);

    const isBulkOn = storeSettings?.isBulkSavingsEnabled !== false;
    const addedQty = Math.min(maxStock, Math.max(1, quantity));
    const initBulk = resolveBulkSavingsTier({
      bulkConfig: product.bulkDiscountConfig,
      quantity: addedQty,
      baseUnitPrice,
      isBulkSystemEnabled: isBulkOn,
    });
    const initPrice = initBulk.unitPrice;

    trackAddToCartEvent(storeSettings, product, addedQty, initPrice);

    setCart(prev => {
      const existing = prev.find(item => {
        const itemBundleKey = item.bundleSelections
          ? item.bundleSelections.map(s => `${s.productId}:${s.qty}`).join('|')
          : '';
        return (
          item.product.id === product.id &&
          item.selectedColor === selectedColor &&
          item.selectedSize === selectedSize &&
          itemBundleKey === bundleKey &&
          getCustomizationSignature(item.customization) === customSignature
        );
      });

      if (existing) {
        const nextQty = Math.min(maxStock, existing.quantity + quantity);
        const nextBulk = resolveBulkSavingsTier({
          bulkConfig: product.bulkDiscountConfig,
          quantity: nextQty,
          baseUnitPrice,
          isBulkSystemEnabled: isBulkOn,
        });
        const tierLabel = nextBulk.matchedTier
          ? (lang === 'bn' ? nextBulk.matchedTier.labelBn : nextBulk.matchedTier.labelEn) ||
            (lang === 'bn' ? `${nextBulk.matchedTier.minQty}+ পিস সেভিংস` : `BUY ${nextBulk.matchedTier.minQty}+ Savings`)
          : undefined;
        return prev.map(item => {
          const itemBundleKey = item.bundleSelections
            ? item.bundleSelections.map(s => `${s.productId}:${s.qty}`).join('|')
            : '';
          return item.product.id === product.id &&
            item.selectedColor === selectedColor &&
            item.selectedSize === selectedSize &&
            itemBundleKey === bundleKey &&
            getCustomizationSignature(item.customization) === customSignature
            ? {
                ...item,
                quantity: nextQty,
                unitPrice: nextBulk.unitPrice,
                appliedBulkTierLabel: tierLabel,
              }
            : item;
        });
      }

      const initLabel = initBulk.matchedTier
        ? (lang === 'bn' ? initBulk.matchedTier.labelBn : initBulk.matchedTier.labelEn) ||
          extras?.appliedBulkTierLabel ||
          (lang === 'bn' ? `${initBulk.matchedTier.minQty}+ পিস সেভিংস` : `BUY ${initBulk.matchedTier.minQty}+ Savings`)
        : extras?.appliedBulkTierLabel;

      return [
        ...prev,
        {
          product,
          quantity: addedQty,
          selectedColor,
          selectedSize,
          selectedVariant,
          unitPrice: initPrice,
          ...(extras?.bundleSelections ? { bundleSelections: extras.bundleSelections } : {}),
          ...(initLabel ? { appliedBulkTierLabel: initLabel } : {}),
          ...(cleanCustomization ? { customization: cleanCustomization } : {}),
        },
      ];
    });
  };

  const updateCartQuantity = (cartIndex: number, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(cartIndex);
      return;
    }
    const isBulkOn = storeSettings?.isBulkSavingsEnabled !== false;
    setCart(prev =>
      prev.map((item, idx) => {
        if (idx !== cartIndex) return item;
        const customMap: Record<string, number> = {};
        if (item.bundleSelections) {
          for (const s of item.bundleSelections) customMap[String(s.productId)] = s.qty;
        }
        const maxStock =
          item.product.productType === 'bundle' && storeSettings?.isBundleEnabled !== false
            ? calculateBundleAvailableStock({
                product: item.product,
                catalogProducts: products,
                customQuantities: Object.keys(customMap).length > 0 ? customMap : undefined,
              })
            : Number(item.selectedVariant?.stock ?? item.product.stock ?? 999);
        const clamped = maxStock > 0 ? Math.min(quantity, maxStock) : quantity;

        const basePrice = item.selectedVariant?.price ?? item.product.price;
        const bulkRes = resolveBulkSavingsTier({
          bulkConfig: item.product.bulkDiscountConfig,
          quantity: clamped,
          baseUnitPrice: basePrice,
          isBulkSystemEnabled: isBulkOn,
        });
        const tierLabel = bulkRes.matchedTier
          ? (lang === 'bn' ? bulkRes.matchedTier.labelBn : bulkRes.matchedTier.labelEn) ||
            (lang === 'bn' ? `${bulkRes.matchedTier.minQty}+ পিস সেভিংস` : `BUY ${bulkRes.matchedTier.minQty}+ Savings`)
          : undefined;

        return {
          ...item,
          quantity: clamped,
          unitPrice: item.bundleSelections ? item.unitPrice : bulkRes.unitPrice,
          appliedBulkTierLabel: tierLabel,
        };
      })
    );
  };

  const removeFromCart = (cartIndex: number) => {
    setCart(prev => prev.filter((_, idx) => idx !== cartIndex));
  };

  const clearCart = () => {
    setCart([]);
    setAppliedCoupon(null);
  };

  const cartTotal = cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  // Coupon CRUD & Validation
  const fetchCoupons = async () => {
    try {
      const res = await fetch('/api/coupons');
      if (res.ok) {
        const data = await res.json();
        setCoupons(dedupeByKey(Array.isArray(data) ? data : [], (c: any) => c?.id ?? c?.code));
      }
    } catch (err) {
      console.error('Failed to fetch coupons:', err);
    }
  };

  const addCoupon = async (
    data: Partial<CouponConfig>
  ): Promise<{ success: boolean; coupon?: CouponConfig; error?: string }> => {
    try {
      const res = await fetch('/api/coupons', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { success: false, error: json?.error || 'Failed to add coupon' };
      }
      await fetchCoupons();
      return { success: true, coupon: json };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Failed to add coupon' };
    }
  };

  const updateCoupon = async (
    id: number,
    updates: Partial<CouponConfig>
  ): Promise<{ success: boolean; coupon?: CouponConfig; error?: string }> => {
    try {
      const res = await fetch(`/api/coupons/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { success: false, error: json?.error || 'Failed to update coupon' };
      }
      setCoupons(prev => prev.map(c => (c.id === id ? json : c)));
      return { success: true, coupon: json };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Failed to update coupon' };
    }
  };

  const deleteCoupon = async (id: number): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await fetch(`/api/coupons/${id}`, { method: 'DELETE' });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { success: false, error: json?.error || 'Failed to delete coupon' };
      }
      setCoupons(prev => prev.filter(c => c.id !== id));
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Failed to delete coupon' };
    }
  };

  const applyCouponCode = async (
    code: string,
    opts?: { district?: string; paymentMethod?: string; customerPhone?: string; customerEmail?: string }
  ): Promise<CouponEvaluationResult> => {
    const cleanCode = normalizeCouponCode(code);
    if (!cleanCode) {
      return {
        valid: false,
        code: '',
        discountAmount: 0,
        eligibleSubtotal: 0,
        freeShipping: false,
        messageBn: 'কুপন কোড লিখুন।',
        messageEn: 'Enter a coupon code.',
      };
    }

    try {
      const res = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: cleanCode,
          items: cart,
          district: opts?.district || '',
          paymentMethod: opts?.paymentMethod,
          customerPhone: opts?.customerPhone,
          customerEmail: opts?.customerEmail,
        }),
      });
      const result: CouponEvaluationResult = await res.json();
      if (result.valid) {
        setAppliedCoupon({
          code: result.code,
          discountAmount: result.discountAmount,
          freeShipping: result.freeShipping,
          messageBn: result.messageBn,
          messageEn: result.messageEn,
        });
      } else {
        setAppliedCoupon(null);
      }
      return result;
    } catch (err: any) {
      return {
        valid: false,
        code: cleanCode,
        discountAmount: 0,
        eligibleSubtotal: 0,
        freeShipping: false,
        messageBn: 'কুপন যাচাই করা যায়নি।',
        messageEn: err?.message || 'Could not validate coupon.',
      };
    }
  };

  const removeCoupon = () => setAppliedCoupon(null);

  // Re-evaluate applied coupon automatically whenever cart contents change
  useEffect(() => {
    if (!appliedCoupon?.code) return;
    if (cart.length === 0 || storeSettings?.isCouponEnabled === false) {
      setAppliedCoupon(null);
      return;
    }
    fetch('/api/coupons/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: appliedCoupon.code, items: cart }),
    })
      .then(r => r.json())
      .then((res: CouponEvaluationResult) => {
        if (res?.valid) {
          setAppliedCoupon({
            code: res.code,
            discountAmount: res.discountAmount,
            freeShipping: res.freeShipping,
            messageBn: res.messageBn,
            messageEn: res.messageEn,
          });
        } else {
          setAppliedCoupon(null);
        }
      })
      .catch(() => {});
  }, [cartTotal, cartCount, storeSettings?.isCouponEnabled]);

  // Auto-apply pending coupon saved from Offer Popup once shopper adds items to cart
  useEffect(() => {
    if (cart.length === 0 || appliedCoupon || storeSettings?.isCouponEnabled === false) return;
    try {
      const pendingCode = localStorage.getItem('amardokan_pending_coupon_code');
      if (pendingCode) {
        localStorage.removeItem('amardokan_pending_coupon_code');
        applyCouponCode(pendingCode).catch(() => {});
      }
    } catch {}
  }, [cart.length, appliedCoupon, storeSettings?.isCouponEnabled]);

  // Offer Popups CRUD
  const fetchOfferPopups = async () => {
    try {
      const res = await fetch('/api/offers');
      if (res.ok) {
        const data = await res.json();
        setOfferPopups(dedupeByKey(Array.isArray(data) ? data : [], (o: any) => o?.id));
      }
    } catch (err) {
      console.error('Failed to fetch offer popups:', err);
    }
  };

  const addOfferPopup = async (
    data: Partial<OfferPopupConfig>
  ): Promise<{ success: boolean; offer?: OfferPopupConfig; error?: string }> => {
    try {
      const res = await fetch('/api/offers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { success: false, error: json?.error || 'Failed to add offer popup' };
      }
      await fetchOfferPopups();
      return { success: true, offer: json };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Failed to add offer popup' };
    }
  };

  const updateOfferPopup = async (
    id: number,
    updates: Partial<OfferPopupConfig>
  ): Promise<{ success: boolean; offer?: OfferPopupConfig; error?: string }> => {
    try {
      const res = await fetch(`/api/offers/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { success: false, error: json?.error || 'Failed to update offer popup' };
      }
      setOfferPopups(prev => prev.map(o => (o.id === id ? json : o)));
      return { success: true, offer: json };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Failed to update offer popup' };
    }
  };

  const deleteOfferPopup = async (id: number): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await fetch(`/api/offers/${id}`, { method: 'DELETE' });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { success: false, error: json?.error || 'Failed to delete offer popup' };
      }
      setOfferPopups(prev => prev.filter(o => o.id !== id));
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Failed to delete offer popup' };
    }
  };

  const toggleWishlist = async (productId: string) => {
    const isCurrentlySaved = wishlist.includes(productId);
    const updatedWishlist = isCurrentlySaved
      ? wishlist.filter(id => id !== productId)
      : [...wishlist, productId];

    setWishlist(updatedWishlist);

    try {
      localStorage.setItem(LOCAL_STORAGE_WISHLIST_KEY, JSON.stringify(updatedWishlist));
    } catch (e) {}

    if (user?.uid) {
      try {
        if (!isCurrentlySaved) {
          await fetch('/api/wishlist', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId: user.uid, productId }),
          });
        } else {
          await fetch('/api/wishlist', {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId: user.uid, productId }),
          });
        }
      } catch (err) {
        console.warn('Failed to sync wishlist with Cloud SQL database:', err);
      }
    }
  };

  // -------------------------------------------------------------------------
  // 7. Payment Gateways CRUD, Sorting & Active Gateways Settings (Persisted in DB)
  // -------------------------------------------------------------------------
  const fetchPaymentGateways = async () => {
    try {
      const res = await fetch('/api/payment-gateways');
      if (res.ok) {
        const data = await res.json();
        setPaymentGateways(
          sortPaymentGatewaysByPosition(
            dedupeByKey(Array.isArray(data) ? data : [], (g: any) => g?.id ?? g?.code)
          )
        );
      }
    } catch (err) {
      console.error('Failed to fetch payment gateways:', err);
    }
  };

  const addPaymentGateway = async (data: Partial<PaymentGatewayConfig>) => {
    try {
      const res = await fetch('/api/payment-gateways', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (res.ok) {
        const saved = await res.json();
        if (saved && typeof saved === 'object' && sanitizeEntityId(saved.id)) {
          setPaymentGateways(prev =>
            sortPaymentGatewaysByPosition(dedupeByKey([...prev, saved], g => g?.id ?? g?.code))
          );
        } else {
          await fetchPaymentGateways();
        }
      }
    } catch (err) {
      console.error('Failed to add payment gateway:', err);
    }
  };

  const updatePaymentGateway = async (id: number, updates: Partial<PaymentGatewayConfig>) => {
    setPaymentGateways(prev =>
      sortPaymentGatewaysByPosition(prev.map(gw => (gw.id === id ? { ...gw, ...updates } : gw)))
    );
    try {
      await fetch(`/api/payment-gateways/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });
    } catch (err) {
      console.error('Failed to update payment gateway:', err);
    }
  };

  const deletePaymentGateway = async (id: number) => {
    setPaymentGateways(prev => prev.filter(gw => gw.id !== id));
    try {
      await fetch(`/api/payment-gateways/${id}`, { method: 'DELETE' });
    } catch (err) {
      console.error('Failed to delete payment gateway:', err);
    }
  };

  const reorderPaymentGateways = async (orderedGatewayIds: number[]) => {
    const rankMap = new Map<number, number>();
    orderedGatewayIds.forEach((id, idx) => rankMap.set(Number(id), idx + 1));

    setPaymentGateways(prev =>
      sortPaymentGatewaysByPosition(
        prev.map(gw => ({
          ...gw,
          position: rankMap.has(gw.id) ? rankMap.get(gw.id)! : gw.position ?? 999,
        }))
      )
    );

    try {
      await fetch('/api/payment-gateways/reorder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderedGatewayIds }),
      });
    } catch (err) {
      console.error('Failed to reorder payment gateways:', err);
    }
  };

  // -------------------------------------------------------------------------
  // 7.05 Delivery Districts CRUD & Sorting (Persisted in DB)
  // -------------------------------------------------------------------------
  const fetchDistricts = async () => {
    try {
      const res = await fetch('/api/districts');
      if (res.ok) {
        const data = await res.json();
        setDeliveryDistricts(
          sortDistrictsByPosition(
            dedupeByKey(Array.isArray(data) ? data : [], (d: any) => d?.id ?? d?.nameEn)
          )
        );
      }
    } catch (err) {
      console.error('Failed to fetch delivery districts:', err);
    }
  };

  const addDistrict = async (data: {
    nameBn: string;
    nameEn: string;
    deliveryCharge: number;
    isActive?: boolean;
  }) => {
    try {
      const res = await fetch('/api/districts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...data,
          position: deliveryDistricts.length + 1,
        }),
      });
      if (res.ok) {
        const saved = await res.json();
        if (saved && typeof saved === 'object' && sanitizeEntityId(saved.id)) {
          setDeliveryDistricts(prev =>
            sortDistrictsByPosition(dedupeByKey([...prev, saved], d => d?.id ?? d?.nameEn))
          );
        } else {
          await fetchDistricts();
        }
      }
    } catch (err) {
      console.error('Failed to add delivery district:', err);
    }
  };

  const updateDistrict = async (id: number, updates: Partial<DeliveryDistrict>) => {
    setDeliveryDistricts(prev =>
      sortDistrictsByPosition(prev.map(d => (d.id === id ? { ...d, ...updates } : d)))
    );
    try {
      await fetch(`/api/districts/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });
    } catch (err) {
      console.error('Failed to update delivery district:', err);
    }
  };

  const deleteDistrict = async (id: number) => {
    setDeliveryDistricts(prev => prev.filter(d => d.id !== id));
    try {
      await fetch(`/api/districts/${id}`, { method: 'DELETE' });
    } catch (err) {
      console.error('Failed to delete delivery district:', err);
    }
  };

  const reorderDistricts = async (orderedDistrictIds: number[]) => {
    const rankMap = new Map<number, number>();
    orderedDistrictIds.forEach((id, idx) => rankMap.set(Number(id), idx + 1));

    setDeliveryDistricts(prev =>
      sortDistrictsByPosition(
        prev.map(d => ({
          ...d,
          position: rankMap.has(d.id) ? rankMap.get(d.id)! : d.position ?? 999,
        }))
      )
    );

    try {
      await fetch('/api/districts/reorder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderedDistrictIds }),
      });
    } catch (err) {
      console.error('Failed to reorder delivery districts:', err);
    }
  };

  // -------------------------------------------------------------------------
  // 7.07 Content Pages (FAQ & Terms & Conditions) CRUD
  // -------------------------------------------------------------------------
  const fetchFaqs = async () => {
    try {
      const res = await fetch('/api/faqs');
      if (res.ok) {
        const data = await res.json();
        setFaqs(sortFaqItems(dedupeByKey(Array.isArray(data) ? data : [], (f: any) => f?.id)));
      }
    } catch (err) {
      console.error('Failed to fetch FAQs:', err);
    }
  };

  const addFaq = async (
    data: Omit<FaqItem, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<{ success: boolean; faq?: FaqItem; error?: string }> => {
    try {
      const res = await fetch('/api/faqs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { success: false, error: json?.error || 'Failed to add FAQ' };
      }
      if (json && sanitizeEntityId(json.id)) {
        setFaqs(prev => sortFaqItems(dedupeByKey([...prev, json], f => f?.id)));
      } else {
        await fetchFaqs();
      }
      return { success: true, faq: json };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Network error' };
    }
  };

  const updateFaq = async (
    id: number,
    updates: Partial<FaqItem>
  ): Promise<{ success: boolean; faq?: FaqItem; error?: string }> => {
    try {
      const res = await fetch(`/api/faqs/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { success: false, error: json?.error || 'Failed to update FAQ' };
      }
      setFaqs(prev => sortFaqItems(prev.map(item => (item.id === id ? json : item))));
      return { success: true, faq: json };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Network error' };
    }
  };

  const deleteFaq = async (id: number): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await fetch(`/api/faqs/${id}`, { method: 'DELETE' });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { success: false, error: json?.error || 'Failed to delete FAQ' };
      }
      setFaqs(prev => prev.filter(item => item.id !== id));
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Network error' };
    }
  };

  const reorderFaqs = async (orderedFaqIds: number[]) => {
    const rankMap = new Map<number, number>();
    orderedFaqIds.forEach((id, idx) => rankMap.set(Number(id), idx + 1));

    setFaqs(prev =>
      sortFaqItems(
        prev.map(item => ({
          ...item,
          position: rankMap.has(item.id) ? rankMap.get(item.id)! : item.position ?? 999,
        }))
      )
    );

    try {
      await fetch('/api/faqs/reorder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderedFaqIds }),
      });
    } catch (err) {
      console.error('Failed to reorder FAQs:', err);
    }
  };

  const fetchTermsPage = async () => {
    try {
      const res = await fetch('/api/legal-pages/terms');
      if (res.ok) {
        const data = await res.json();
        setTermsPage(data || null);
      }
    } catch (err) {
      console.error('Failed to fetch Terms & Conditions page:', err);
    }
  };

  const updateTermsPage = async (
    payload: Omit<LegalPageConfig, 'id' | 'slug' | 'updatedAt'>
  ): Promise<{ success: boolean; page?: LegalPageConfig; error?: string }> => {
    try {
      const res = await fetch('/api/legal-pages/terms', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { success: false, error: json?.error || 'Failed to save Terms & Conditions' };
      }
      setTermsPage(json);
      return { success: true, page: json };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Network error' };
    }
  };

  // -------------------------------------------------------------------------
  // 7.08 Extensible Courier Partners & Shipments (Server-Side Secrets)
  // -------------------------------------------------------------------------
  const fetchCouriers = async () => {
    try {
      const res = await fetch('/api/couriers');
      if (res.ok) {
        const data = await res.json();
        setCourierProviders(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error('Failed to fetch courier providers:', err);
    }
  };

  const fetchCourierShipments = async () => {
    try {
      const res = await fetch('/api/couriers/shipments');
      if (res.ok) {
        const data = await res.json();
        setCourierShipments(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error('Failed to fetch courier shipments:', err);
    }
  };

  const addCourierProvider = async (
    data: Partial<CourierProviderConfig> & { apiKey?: string; apiSecret?: string }
  ): Promise<{ success: boolean; provider?: CourierProviderConfig; error?: string }> => {
    try {
      const res = await fetch('/api/couriers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { success: false, error: json?.error || 'Failed to add courier partner' };
      }
      await fetchCouriers();
      return { success: true, provider: json };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Failed to add courier partner' };
    }
  };

  const updateCourierProvider = async (
    id: number,
    updates: Partial<CourierProviderConfig> & {
      apiKey?: string;
      apiSecret?: string;
      clearApiKey?: boolean;
      clearApiSecret?: boolean;
    }
  ): Promise<{ success: boolean; provider?: CourierProviderConfig; error?: string }> => {
    try {
      const res = await fetch(`/api/couriers/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { success: false, error: json?.error || 'Failed to update courier partner' };
      }
      await fetchCouriers();
      return { success: true, provider: json };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Failed to update courier partner' };
    }
  };

  const deleteCourierProvider = async (id: number): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await fetch(`/api/couriers/${id}`, { method: 'DELETE' });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { success: false, error: json?.error || 'Failed to delete courier partner' };
      }
      setCourierProviders(prev => prev.filter(c => c.id !== id));
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Failed to delete courier partner' };
    }
  };

  const checkCourierBalance = async (code: string) => {
    try {
      const res = await fetch(`/api/couriers/${encodeURIComponent(code)}/balance`);
      const json = await res.json().catch(() => ({}));
      return {
        success: Boolean(json?.success),
        configured: json?.configured,
        currentBalance: json?.currentBalance !== undefined ? Number(json.currentBalance) : undefined,
        error: json?.error,
      };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Balance check failed' };
    }
  };

  const dispatchOrderToCourier = async (params: {
    courierCode: string;
    orderId: string;
    codAmount?: number;
    note?: string;
  }) => {
    try {
      const res = await fetch(
        `/api/couriers/${encodeURIComponent(params.courierCode)}/orders/${encodeURIComponent(params.orderId)}/dispatch`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            codAmount: params.codAmount,
            note: params.note,
            lang,
          }),
        }
      );
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.success) {
        return { success: false, error: json?.error || 'Courier dispatch failed' };
      }

      if (json.shipment) {
        setCourierShipments(prev => [json.shipment, ...prev.filter(s => s.id !== json.shipment.id)]);
      }
      if (json.order) {
        setOrders(prev =>
          prev.map(o =>
            o.id === String(json.order.id)
              ? {
                  ...o,
                  orderStatus: json.order.orderStatus,
                  courierCode: json.order.courierCode || undefined,
                  courierName: json.order.courierName || undefined,
                  courierTrackingCode: json.order.courierTrackingCode || undefined,
                  courierConsignmentId: json.order.courierConsignmentId || undefined,
                  courierStatus: json.order.courierStatus || undefined,
                }
              : o
          )
        );
      }
      await fetchNotificationLogs();
      return {
        success: true,
        isSimulated: Boolean(json.isSimulated),
        shipment: json.shipment,
        order: json.order,
      };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Courier dispatch error' };
    }
  };

  const bulkDispatchToCourier = async (params: {
    courierCode: string;
    orderIds: string[];
    note?: string;
  }) => {
    try {
      const res = await fetch(
        `/api/couriers/${encodeURIComponent(params.courierCode)}/bulk-dispatch`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            orderIds: params.orderIds,
            note: params.note,
            lang,
          }),
        }
      );
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.success) {
        return { success: false, error: json?.error || 'Bulk courier dispatch failed' };
      }
      await Promise.all([fetchCourierShipments(), fetchNotificationLogs(), fetchAllFromDatabase()]);
      return {
        success: true,
        isSimulated: Boolean(json.isSimulated),
        count: Number(json.count ?? 0),
        shipments: json.shipments || [],
      };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Bulk courier dispatch failed' };
    }
  };

  const syncCourierShipmentStatus = async (shipmentId: number) => {
    try {
      const res = await fetch(`/api/couriers/shipments/${shipmentId}/sync`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lang }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.success) {
        return { success: false, error: json?.error || 'Failed to sync shipment status' };
      }
      if (json.shipment) {
        setCourierShipments(prev =>
          prev.map(s => (s.id === json.shipment.id ? json.shipment : s))
        );
      }
      if (json.order) {
        setOrders(prev =>
          prev.map(o =>
            o.id === String(json.order.id)
              ? {
                  ...o,
                  orderStatus: json.order.orderStatus,
                  courierStatus: json.order.courierStatus || undefined,
                }
              : o
          )
        );
      }
      return {
        success: true,
        isSimulated: Boolean(json.isSimulated),
        shipment: json.shipment,
        message: json.message,
      };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Status sync error' };
    }
  };

  // -------------------------------------------------------------------------
  // 7.1 Hero Banners CRUD (Persisted in DB)
  // -------------------------------------------------------------------------
  const fetchBanners = async () => {
    try {
      const res = await fetch('/api/banners');
      if (res.ok) {
        const data = await res.json();
        setBanners(
          sortBannersByPosition(
            dedupeByKey(Array.isArray(data) ? data : [], (b: any) => b?.id)
          )
        );
      }
    } catch (err) {
      console.error('Failed to fetch banners:', err);
    }
  };

  const addBanner = async (data: Partial<Banner>): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await fetch('/api/banners', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const saved = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { success: false, error: saved?.error || 'Failed to add banner' };
      }
      if (saved && sanitizeEntityId(saved.id)) {
        setBanners(prev => sortBannersByPosition(dedupeByKey([...prev, saved], b => b?.id)));
      } else {
        await fetchBanners();
      }
      return { success: true };
    } catch (err: any) {
      console.error('Failed to add banner:', err);
      return { success: false, error: err?.message || 'Failed to add banner' };
    }
  };

  const updateBanner = async (
    id: number,
    updates: Partial<Banner>
  ): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await fetch(`/api/banners/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });
      const updated = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { success: false, error: updated?.error || 'Failed to update banner' };
      }
      if (updated && sanitizeEntityId(updated.id)) {
        setBanners(prev => sortBannersByPosition(prev.map(b => (b.id === id ? updated : b))));
      } else {
        await fetchBanners();
      }
      return { success: true };
    } catch (err: any) {
      console.error('Failed to update banner:', err);
      return { success: false, error: err?.message || 'Failed to update banner' };
    }
  };

  const deleteBanner = async (id: number) => {
    setBanners(prev => prev.filter(b => b.id !== id));
    try {
      await fetch(`/api/banners/${id}`, { method: 'DELETE' });
    } catch (err) {
      console.error('Failed to delete banner:', err);
    }
  };

  // -------------------------------------------------------------------------
  // 8. Dynamic Tokenized Payment Checkout Session & Orders (Saved to DB)
  // -------------------------------------------------------------------------
  const initiatePaymentSession = async (orderData: {
    customerName: string;
    customerPhone: string;
    customerEmail: string;
    shippingAddress: string;
    district: string;
    paymentMethod: PaymentMethod;
    couponCode?: string;
  }) => {
    const shippingFee = resolveDistrictShippingFee(orderData.district, deliveryDistricts);
    const subtotal = cartTotal;
    const couponCode = orderData.couponCode ?? appliedCoupon?.code;
    const discount = couponCode ? Number(appliedCoupon?.discountAmount || 0) : 0;
    const total = Math.max(0, subtotal + shippingFee - discount);
    const orderNumber = `BD-${Math.floor(100000 + Math.random() * 900000)}`;

    const payload = {
      lang,
      orderData: {
        orderNumber,
        customerName: orderData.customerName,
        customerPhone: orderData.customerPhone,
        customerEmail: orderData.customerEmail,
        shippingAddress: orderData.shippingAddress,
        district: orderData.district,
        items: cart,
        subtotal,
        shippingFee,
        discount,
        couponCode,
        total,
        paymentMethod: orderData.paymentMethod,
        orderStatus: 'pending',
        paymentStatus: 'pending',
      },
    };

    const res = await fetch('/api/payments/create-session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData?.error || 'Failed to create payment session');
    }

    const sessionData = await res.json();
    const sessionObj = {
      token: sessionData.paymentToken,
      orderNumber: sessionData.orderNumber,
      total: sessionData.total,
      gateway: sessionData.gateway,
      order: sessionData.order,
    };

    setActivePaymentSession(sessionObj);
    setCurrentView('payment-gateway');
    return sessionObj;
  };

  const verifyPaymentSession = async (payload: {
    paymentToken: string;
    payerAccount?: string;
    otp?: string;
    pin?: string;
    transactionId?: string;
  }): Promise<Order> => {
    const res = await fetch('/api/payments/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...payload, lang }),
    });

    if (!res.ok) {
      throw new Error('Payment verification failed');
    }

    const data = await res.json();
    const confirmedOrder: Order = {
      id: sanitizeEntityId(data?.order?.id) || sanitizeEntityId(data?.order?.orderNumber) || `ord-${Date.now()}`,
      orderNumber: data.order.orderNumber,
      customerName: data.order.customerName,
      customerPhone: data.order.customerPhone,
      customerEmail: data.order.customerEmail,
      shippingAddress: data.order.shippingAddress,
      district: data.order.district,
      items: data.order.items,
      subtotal: data.order.subtotal,
      shippingFee: data.order.shippingFee,
      discount: data.order.discount,
      couponCode: data.order.couponCode || undefined,
      total: data.order.total,
      paymentMethod: data.order.paymentMethod,
      paymentStatus: 'paid',
      orderStatus: 'confirmed',
      transactionId: data.transactionId || data.order.transactionId,
      createdAt: data.order.createdAt,
    };

    setOrders(prev =>
      dedupeByKey(
        [confirmedOrder, ...prev.filter(o => o.orderNumber !== confirmedOrder.orderNumber)],
        o => sanitizeEntityId(o.id) || sanitizeEntityId(o.orderNumber)
      )
    );
    recordSessionOrder(confirmedOrder.orderNumber);
    setLastPlacedOrder(confirmedOrder);
    trackPurchaseEvent(storeSettings, confirmedOrder);
    clearCart();
    setActivePaymentSession(null);
    setCurrentView('order-success');
    fetchAllFromDatabase(); // Refresh stock in real time
    return confirmedOrder;
  };

  const cancelPaymentSession = async (paymentToken: string) => {
    try {
      await fetch('/api/payments/cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paymentToken }),
      });
    } catch (e) {}
    setActivePaymentSession(null);
    setCurrentView('checkout');
  };

  const createOrder = async (orderData: {
    customerName: string;
    customerPhone: string;
    customerEmail: string;
    shippingAddress: string;
    district: string;
    paymentMethod: PaymentMethod;
    transactionId?: string;
    couponCode?: string;
  }): Promise<Order> => {
    // If payment method is not COD, initiate tokenized session redirect
    if (orderData.paymentMethod !== 'cod') {
      const session = await initiatePaymentSession(orderData);
      return session.order;
    }

    // Direct Cash On Delivery (COD) order
    const shippingFee = resolveDistrictShippingFee(orderData.district, deliveryDistricts);
    const subtotal = cartTotal;
    const couponCode = orderData.couponCode ?? appliedCoupon?.code;
    const discount = couponCode ? Number(appliedCoupon?.discountAmount || 0) : 0;
    const total = Math.max(0, subtotal + shippingFee - discount);
    const orderNumber = `BD-${Math.floor(100000 + Math.random() * 900000)}`;

    const dbPayload = {
      orderNumber,
      customerName: orderData.customerName,
      customerPhone: orderData.customerPhone,
      customerEmail: orderData.customerEmail,
      shippingAddress: orderData.shippingAddress,
      district: orderData.district,
      items: cart,
      subtotal,
      shippingFee,
      discount,
      couponCode,
      total,
      paymentMethod: 'cod',
      paymentStatus: 'pending',
      orderStatus: 'confirmed',
    };

    let newOrder: Order = {
      id: `ord-${Date.now()}`,
      orderNumber,
      customerName: orderData.customerName,
      customerPhone: orderData.customerPhone,
      customerEmail: orderData.customerEmail,
      shippingAddress: orderData.shippingAddress,
      district: orderData.district,
      items: [...cart],
      subtotal,
      shippingFee,
      discount,
      couponCode: couponCode || undefined,
      total,
      paymentMethod: 'cod',
      paymentStatus: 'pending',
      orderStatus: 'confirmed',
      createdAt: new Date().toISOString(),
    };

    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...dbPayload, lang }),
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => null);
      throw new Error(errData?.error || 'Failed to place order. Please review your details.');
    }

    const saved = await res.json();
    newOrder = {
      ...newOrder,
      id: sanitizeEntityId(saved?.id) || newOrder.id,
      subtotal: Number(saved?.subtotal ?? newOrder.subtotal),
      shippingFee: Number(saved?.shippingFee ?? newOrder.shippingFee),
      discount: Number(saved?.discount ?? newOrder.discount),
      couponCode: saved?.couponCode || newOrder.couponCode,
      total: Number(saved?.total ?? newOrder.total),
      items: Array.isArray(saved?.items) ? saved.items : newOrder.items,
      createdAt: saved?.createdAt || newOrder.createdAt,
    };

    setOrders(prev =>
      dedupeByKey(
        [newOrder, ...prev.filter(o => o.orderNumber !== newOrder.orderNumber)],
        o => sanitizeEntityId(o.id) || sanitizeEntityId(o.orderNumber)
      )
    );
    recordSessionOrder(newOrder.orderNumber);
    setLastPlacedOrder(newOrder);
    trackPurchaseEvent(storeSettings, newOrder);
    clearCart();
    setCurrentView('order-success');
    fetchAllFromDatabase(); // Refresh product and variant stock & logs in real time
    return newOrder;
  };

  const updateOrderStatus = async (
    orderId: string,
    status: Order['orderStatus'],
    paymentStatus?: Order['paymentStatus']
  ): Promise<{ notificationResults?: { plan?: any; results?: NotificationLog[] } | null } | void> => {
    setOrders(prev =>
      prev.map(ord => {
        if (ord.id === orderId) {
          return {
            ...ord,
            orderStatus: status,
            paymentStatus: paymentStatus || ord.paymentStatus,
          };
        }
        return ord;
      })
    );

    try {
      const res = await fetch(`/api/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderStatus: status, paymentStatus, lang }),
      });
      if (res.ok) {
        const saved = await res.json();
        await fetchNotificationLogs();
        return { notificationResults: saved?.notificationResults || null };
      }
    } catch (err) {
      console.error('Failed to update order status in database:', err);
    }
  };

  return (
    <StoreContext.Provider
      value={{
        lang,
        setLang,
        t,
        theme,
        updateTheme,
        toggleThemeMode,
        user,
        loginWithGoogle,
        loginWithSocial,
        loginWithCredentials,
        registerUser,
        logout,
        isAuthLoading,
        isAuthModalOpen,
        setIsAuthModalOpen,
        authModalMode,
        setAuthModalMode,
        allUsers,
        fetchAllUsers,
        updateUserRole,
        updateUserStatus,
        deleteUser,
        storeSettings,
        fetchStoreSettings,
        updateStoreSettings,
        getWhatsAppInvoiceLinks,
        notificationLogs,
        fetchNotificationLogs,
        lowStockAlerts,
        fetchLowStockAlerts,
        scanLowStockAlerts,
        markLowStockAlertRead,
        markAllLowStockAlertsRead,
        resolveLowStockAlert,
        restockFromLowStockAlert,
        sendTestNotification,
        resendOrderNotifications,
        products,
        activeProducts,
        trashProducts,
        categories: dynamicCategories,
        addProduct,
        updateProduct,
        deleteProduct,
        softDeleteProduct,
        restoreProduct,
        permanentDeleteProduct,
        addCategory,
        updateCategory,
        deleteCategory,
        reorderCategories,
        reorderCategoryProducts,
        refreshCatalog,
        sections,
        updateSection,
        reorderSections,
        addSection,
        deleteSection,
        banners,
        activeBanners,
        fetchBanners,
        addBanner,
        updateBanner,
        deleteBanner,
        cart,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        clearCart,
        cartTotal,
        cartCount,
        coupons,
        activePublicCoupons,
        appliedCoupon,
        fetchCoupons,
        addCoupon,
        updateCoupon,
        deleteCoupon,
        applyCouponCode,
        removeCoupon,
        offerPopups,
        activeOfferPopup,
        isOfferPopupOpen,
        setIsOfferPopupOpen,
        fetchOfferPopups,
        addOfferPopup,
        updateOfferPopup,
        deleteOfferPopup,
        wishlist,
        toggleWishlist,
        isWishlistLoading,
        orders,
        sessionOrderNumbers,
        createOrder,
        updateOrderStatus,
        paymentGateways: sortedPaymentGateways,
        activeGateways,
        fetchPaymentGateways,
        addPaymentGateway,
        updatePaymentGateway,
        deletePaymentGateway,
        reorderPaymentGateways,
        deliveryDistricts: sortedDistricts,
        activeDistricts,
        fetchDistricts,
        addDistrict,
        updateDistrict,
        deleteDistrict,
        reorderDistricts,
        courierProviders,
        courierShipments,
        fetchCouriers,
        fetchCourierShipments,
        addCourierProvider,
        updateCourierProvider,
        deleteCourierProvider,
        checkCourierBalance,
        dispatchOrderToCourier,
        bulkDispatchToCourier,
        syncCourierShipmentStatus,
        faqs,
        activeFaqs,
        termsPage,
        fetchFaqs,
        addFaq,
        updateFaq,
        deleteFaq,
        reorderFaqs,
        fetchTermsPage,
        updateTermsPage,
        activePaymentSession,
        setActivePaymentSession,
        initiatePaymentSession,
        verifyPaymentSession,
        cancelPaymentSession,
        viewingInvoiceOrder,
        setViewingInvoiceOrder,
        currentView,
        setCurrentView,
        selectedProduct,
        setSelectedProduct,
        lastPlacedOrder,
        searchQuery,
        setSearchQuery,
        selectedCategory,
        setSelectedCategory,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export const useStore = () => {
  const context = useContext(StoreContext);
  if (!context) {
    throw new Error('useStore must be used within StoreProvider');
  }
  return context;
};
