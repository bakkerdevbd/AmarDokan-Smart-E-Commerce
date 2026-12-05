// E-Commerce Data Models and Types

export type Language = 'bn' | 'en';

export type PaymentMethod = 'bkash' | 'nagad' | 'rocket' | 'bangla_qr' | 'sslcommerz' | 'cod' | string;

export interface PaymentGatewayConfig {
  id: number;
  code: string;
  nameBn: string;
  nameEn: string;
  descriptionBn?: string;
  descriptionEn?: string;
  type: 'mobile_banking' | 'cards' | 'qr_code' | 'cod' | 'card' | 'bank' | string;
  isActive: boolean;
  isSandbox: boolean;
  merchantNumber?: string;
  storeId?: string;
  publicKey?: string;
  privateKey?: string;
  instructionsBn?: string;
  instructionsEn?: string;
  chargePercent: string | number;
  position: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface Banner {
  id: number;
  titleBn: string;
  titleEn: string;
  subtitleBn?: string;
  subtitleEn?: string;
  badgeBn?: string;
  badgeEn?: string;
  imageUrl: string;
  linkUrl?: string;
  buttonTextBn?: string;
  buttonTextEn?: string;
  imageOnly?: boolean;
  isActive: boolean;
  position: number;
  createdAt?: string;
  updatedAt?: string;
}

export type GridColumns = 5 | 6 | 7 | 8;

export type DisplayMode = 'grid' | 'list';

export interface BreakpointTypography {
  h1: number;
  h2: number;
  h3: number;
  h4: number;
  p: number;
}

export interface ResponsiveTypographyConfig {
  desktop: BreakpointTypography; // >= 1200px
  tablet: BreakpointTypography;  // >= 575px (575px - 1199px)
  mobile: BreakpointTypography;  // < 575px
}

export interface ThemeElementColors {
  headerHeadingColor: string;
  heroHeadingColor: string;
  buttonBgColor: string;
  buttonTextColor: string;
  productTagBgColor: string;
  productTagTextColor: string;
  footerHeadingColor: string;
  footerTextColor: string;
}

export interface ThemeConfig {
  id: string;
  name: string;
  mode: 'light' | 'dark' | 'system';
  primaryColor: string; // Tailwind hex or class
  accentColor: string;
  layoutMode: 'container' | 'full';
  containerMaxWidth: '1280px' | '1440px' | '1600px' | '100%';
  cardStyle: 'minimal' | 'bordered' | 'elevated';
  borderRadius: 'rounded-none' | 'rounded-md' | 'rounded-xl' | 'rounded-2xl';
  typography?: ResponsiveTypographyConfig;
  elementColors?: ThemeElementColors;
}

export interface HomepageSectionConfig {
  id: string;
  type: 'just_for_you' | 'top_selling' | 'new_arrivals' | 'flash_sale' | 'category_products' | 'custom';
  title: {
    bn: string;
    en: string;
  };
  subtitle?: {
    bn: string;
    en: string;
  };
  showSubtitle?: boolean;
  showProducts?: boolean;
  categoryId?: string; // If category_products
  enabled: boolean;
  displayMode: DisplayMode;
  columns: GridColumns; // 5, 6, 7, 8
  limit: number;
  showViewAll: boolean;
  viewAllLink?: string;
  position: number;
}

export interface ProductVariant {
  id: string;
  name: string; // e.g. "Black / M" or "Standard"
  color?: string; // e.g. "Black" or "কালো"
  colorCode?: string; // hex code like #000000
  size?: string; // e.g. "M", "L", "XL", "42"
  price: number; // variant specific price
  compareAtPrice?: number;
  stock: number;
  sku?: string;
}

export interface Product {
  id: string;
  slug: string;
  name: {
    bn: string;
    en: string;
  };
  description: {
    bn: string;
    en: string;
  };
  category: string;
  categoryName: {
    bn: string;
    en: string;
  };
  price: number; // in BDT (base/starting price)
  compareAtPrice?: number;
  rating: number;
  reviewCount: number;
  stock: number;
  sku: string;
  badge?: {
    bn: string;
    en: string;
  };
  image: string;
  salesCount: number;
  createdAt: string;
  isNewArrival?: boolean;
  isTopSelling?: boolean;
  isJustForYou?: boolean;
  // Optional Variant capabilities
  hasVariants?: boolean;
  colors?: string[]; // list of available option1 values (colors, RAM, etc.)
  sizes?: string[]; // list of available option2 values (sizes, storage, etc.)
  option1Label?: { bn: string; en: string };
  option2Label?: { bn: string; en: string };
  variants?: ProductVariant[]; // variants with specific price/stock
  // Seen / View engagement counters
  totalSeen?: number;
  todaySeen?: number;
  showSeenStats?: boolean;
  // Multiple images, Video & Thumbnail
  images?: string[]; // list of all product images
  videoUrl?: string; // optional YouTube product video URL
  // Smart Bundle & Bulk Savings
  productType?: 'simple' | 'bundle';
  bundleConfig?: BundleConfig | null;
  bulkDiscountConfig?: BulkDiscountConfig | null;
  // Product Personalization / Customization (Image Uploads & Custom Text Note)
  customizationConfig?: ProductCustomizationConfig | null;
  // SEO fields
  metaTitle?: string;
  metaDescription?: string;
  metaKeywords?: string;
  // Soft delete & Trash
  isDeleted?: boolean;
  deletedAt?: string;
  position?: number;
}

export interface BundleItemEntry {
  productId: string;
  defaultQty: number;
  minQty?: number;
  maxQty?: number;
}

export interface BundleConfig {
  enabled: boolean;
  items: BundleItemEntry[];
  fixedPrice: boolean;
  manualPrice?: number;
  discountPercent?: number;
  discountAmount?: number;
  allowCustomQuantity: boolean;
  useDefaultMin: boolean;
  eachMin?: number;
  eachMax?: number;
  allMin?: number;
  allMax?: number;
  shippingFeeMode: 'whole_bundle' | 'per_item';
  manageStock: boolean;
}

export interface BulkDiscountTier {
  id: string;
  minQty: number;
  discountType: 'fixed_price' | 'percent_off' | 'amount_off';
  value: number;
  labelBn?: string;
  labelEn?: string;
}

export interface BulkDiscountConfig {
  enabled: boolean;
  titleBn?: string;
  titleEn?: string;
  tiers: BulkDiscountTier[];
}

export interface CartBundleSelection {
  productId: string;
  nameBn?: string;
  nameEn?: string;
  titleBn?: string;
  titleEn?: string;
  sku?: string;
  qty: number;
  quantity?: number;
  unitPrice: number;
  image?: string;
}

export interface ProductCustomizationConfig {
  enabled: boolean;
  sectionTitleBn?: string;
  sectionTitleEn?: string;
  allowMainImage: boolean;
  mainImageRequired?: boolean;
  mainImageLabelBn?: string;
  mainImageLabelEn?: string;
  allowExtraImages: boolean;
  extraImagesRequired?: boolean;
  maxExtraImages: number;
  extraImagesLabelBn?: string;
  extraImagesLabelEn?: string;
  allowTextNote: boolean;
  textNoteRequired?: boolean;
  textNoteLabelBn?: string;
  textNoteLabelEn?: string;
  textNotePlaceholderBn?: string;
  textNotePlaceholderEn?: string;
}

export interface CartItemCustomization {
  mainImage?: string;
  extraImages?: string[];
  noteText?: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
  selectedColor?: string;
  selectedSize?: string;
  selectedVariant?: ProductVariant;
  unitPrice: number; // price based on selected size/color, bundle or bulk tier
  bundleSelections?: CartBundleSelection[];
  appliedBulkTierLabel?: string;
  customization?: CartItemCustomization;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  shippingAddress: string;
  district: string;
  items: CartItem[];
  subtotal: number;
  shippingFee: number;
  discount: number;
  couponCode?: string;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: 'pending' | 'paid' | 'verified' | 'failed' | 'refunded';
  orderStatus: 'pending' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  transactionId?: string;
  paymentToken?: string;
  paymentDetails?: any;
  courierCode?: string;
  courierName?: string;
  courierTrackingCode?: string;
  courierConsignmentId?: string;
  courierStatus?: string;
  createdAt: string;
}

export interface Category {
  id: string;
  slug: string;
  name: {
    bn: string;
    en: string;
  };
  itemCount: number;
  icon: string;
  position?: number;
}

export interface UserProfile {
  id?: number;
  uid: string;
  email: string;
  displayName: string;
  role: 'admin' | 'customer';
  phone?: string;
  address?: string;
  district?: string;
  status?: 'active' | 'blocked';
  photoURL?: string;
  authProvider?: string;
  createdAt?: string;
}

export interface DeliveryDistrict {
  id: number;
  nameBn: string;
  nameEn: string;
  deliveryCharge: number;
  isActive: boolean;
  position: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface StoreSettings {
  id: number;
  logoUrl?: string;
  faviconUrl?: string;
  storeNameBn: string;
  storeNameEn: string;
  storeSloganBn: string;
  storeSloganEn: string;
  metaTitleBn?: string;
  metaTitleEn?: string;
  metaDescriptionBn?: string;
  metaDescriptionEn?: string;
  metaKeywords?: string;
  topBarNoticeBn: string;
  topBarNoticeEn: string;
  topBarSubNoticeBn: string;
  topBarSubNoticeEn: string;
  adminWhatsappNumbers: string;
  isWhatsappEnabled: boolean;
  autoOpenWhatsapp: boolean;
  isProductZoomEnabled?: boolean;
  isSocialLoginEnabled?: boolean;
  isGoogleLoginEnabled?: boolean;
  isFacebookLoginEnabled?: boolean;
  isAppleLoginEnabled?: boolean;
  googleAnalyticsId?: string;
  isGoogleAnalyticsEnabled?: boolean;
  facebookPixelId?: string;
  isFacebookPixelEnabled?: boolean;
  // Multi-Channel Order Notifications (SMS, WhatsApp, Email)
  isSmsEnabled?: boolean;
  smsProvider?: 'bulksmsbd' | 'sslwireless' | 'greenweb' | 'twilio' | 'custom' | string;
  smsApiUrl?: string;
  smsSenderId?: string;
  smsAccountSid?: string;
  hasSmsApiKey?: boolean;
  hasSmsApiSecret?: boolean;
  whatsappProvider?: 'meta_cloud' | 'ultramsg' | 'twilio' | 'custom' | string;
  whatsappPhoneNumberId?: string;
  whatsappApiUrl?: string;
  hasWhatsappApiToken?: boolean;
  whatsappNotifyAdmin?: boolean;
  isEmailEnabled?: boolean;
  smtpHost?: string;
  smtpPort?: number;
  smtpEncryption?: 'tls' | 'ssl' | 'none' | string;
  smtpUser?: string;
  smtpFromEmail?: string;
  smtpFromName?: string;
  smtpReplyTo?: string;
  hasSmtpPass?: boolean;
  orderNotificationRules?: OrderNotificationRules;
  // Promotions, Bundle, Bulk, Trust Badge & Customization Master Controls
  isCouponEnabled?: boolean;
  isOfferPopupEnabled?: boolean;
  isBundleEnabled?: boolean;
  isBulkSavingsEnabled?: boolean;
  isTrustBadgeEnabled?: boolean;
  isCustomizationEnabled?: boolean;
  isDirectWhatsappOrderEnabled?: boolean;
  directWhatsappOrderNumber?: string | null;
  directWhatsappOrderLabelBn?: string;
  directWhatsappOrderLabelEn?: string;
  directWhatsappOrderTemplateBn?: string | null;
  directWhatsappOrderTemplateEn?: string | null;
  isLowStockAlertsEnabled?: boolean;
  lowStockThreshold?: number;
  trustBadgeTitleBn?: string;
  trustBadgeTitleEn?: string;
  trustBadgeSubtitleBn?: string;
  trustBadgeSubtitleEn?: string;
  senderName: string;
  supportPhone: string;
  updatedAt?: string;
}

export type OrderStatusKey =
  | 'pending'
  | 'confirmed'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export interface OrderStatusNotificationRule {
  enabled: boolean;
  sms: boolean;
  whatsapp: boolean;
  email: boolean;
  customMessageBn?: string;
  customMessageEn?: string;
}

export type OrderNotificationRules = Record<OrderStatusKey, OrderStatusNotificationRule>;

export interface NotificationLog {
  id: number;
  orderId?: number | null;
  orderNumber: string;
  orderStatus: string;
  channel: 'sms' | 'whatsapp' | 'email';
  recipient: string;
  subject?: string | null;
  message: string;
  deliveryStatus: 'sent' | 'simulated' | 'skipped' | 'failed' | string;
  provider?: string | null;
  errorMessage?: string | null;
  createdAt: string;
}

export interface LowStockAlert {
  id: number;
  productId: number;
  productNameBn: string;
  productNameEn: string;
  sku: string;
  productImage?: string | null;
  currentStock: number;
  threshold: number;
  severity: 'out_of_stock' | 'low_stock' | string;
  triggerSource: 'order' | 'manual_update' | 'threshold_change' | 'scan' | string;
  triggerOrderNumber?: string | null;
  isRead: boolean;
  isResolved: boolean;
  createdAt: string;
  updatedAt: string;
}

export type CourierAdapterType = 'steadfast' | 'custom_webhook' | string;

export interface CourierProviderConfig {
  id: number;
  code: string;
  adapterType: CourierAdapterType;
  nameBn: string;
  nameEn: string;
  baseUrl: string;
  isActive: boolean;
  isDefault: boolean;
  hasApiKey: boolean;
  hasApiSecret: boolean;
  hasEnvFallback?: boolean;
  merchantId?: string | null;
  username?: string | null;
  extraConfig?: Record<string, any> | null;
  position: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface CourierShipment {
  id: number;
  orderId: number;
  orderNumber: string;
  courierCode: string;
  courierName: string;
  consignmentId?: string | null;
  trackingCode?: string | null;
  invoice: string;
  recipientName: string;
  recipientPhone: string;
  recipientAddress: string;
  codAmount: number;
  deliveryStatus: string;
  deliveryNote?: string | null;
  isSimulated: boolean;
  courierPayload?: Record<string, any> | null;
  lastSyncedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface FaqItem {
  id: number;
  categoryBn: string;
  categoryEn: string;
  questionBn: string;
  questionEn: string;
  answerBn: string;
  answerEn: string;
  isActive: boolean;
  position: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface LegalPageSection {
  id: string;
  titleBn: string;
  titleEn: string;
  bodyBn: string;
  bodyEn: string;
  position: number;
}

export interface LegalPageConfig {
  id: number;
  slug: string;
  titleBn: string;
  titleEn: string;
  subtitleBn: string;
  subtitleEn: string;
  lastUpdatedTextBn: string;
  lastUpdatedTextEn: string;
  sections: LegalPageSection[];
  isActive: boolean;
  updatedAt?: string;
}

export type CouponDiscountType = 'percentage' | 'fixed' | 'free_shipping';

export interface CouponConfig {
  id: number;
  code: string;
  titleBn: string;
  titleEn: string;
  descriptionBn: string;
  descriptionEn: string;
  discountType: CouponDiscountType;
  discountValue: number;
  maxDiscountAmount?: number | null;
  minOrderAmount: number;
  usageLimit?: number | null;
  usedCount: number;
  perUserLimit?: number | null;
  firstOrderOnly: boolean;
  applicableCategories?: string[] | null;
  applicableProductIds?: string[] | null;
  allowedPaymentMethods?: string[] | null;
  startsAt?: string | null;
  expiresAt?: string | null;
  isPublic: boolean;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface OfferPopupConfig {
  id: number;
  titleBn: string;
  titleEn: string;
  subtitleBn: string;
  subtitleEn: string;
  badgeBn: string;
  badgeEn: string;
  imageUrl: string;
  buttonTextBn: string;
  buttonTextEn: string;
  buttonUrl: string;
  couponCode?: string | null;
  delaySeconds: number;
  showOncePerSession: boolean;
  startsAt?: string | null;
  expiresAt?: string | null;
  isActive: boolean;
  position: number;
  createdAt?: string;
  updatedAt?: string;
}
