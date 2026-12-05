import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  jsonb,
  numeric,
  pgTable,
  serial,
  text,
  timestamp,
  varchar,
} from 'drizzle-orm/pg-core';

// Users / Customers / Admins Table
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(), // Firebase Auth UID
  email: text('email').notNull(),
  displayName: text('display_name'),
  role: text('role').default('customer').notNull(), // 'admin' | 'customer'
  phone: text('phone'),
  address: text('address'),
  district: text('district'),
  passwordHash: text('password_hash'),
  status: text('status').default('active').notNull(), // 'active' | 'blocked'
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Categories Table
export const categories = pgTable('categories', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  nameBn: text('name_bn').notNull(),
  nameEn: text('name_en').notNull(),
  icon: text('icon').default('Package'),
  itemCount: integer('item_count').default(0).notNull(),
  position: integer('position').default(0).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Products Table
export const products = pgTable('products', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  nameBn: text('name_bn').notNull(),
  nameEn: text('name_en').notNull(),
  descriptionBn: text('description_bn').notNull(),
  descriptionEn: text('description_en').notNull(),
  categoryId: text('category_id').notNull(),
  categoryNameBn: text('category_name_bn').notNull(),
  categoryNameEn: text('category_name_en').notNull(),
  price: integer('price').notNull(), // in BDT
  compareAtPrice: integer('compare_at_price'),
  rating: numeric('rating', { precision: 3, scale: 2 }).default('4.80').notNull(),
  reviewCount: integer('review_count').default(0).notNull(),
  stock: integer('stock').default(50).notNull(),
  sku: text('sku').notNull().unique(),
  badgeBn: text('badge_bn'),
  badgeEn: text('badge_en'),
  image: text('image').notNull(),
  salesCount: integer('sales_count').default(0).notNull(),
  isNewArrival: boolean('is_new_arrival').default(false).notNull(),
  isTopSelling: boolean('is_top_selling').default(false).notNull(),
  isJustForYou: boolean('is_just_for_you').default(true).notNull(),
  colors: jsonb('colors'), // array of color/option1 strings
  sizes: jsonb('sizes'), // array of size/option2 strings
  option1LabelBn: text('option1_label_bn').default('কালার').notNull(),
  option1LabelEn: text('option1_label_en').default('Color').notNull(),
  option2LabelBn: text('option2_label_bn').default('সাইজ').notNull(),
  option2LabelEn: text('option2_label_en').default('Size').notNull(),
  totalSeen: integer('total_seen').default(0).notNull(),
  todaySeen: integer('today_seen').default(0).notNull(),
  showSeenStats: boolean('show_seen_stats').default(true).notNull(),
  variants: jsonb('variants'), // array of ProductVariant objects with specific price/stock
  images: jsonb('images'), // array of image URLs
  videoUrl: text('video_url'), // optional YouTube video URL
  productType: text('product_type').default('simple').notNull(), // 'simple' | 'bundle'
  bundleConfig: jsonb('bundle_config'), // Smart Bundle items, pricing, discount, custom qty & limits
  bulkDiscountConfig: jsonb('bulk_discount_config'), // Bulk Savings (Buy more save more) tiers
  customizationConfig: jsonb('customization_config'), // Customer image uploads & text note config
  metaTitle: text('meta_title'),
  metaDescription: text('meta_description'),
  metaKeywords: text('meta_keywords'),
  isDeleted: boolean('is_deleted').default(false).notNull(), // soft delete flag
  deletedAt: timestamp('deleted_at'), // soft delete timestamp
  position: integer('position').default(0).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Orders Table
export const orders = pgTable('orders', {
  id: serial('id').primaryKey(),
  orderNumber: text('order_number').notNull().unique(),
  customerName: text('customer_name').notNull(),
  customerPhone: text('customer_phone').notNull(),
  customerEmail: text('customer_email').notNull(),
  shippingAddress: text('shipping_address').notNull(),
  district: text('district').notNull(),
  items: jsonb('items').notNull(), // Snapshot of items array
  subtotal: integer('subtotal').notNull(),
  shippingFee: integer('shipping_fee').notNull(),
  discount: integer('discount').default(0).notNull(),
  couponCode: text('coupon_code'),
  total: integer('total').notNull(),
  paymentMethod: text('payment_method').notNull(), // bkash, nagad, rocket, bangla_qr, sslcommerz, cod
  paymentStatus: text('payment_status').default('pending').notNull(), // pending, paid, verified, failed, refunded
  orderStatus: text('order_status').default('confirmed').notNull(), // pending, confirmed, processing, shipped, delivered, cancelled
  transactionId: text('transaction_id'),
  paymentToken: text('payment_token'), // secure unique session token
  paymentDetails: jsonb('payment_details'), // gateway verification info
  courierCode: text('courier_code'),
  courierName: text('courier_name'),
  courierTrackingCode: text('courier_tracking_code'),
  courierConsignmentId: text('courier_consignment_id'),
  courierStatus: text('courier_status'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Dynamic Payment Gateways Table (Admin configurable with CRUD, active/deactive, and API keys)
export const paymentGateways = pgTable('payment_gateways', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(), // bkash, nagad, rocket, bangla_qr, sslcommerz, cod, stripe, etc.
  nameBn: text('name_bn').notNull(),
  nameEn: text('name_en').notNull(),
  descriptionBn: text('description_bn'),
  descriptionEn: text('description_en'),
  type: text('type').default('mobile_banking').notNull(), // mobile_banking, cards, qr_code, cod, card, bank
  isActive: boolean('is_active').default(true).notNull(),
  isSandbox: boolean('is_sandbox').default(true).notNull(), // Test / Sandbox mode vs Live
  merchantNumber: text('merchant_number'), // e.g. 017XXXXXXXX or Account number
  storeId: text('store_id'), // Store ID / Client ID / Merchant ID
  publicKey: text('public_key'), // App Key / Public API Key
  privateKey: text('private_key'), // App Secret / Secret API Key
  instructionsBn: text('instructions_bn'),
  instructionsEn: text('instructions_en'),
  chargePercent: numeric('charge_percent', { precision: 5, scale: 2 }).default('0.00').notNull(),
  position: integer('position').default(1).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Wishlists Table (Per-user persistent wishlist)
export const wishlists = pgTable('wishlists', {
  id: serial('id').primaryKey(),
  userId: text('user_id').notNull(), // Firebase Auth UID or customer identifier
  productId: text('product_id').notNull(), // Product ID
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Homepage Sections & Grid Layout Configuration (5/6/7/8 columns & list/grid mode)
export const homepageSections = pgTable('homepage_sections', {
  id: serial('id').primaryKey(),
  sectionKey: text('section_key').notNull().unique(),
  type: text('type').notNull(), // just_for_you, top_selling, new_arrivals, category_products
  titleBn: text('title_bn').notNull(),
  titleEn: text('title_en').notNull(),
  subtitleBn: text('subtitle_bn'),
  subtitleEn: text('subtitle_en'),
  showSubtitle: boolean('show_subtitle').default(true).notNull(),
  showProducts: boolean('show_products').default(true).notNull(),
  categoryId: text('category_id'),
  enabled: boolean('enabled').default(true).notNull(),
  displayMode: text('display_mode').default('grid').notNull(), // grid, list
  columns: integer('columns').default(6).notNull(), // 5, 6, 7, 8
  limitCount: integer('limit_count').default(12).notNull(),
  showViewAll: boolean('show_view_all').default(true).notNull(),
  position: integer('position').default(1).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Dynamic Theme Configuration
export const themeSettings = pgTable('theme_settings', {
  id: serial('id').primaryKey(),
  themeName: text('theme_name').default('Modern Emerald & Slate').notNull(),
  mode: text('mode').default('light').notNull(), // light, dark, system
  primaryColor: text('primary_color').default('#059669').notNull(),
  accentColor: text('accent_color').default('#d97706').notNull(),
  layoutMode: text('layout_mode').default('container').notNull(), // container, full
  containerMaxWidth: text('container_max_width').default('1440px').notNull(),
  cardStyle: text('card_style').default('bordered').notNull(),
  borderRadius: text('border_radius').default('rounded-xl').notNull(),
  typography: jsonb('typography'),
  elementColors: jsonb('element_colors'),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Dynamic Hero Banners Table (Admin configurable)
export const banners = pgTable('banners', {
  id: serial('id').primaryKey(),
  titleBn: text('title_bn').default('').notNull(),
  titleEn: text('title_en').default('').notNull(),
  subtitleBn: text('subtitle_bn'),
  subtitleEn: text('subtitle_en'),
  badgeBn: text('badge_bn'),
  badgeEn: text('badge_en'),
  imageUrl: text('image_url').notNull(),
  linkUrl: text('link_url').default('#store-sections'),
  buttonTextBn: text('button_text_bn').default('কালেকশন এক্সপ্লোর করুন'),
  buttonTextEn: text('button_text_en').default('Explore Collections'),
  imageOnly: boolean('image_only').default(false).notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  position: integer('position').default(1).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Store Settings, Branding, SEO & WhatsApp Notification Configuration Table
export const storeSettings = pgTable('store_settings', {
  id: serial('id').primaryKey(),
  logoUrl: text('logo_url'),
  faviconUrl: text('favicon_url'),
  storeNameBn: text('store_name_bn').default('আমারদোকান').notNull(),
  storeNameEn: text('store_name_en').default('AmarDokan').notNull(),
  storeSloganBn: text('store_slogan_bn').default('নেক্সট-জেন ই-কমার্স শপ').notNull(),
  storeSloganEn: text('store_slogan_en').default('Next-Gen E-Commerce').notNull(),
  metaTitleBn: text('meta_title_bn'),
  metaTitleEn: text('meta_title_en'),
  metaDescriptionBn: text('meta_description_bn'),
  metaDescriptionEn: text('meta_description_en'),
  metaKeywords: text('meta_keywords'),
  topBarNoticeBn: text('top_bar_notice_bn').default('⚡ সারা বাংলাদেশে ফ্রি ডেলিভারি (৳২৫০০+ অর্ডারে)').notNull(),
  topBarNoticeEn: text('top_bar_notice_en').default('⚡ Free Delivery Nationwide over ৳2,500').notNull(),
  topBarSubNoticeBn: text('top_bar_sub_notice_bn').default('bKash, Nagad, Rocket, Upay, Bangla QR ও SSLCommerz সাপোর্টেড').notNull(),
  topBarSubNoticeEn: text('top_bar_sub_notice_en').default('bKash, Nagad, Rocket, Upay, Bangla QR & SSLCommerz Supported').notNull(),
  adminWhatsappNumbers: text('admin_whatsapp_numbers').default('01712345678, 01812345678').notNull(),
  isWhatsappEnabled: boolean('is_whatsapp_enabled').default(true).notNull(),
  autoOpenWhatsapp: boolean('auto_open_whatsapp').default(true).notNull(),
  isProductZoomEnabled: boolean('is_product_zoom_enabled').default(true).notNull(),
  isSocialLoginEnabled: boolean('is_social_login_enabled').default(true).notNull(),
  isGoogleLoginEnabled: boolean('is_google_login_enabled').default(true).notNull(),
  isFacebookLoginEnabled: boolean('is_facebook_login_enabled').default(true).notNull(),
  isAppleLoginEnabled: boolean('is_apple_login_enabled').default(true).notNull(),
  googleAnalyticsId: text('google_analytics_id'),
  isGoogleAnalyticsEnabled: boolean('is_google_analytics_enabled').default(false).notNull(),
  facebookPixelId: text('facebook_pixel_id'),
  isFacebookPixelEnabled: boolean('is_facebook_pixel_enabled').default(false).notNull(),
  isSmsEnabled: boolean('is_sms_enabled').default(true).notNull(),
  smsProvider: text('sms_provider').default('bulksmsbd').notNull(),
  smsApiUrl: text('sms_api_url'),
  smsSenderId: text('sms_sender_id'),
  smsAccountSid: text('sms_account_sid'),
  smsApiKey: text('sms_api_key'),
  smsApiSecret: text('sms_api_secret'),
  whatsappProvider: text('whatsapp_provider').default('meta_cloud').notNull(),
  whatsappPhoneNumberId: text('whatsapp_phone_number_id'),
  whatsappApiUrl: text('whatsapp_api_url'),
  whatsappApiToken: text('whatsapp_api_token'),
  whatsappNotifyAdmin: boolean('whatsapp_notify_admin').default(false).notNull(),
  isEmailEnabled: boolean('is_email_enabled').default(true).notNull(),
  smtpHost: text('smtp_host'),
  smtpPort: integer('smtp_port').default(587).notNull(),
  smtpEncryption: text('smtp_encryption').default('tls').notNull(),
  smtpUser: text('smtp_user'),
  smtpPass: text('smtp_pass'),
  smtpFromEmail: text('smtp_from_email'),
  smtpFromName: text('smtp_from_name'),
  smtpReplyTo: text('smtp_reply_to'),
  orderNotificationRules: jsonb('order_notification_rules'),
  isCouponEnabled: boolean('is_coupon_enabled').default(true).notNull(),
  isOfferPopupEnabled: boolean('is_offer_popup_enabled').default(true).notNull(),
  isBundleEnabled: boolean('is_bundle_enabled').default(true).notNull(),
  isBulkSavingsEnabled: boolean('is_bulk_savings_enabled').default(true).notNull(),
  isTrustBadgeEnabled: boolean('is_trust_badge_enabled').default(true).notNull(),
  isCustomizationEnabled: boolean('is_customization_enabled').default(true).notNull(),
  isDirectWhatsappOrderEnabled: boolean('is_direct_whatsapp_order_enabled').default(true).notNull(),
  directWhatsappOrderNumber: text('direct_whatsapp_order_number'),
  directWhatsappOrderLabelBn: text('direct_whatsapp_order_label_bn').default('হোয়াটসঅ্যাপে সরাসরি অর্ডার').notNull(),
  directWhatsappOrderLabelEn: text('direct_whatsapp_order_label_en').default('Direct WhatsApp Order').notNull(),
  directWhatsappOrderTemplateBn: text('direct_whatsapp_order_template_bn'),
  directWhatsappOrderTemplateEn: text('direct_whatsapp_order_template_en'),
  isLowStockAlertsEnabled: boolean('is_low_stock_alerts_enabled').default(true).notNull(),
  lowStockThreshold: integer('low_stock_threshold').default(5).notNull(),
  trustBadgeTitleBn: text('trust_badge_title_bn').default('১০০% নিরাপদ ও সুরক্ষিত চেকআউট গ্যারান্টি').notNull(),
  trustBadgeTitleEn: text('trust_badge_title_en').default('Guaranteed Safe Checkout').notNull(),
  trustBadgeSubtitleBn: text('trust_badge_subtitle_bn').default('২৫৬-বিট SSL এনক্রিপ্টেড পেমেন্ট · ১০০% জেনুইন পণ্য ও মানি-ব্যাক সুরক্ষা').notNull(),
  trustBadgeSubtitleEn: text('trust_badge_subtitle_en').default('256-Bit SSL Encrypted Payment · 100% Authentic Products & Buyer Protection').notNull(),
  senderName: text('sender_name').default('AmarDokan Online Store').notNull(),
  supportPhone: text('support_phone').default('09612-000000').notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Notification Delivery Logs Table (SMS, WhatsApp, Email audit trail)
export const notificationLogs = pgTable('notification_logs', {
  id: serial('id').primaryKey(),
  orderId: integer('order_id'),
  orderNumber: text('order_number').notNull(),
  orderStatus: text('order_status').notNull(),
  channel: text('channel').notNull(), // sms | whatsapp | email
  recipient: text('recipient').notNull(),
  subject: text('subject'),
  message: text('message').notNull(),
  deliveryStatus: text('delivery_status').default('simulated').notNull(), // sent | simulated | skipped | failed
  provider: text('provider'),
  errorMessage: text('error_message'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Automated Admin Low-Stock Alerts Table
export const lowStockAlerts = pgTable('low_stock_alerts', {
  id: serial('id').primaryKey(),
  productId: integer('product_id').notNull(),
  productNameBn: text('product_name_bn').notNull(),
  productNameEn: text('product_name_en').notNull(),
  sku: text('sku').notNull(),
  productImage: text('product_image'),
  currentStock: integer('current_stock').notNull(),
  threshold: integer('threshold').notNull(),
  severity: text('severity').default('low_stock').notNull(), // out_of_stock | low_stock
  triggerSource: text('trigger_source').default('order').notNull(), // order | manual_update | threshold_change | scan
  triggerOrderNumber: text('trigger_order_number'),
  isRead: boolean('is_read').default(false).notNull(),
  isResolved: boolean('is_resolved').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Delivery Districts & Dynamic Shipping Rates Table (Admin CRUD)
export const deliveryDistricts = pgTable('delivery_districts', {
  id: serial('id').primaryKey(),
  nameBn: text('name_bn').notNull(),
  nameEn: text('name_en').notNull(),
  deliveryCharge: integer('delivery_charge').default(120).notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  position: integer('position').default(1).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Extensible Courier Partners Registry (Steadfast + Future Couriers: Pathao, RedX, Paperfly, Custom)
export const courierProviders = pgTable('courier_providers', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(), // e.g., 'steadfast', 'pathao', 'redx', 'paperfly', 'custom'
  adapterType: text('adapter_type').default('steadfast').notNull(), // 'steadfast' | 'custom_webhook' | future adapters
  nameBn: text('name_bn').notNull(),
  nameEn: text('name_en').notNull(),
  baseUrl: text('base_url').notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  isDefault: boolean('is_default').default(false).notNull(),
  apiKey: text('api_key'), // Server-side only (NEVER returned in public/client responses)
  apiSecret: text('api_secret'), // Server-side only (NEVER returned in public/client responses)
  merchantId: text('merchant_id'),
  username: text('username'),
  extraConfig: jsonb('extra_config'),
  position: integer('position').default(1).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Courier Shipments & Tracking Audit Table
export const courierShipments = pgTable('courier_shipments', {
  id: serial('id').primaryKey(),
  orderId: integer('order_id').notNull(),
  orderNumber: text('order_number').notNull(),
  courierCode: text('courier_code').notNull(),
  courierName: text('courier_name').notNull(),
  consignmentId: text('consignment_id'),
  trackingCode: text('tracking_code'),
  invoice: text('invoice').notNull(),
  recipientName: text('recipient_name').notNull(),
  recipientPhone: text('recipient_phone').notNull(),
  recipientAddress: text('recipient_address').notNull(),
  codAmount: integer('cod_amount').default(0).notNull(),
  deliveryStatus: text('delivery_status').default('pending').notNull(),
  deliveryNote: text('delivery_note'),
  isSimulated: boolean('is_simulated').default(false).notNull(),
  courierPayload: jsonb('courier_payload'),
  lastSyncedAt: timestamp('last_synced_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// FAQ Items Table (Admin CRUD + Sorting + Active/Inactive)
export const faqItems = pgTable('faq_items', {
  id: serial('id').primaryKey(),
  categoryBn: text('category_bn').default('সাধারণ').notNull(),
  categoryEn: text('category_en').default('General').notNull(),
  questionBn: text('question_bn').notNull(),
  questionEn: text('question_en').notNull(),
  answerBn: text('answer_bn').notNull(),
  answerEn: text('answer_en').notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  position: integer('position').default(1).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Legal & Content Pages Table (Terms & Conditions, etc.)
export const legalPages = pgTable('legal_pages', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  titleBn: text('title_bn').notNull(),
  titleEn: text('title_en').notNull(),
  subtitleBn: text('subtitle_bn').default('').notNull(),
  subtitleEn: text('subtitle_en').default('').notNull(),
  lastUpdatedTextBn: text('last_updated_text_bn').default('সর্বশেষ হালনাগাদ: ২০২৬').notNull(),
  lastUpdatedTextEn: text('last_updated_text_en').default('Last Updated: 2026').notNull(),
  sections: jsonb('sections').notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Coupons Management Table
export const coupons = pgTable('coupons', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  titleBn: text('title_bn').default('').notNull(),
  titleEn: text('title_en').default('').notNull(),
  descriptionBn: text('description_bn').default('').notNull(),
  descriptionEn: text('description_en').default('').notNull(),
  discountType: text('discount_type').default('percentage').notNull(), // 'percentage' | 'fixed' | 'free_shipping'
  discountValue: integer('discount_value').default(0).notNull(),
  maxDiscountAmount: integer('max_discount_amount'),
  minOrderAmount: integer('min_order_amount').default(0).notNull(),
  usageLimit: integer('usage_limit'),
  usedCount: integer('used_count').default(0).notNull(),
  perUserLimit: integer('per_user_limit'),
  firstOrderOnly: boolean('first_order_only').default(false).notNull(),
  applicableCategories: jsonb('applicable_categories'),
  applicableProductIds: jsonb('applicable_product_ids'),
  allowedPaymentMethods: jsonb('allowed_payment_methods'),
  startsAt: timestamp('starts_at'),
  expiresAt: timestamp('expires_at'),
  isPublic: boolean('is_public').default(true).notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Offer Popups Management Table
export const offerPopups = pgTable('offer_popups', {
  id: serial('id').primaryKey(),
  titleBn: text('title_bn').default('').notNull(),
  titleEn: text('title_en').default('').notNull(),
  subtitleBn: text('subtitle_bn').default('').notNull(),
  subtitleEn: text('subtitle_en').default('').notNull(),
  badgeBn: text('badge_bn').default('').notNull(),
  badgeEn: text('badge_en').default('').notNull(),
  imageUrl: text('image_url').default('').notNull(),
  buttonTextBn: text('button_text_bn').default('অফারটি নিন').notNull(),
  buttonTextEn: text('button_text_en').default('Get Offer').notNull(),
  buttonUrl: text('button_url').default('#store-sections').notNull(),
  couponCode: text('coupon_code'),
  delaySeconds: integer('delay_seconds').default(2).notNull(),
  showOncePerSession: boolean('show_once_per_session').default(true).notNull(),
  startsAt: timestamp('starts_at'),
  expiresAt: timestamp('expires_at'),
  isActive: boolean('is_active').default(true).notNull(),
  position: integer('position').default(1).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});
