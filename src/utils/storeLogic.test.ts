import test from 'node:test';
import assert from 'node:assert/strict';
import {
  filterOrdersForUser,
  resolveStorefrontContainerClass,
  resolveVariantGroupLabel,
  resolveViewFromUrl,
  translateOrderStatus,
  translateVariantValue,
} from './localization';
import { buildPrintableInvoiceBodyHtml, buildPrintableInvoiceHtml } from './invoicePrint';
import {
  isFacebookPixelActive,
  isGoogleAnalyticsActive,
  normalizeTrackingId,
} from './analytics';
import {
  assignUniqueListKeys,
  buildCategorySlug,
  dedupeByKey,
  deductVariantAndProductStock,
  formatDistrictOptionValue,
  getEnabledSocialProviders,
  getUniqueListKey,
  resolveDefaultLanguage,
  resolveDistrictShippingFee,
  sanitizeEntityId,
  sortCategoriesByPosition,
  sortDistrictsByPosition,
  sortPaymentGatewaysByPosition,
  sortProductsByCategoryAndPosition,
  sortProductsWithinCategory,
} from './inventory';
import {
  buildDynamicThemeCss,
  buildThemeColorScale,
  DEFAULT_ELEMENT_COLORS,
  DEFAULT_TYPOGRAPHY,
  mergeThemeElementColors,
  mergeThemeTypography,
  normalizeHexColor,
} from './themePalette';
import { Order, StoreSettings, UserProfile } from '../types/ecommerce';
import {
  DEFAULT_CUSTOMIZATION_CONFIG,
  getCustomizationSignature,
  isProductCustomizationActive,
  isValidCustomImageUrl,
  sanitizeCartItemCustomization,
  sanitizeCustomizationConfig,
  validateRequiredCustomization,
} from './customization';
import {
  buildDirectWhatsappOrderMessage,
  buildDirectWhatsappOrderUrl,
  getDirectWhatsappButtonLabel,
  isDirectWhatsappOrderEnabled,
  normalizeWhatsappPhone,
  resolveInitialWhatsappCustomerInfo,
} from './whatsappOrder';

test('translateVariantValue translates parenthetical BN (EN) and color dictionary keys', () => {
  assert.equal(translateVariantValue('কালো (Black)', 'bn', 'color'), 'কালো');
  assert.equal(translateVariantValue('কালো (Black)', 'en', 'color'), 'Black');
  assert.equal(translateVariantValue('Navy Blue', 'bn', 'color'), 'নেভি ব্লু');
  assert.equal(translateVariantValue('Navy Blue', 'en', 'color'), 'Navy Blue');
  assert.equal(translateVariantValue('কালো', 'en', 'color'), 'Black');
  assert.equal(translateVariantValue('Free Size', 'bn', 'size'), 'ফ্রি সাইজ');
  assert.equal(translateVariantValue('XL', 'en', 'size'), 'XL');
});

test('translateOrderStatus translates statuses into Bengali and English', () => {
  assert.equal(translateOrderStatus('confirmed', 'bn'), 'নিশ্চিত');
  assert.equal(translateOrderStatus('confirmed', 'en'), 'Confirmed');
  assert.equal(translateOrderStatus('shipped', 'bn'), 'ডেলিভারির পথে');
  assert.equal(translateOrderStatus('delivered', 'en'), 'Delivered');
});

test('resolveViewFromUrl routes /admin and #admin separately from storefront', () => {
  assert.equal(resolveViewFromUrl('#admin', '/'), 'admin');
  assert.equal(resolveViewFromUrl('', '/admin'), 'admin');
  assert.equal(resolveViewFromUrl('', '/admin/dashboard'), 'admin');
  assert.equal(resolveViewFromUrl('#orders', '/'), 'orders');
  assert.equal(resolveViewFromUrl('#order-success', '/'), 'order-success');
  assert.equal(resolveViewFromUrl('#payment-gateway', '/'), 'payment-gateway');
  assert.equal(resolveViewFromUrl('', '/'), 'store');
});

test('filterOrdersForUser isolates customer orders and guest session orders', () => {
  const sampleOrders: Order[] = [
    {
      id: '1',
      orderNumber: 'BD-100001',
      customerName: 'Alice',
      customerPhone: '01711111111',
      customerEmail: 'alice@example.com',
      shippingAddress: 'Dhaka',
      district: 'Dhaka',
      items: [],
      subtotal: 1000,
      shippingFee: 60,
      discount: 0,
      total: 1060,
      paymentMethod: 'cod',
      paymentStatus: 'pending',
      orderStatus: 'confirmed',
      createdAt: '2026-11-14T10:00:00Z',
    },
    {
      id: '2',
      orderNumber: 'BD-100002',
      customerName: 'Bob',
      customerPhone: '01822222222',
      customerEmail: 'bob@example.com',
      shippingAddress: 'Sylhet',
      district: 'Sylhet',
      items: [],
      subtotal: 2000,
      shippingFee: 120,
      discount: 0,
      total: 2120,
      paymentMethod: 'bkash',
      paymentStatus: 'paid',
      orderStatus: 'confirmed',
      createdAt: '2026-11-14T11:00:00Z',
    },
  ];

  const customerUser: UserProfile = {
    uid: 'u1',
    email: 'alice@example.com',
    displayName: 'Alice',
    role: 'customer',
  };

  // Logged-in customer only sees her own order
  const aliceOrders = filterOrdersForUser({
    orders: sampleOrders,
    user: customerUser,
    searchQuery: '',
  });
  assert.equal(aliceOrders.length, 1);
  assert.equal(aliceOrders[0].orderNumber, 'BD-100001');

  // Guest without search only sees session-placed orders
  const guestOrdersEmpty = filterOrdersForUser({
    orders: sampleOrders,
    user: null,
    searchQuery: '',
    sessionOrderNumbers: [],
  });
  assert.equal(guestOrdersEmpty.length, 0);

  const guestSessionOrder = filterOrdersForUser({
    orders: sampleOrders,
    user: null,
    searchQuery: '',
    sessionOrderNumbers: ['BD-100002'],
  });
  assert.equal(guestSessionOrder.length, 1);
  assert.equal(guestSessionOrder[0].orderNumber, 'BD-100002');

  // Guest searching by order number finds the matching order
  const guestSearch = filterOrdersForUser({
    orders: sampleOrders,
    user: null,
    searchQuery: 'BD-100001',
  });
  assert.equal(guestSearch.length, 1);
  assert.equal(guestSearch[0].customerName, 'Alice');
});

test('buildPrintableInvoiceHtml renders dynamic branding and bilingual EN/BN content', () => {
  const settings: StoreSettings = {
    id: 1,
    storeNameBn: 'টেস্ট স্টোর',
    storeNameEn: 'Test Store BD',
    storeSloganBn: 'সেরা শপ',
    storeSloganEn: 'Best Online Shop',
    topBarNoticeBn: '',
    topBarNoticeEn: '',
    topBarSubNoticeBn: '',
    topBarSubNoticeEn: '',
    adminWhatsappNumbers: '01700000000',
    isWhatsappEnabled: true,
    autoOpenWhatsapp: false,
    senderName: 'Test Store BD',
    supportPhone: '01999-888777',
  };

  const order: Order = {
    id: '9',
    orderNumber: 'BD-555666',
    customerName: 'Kamal Hasan',
    customerPhone: '01712345678',
    customerEmail: 'kamal@example.com',
    shippingAddress: 'Mirpur, Dhaka',
    district: 'Dhaka',
    items: [
      {
        product: {
          id: '10',
          slug: 'tshirt',
          name: { bn: 'প্রিমিয়াম টি-শার্ট', en: 'Premium T-Shirt' },
          description: { bn: 'বর্ণনা', en: 'Desc' },
          category: 'fashion',
          categoryName: { bn: 'ফ্যাশন', en: 'Fashion' },
          price: 1200,
          rating: 4.9,
          reviewCount: 50,
          stock: 20,
          sku: 'TS-01',
          image: 'https://example.com/img.jpg',
          salesCount: 100,
          createdAt: '2026-11-14T10:00:00Z',
        },
        quantity: 2,
        selectedColor: 'কালো (Black)',
        selectedSize: 'XL',
        unitPrice: 1350,
      },
    ],
    subtotal: 2700,
    shippingFee: 60,
    discount: 0,
    total: 2760,
    paymentMethod: 'bkash',
    paymentStatus: 'paid',
    orderStatus: 'confirmed',
    transactionId: 'TRX12345',
    createdAt: '2026-11-14T10:00:00Z',
  };

  const htmlEn = buildPrintableInvoiceHtml(order, settings, 'en');
  assert.ok(htmlEn.includes('Test Store BD'));
  assert.ok(htmlEn.includes('01999-888777'));
  assert.ok(htmlEn.includes('Premium T-Shirt'));
  assert.ok(htmlEn.includes('Color: Black'));
  assert.ok(htmlEn.includes('Grand Total:'));

  const htmlBn = buildPrintableInvoiceHtml(order, settings, 'bn');
  assert.ok(htmlBn.includes('টেস্ট স্টোর'));
  assert.ok(htmlBn.includes('প্রিমিয়াম টি-শার্ট'));
  assert.ok(htmlBn.includes('কালার: কালো'));
  assert.ok(htmlBn.includes('সর্বমোট (Grand Total):'));

  const bodyEn = buildPrintableInvoiceBodyHtml(order, settings, 'en');
  assert.ok(bodyEn.includes('amardokan-sheet'));
  assert.ok(!bodyEn.includes('<!doctype html>'));
  assert.ok(bodyEn.includes('INVOICE #BD-555666'));
});

test('resolveDefaultLanguage defaults to English unless explicitly set to bn', () => {
  assert.equal(resolveDefaultLanguage(undefined), 'en');
  assert.equal(resolveDefaultLanguage(null), 'en');
  assert.equal(resolveDefaultLanguage(''), 'en');
  assert.equal(resolveDefaultLanguage('en'), 'en');
  assert.equal(resolveDefaultLanguage('bn'), 'bn');
});

test('deductVariantAndProductStock matches variants case-insensitively and syncs stock & salesCount', () => {
  const variants = [
    { id: 'v1', color: 'Black', size: 'M', price: 750, stock: 10 },
    { id: 'v2', color: 'Navy Blue', size: 'XL', price: 850, stock: 5 },
  ];

  const res = deductVariantAndProductStock({
    currentStock: 15,
    currentSalesCount: 40,
    variants,
    item: {
      quantity: 3,
      selectedColor: '  navy blue ',
      selectedSize: 'xl',
    },
  });

  assert.equal(res.salesCount, 43);
  assert.equal(res.stock, 12);
  assert.equal(res.variants?.[0].stock, 10);
  assert.equal(res.variants?.[1].stock, 2);

  // Non-variant product clamps stock at 0
  const simpleRes = deductVariantAndProductStock({
    currentStock: 2,
    currentSalesCount: 10,
    variants: [],
    item: { quantity: 5 },
  });
  assert.equal(simpleRes.stock, 0);
  assert.equal(simpleRes.salesCount, 15);
});

test('normalizeHexColor and buildThemeColorScale generate full 50-950 hex palette', () => {
  assert.equal(normalizeHexColor('2563EB', '#059669'), '#2563eb');
  assert.equal(normalizeHexColor('#abc', '#059669'), '#aabbcc');
  assert.equal(normalizeHexColor('invalid', '#059669'), '#059669');

  const scale = buildThemeColorScale('#2563eb');
  assert.equal(scale[600], '#2563eb');
  assert.match(scale[50], /^#[0-9a-f]{6}$/);
  assert.match(scale[950], /^#[0-9a-f]{6}$/);
  assert.notEqual(scale[50], scale[600]);
  assert.notEqual(scale[950], scale[600]);
});

test('sortCategoriesByPosition and sortProductsByCategoryAndPosition order categories and products cleanly', () => {
  const cats = [
    { id: 'fashion', slug: 'fashion', position: 2 },
    { id: 'electronics', slug: 'electronics', position: 1 },
    { id: 'home', slug: 'home', position: 3 },
  ];
  const sortedCats = sortCategoriesByPosition(cats);
  assert.deepEqual(sortedCats.map(c => c.slug), ['electronics', 'fashion', 'home']);

  const prods = [
    { id: 'p1', category: 'fashion', position: 2 },
    { id: 'p2', category: 'electronics', position: 2 },
    { id: 'p3', category: 'fashion', position: 1 },
    { id: 'p4', category: 'electronics', position: 1 },
    { id: 'p5', category: 'home', position: 1 },
  ];

  const fashionSorted = sortProductsWithinCategory(prods, 'fashion');
  assert.deepEqual(fashionSorted.map(p => p.id), ['p3', 'p1']);

  const globalSorted = sortProductsByCategoryAndPosition(prods, cats);
  assert.deepEqual(globalSorted.map(p => p.id), ['p4', 'p2', 'p3', 'p1', 'p5']);
});

import {
  getPredictiveSearchResults,
  matchesProductSearch,
  splitHighlightSegments,
} from './predictiveSearch';
import { Category, Product } from '../types/ecommerce';

test('getPredictiveSearchResults ranks matching categories and products and excludes deleted items', () => {
  const categories: Category[] = [
    { id: 'electronics', slug: 'electronics', name: { bn: 'ইলেকট্রনিক্স', en: 'Electronics & Gadgets' }, itemCount: 5, icon: 'cpu' },
    { id: 'fashion', slug: 'fashion', name: { bn: 'ফ্যাশন ও লাইফস্টাইল', en: 'Fashion & Lifestyle' }, itemCount: 4, icon: 'shirt' },
  ];

  const products: Product[] = [
    {
      id: 'p1',
      slug: 'smart-watch',
      name: { bn: 'স্মার্ট ওয়াচ', en: 'Titan Sport Smartwatch' },
      description: { bn: 'ওয়াটারপ্রুফ স্মার্টওয়াচ', en: 'AMOLED GPS watch' },
      category: 'electronics',
      categoryName: { bn: 'ইলেকট্রনিক্স', en: 'Electronics & Gadgets' },
      price: 5290,
      rating: 4.9,
      reviewCount: 96,
      stock: 19,
      sku: 'SW-TITAN-01',
      image: '',
      salesCount: 1200,
      createdAt: '2026-11-14T10:00:00Z',
    },
    {
      id: 'p2',
      slug: 'smart-deleted',
      name: { bn: 'ডিলিটেড স্মার্ট', en: 'Smart Deleted Watch' },
      description: { bn: 'নেই', en: 'Deleted item' },
      category: 'electronics',
      categoryName: { bn: 'ইলেকট্রনিক্স', en: 'Electronics & Gadgets' },
      price: 999,
      rating: 4.5,
      reviewCount: 2,
      stock: 0,
      sku: 'DEL-01',
      image: '',
      salesCount: 0,
      isDeleted: true,
      createdAt: '2026-11-14T10:00:00Z',
    },
    {
      id: 'p3',
      slug: 'cotton-panjabi',
      name: { bn: 'কটন পাঞ্জাবি', en: 'Embroidered Cotton Panjabi' },
      description: { bn: 'হ্যান্ডক্রাফটেড পাঞ্জাবি', en: 'Premium smart casual cotton panjabi' },
      category: 'fashion',
      categoryName: { bn: 'ফ্যাশন ও লাইফস্টাইল', en: 'Fashion & Lifestyle' },
      price: 2850,
      rating: 4.7,
      reviewCount: 68,
      stock: 35,
      sku: 'PJ-01',
      metaKeywords: 'panjabi, eid, smart wear',
      image: '',
      salesCount: 420,
      createdAt: '2026-11-14T10:00:00Z',
    },
  ];

  // Product name match ranks above keyword/description match, deleted items excluded
  const smartRes = getPredictiveSearchResults({
    query: 'smart',
    products,
    categories,
    lang: 'en',
  });
  assert.equal(smartRes.products.length, 2);
  assert.equal(smartRes.products[0].product.id, 'p1');
  assert.equal(smartRes.products[1].product.id, 'p3');

  // Category prefix match works in EN & BN
  const catRes = getPredictiveSearchResults({
    query: 'elec',
    products,
    categories,
    lang: 'en',
  });
  assert.equal(catRes.categories.length, 1);
  assert.equal(catRes.categories[0].category.id, 'electronics');

  const bnCatRes = getPredictiveSearchResults({
    query: 'ফ্যাশন',
    products,
    categories,
    lang: 'bn',
  });
  assert.equal(bnCatRes.categories.length, 1);
  assert.equal(bnCatRes.categories[0].category.id, 'fashion');

  // SKU match
  assert.equal(matchesProductSearch(products[0], 'SW-TITAN'), true);
  assert.equal(matchesProductSearch(products[2], 'SW-TITAN'), false);
});

test('splitHighlightSegments splits matched query case-insensitively', () => {
  const segs = splitHighlightSegments('Titan Sport Smartwatch', 'smart');
  assert.deepEqual(segs, [
    { text: 'Titan Sport ', matched: false },
    { text: 'Smart', matched: true },
    { text: 'watch', matched: false },
  ]);
});

test('mergeThemeTypography clamps values and preserves defaults across breakpoints', () => {
  const defaults = mergeThemeTypography(undefined);
  assert.deepEqual(defaults, DEFAULT_TYPOGRAPHY);
  assert.equal(defaults.desktop.h1, 24);
  assert.equal(defaults.desktop.p, 14);
  assert.equal(defaults.tablet.h1, 22);
  assert.equal(defaults.tablet.p, 13);
  assert.equal(defaults.mobile.h1, 20);
  assert.equal(defaults.mobile.p, 12);

  const partial = mergeThemeTypography({
    desktop: { h1: 120, h2: 26, h3: 18, h4: 16, p: 4 },
  });
  assert.equal(partial.desktop.h1, 72); // clamped max
  assert.equal(partial.desktop.p, 10);  // clamped min
  assert.equal(partial.desktop.h2, 26);
  assert.equal(partial.tablet.h1, 22);  // untouched default
});

test('mergeThemeElementColors normalizes hex values and falls back safely', () => {
  const merged = mergeThemeElementColors({
    buttonBgColor: '2563EB',
    productTagTextColor: '#abc',
    footerHeadingColor: 'not-a-color',
  });
  assert.equal(merged.buttonBgColor, '#2563eb');
  assert.equal(merged.productTagTextColor, '#aabbcc');
  assert.equal(merged.footerHeadingColor, DEFAULT_ELEMENT_COLORS.footerHeadingColor);
  assert.equal(merged.headerHeadingColor, DEFAULT_ELEMENT_COLORS.headerHeadingColor);
});

test('buildDynamicThemeCss outputs breakpoint media queries and dark-mode header color handling', () => {
  const lightCss = buildDynamicThemeCss({
    mode: 'light',
    typography: {
      desktop: { h1: 28, h2: 22, h3: 18, h4: 16, p: 15 },
      tablet: { h1: 24, h2: 19, h3: 16, h4: 14, p: 13 },
      mobile: { h1: 20, h2: 17, h3: 14, h4: 13, p: 12 },
    },
    elementColors: {
      buttonBgColor: '#1d4ed8',
      buttonTextColor: '#fef08a',
      productTagBgColor: '#be123c',
      productTagTextColor: '#ffffff',
      footerHeadingColor: '#38bdf8',
      footerTextColor: '#cbd5e1',
    },
  });

  assert.ok(lightCss.includes('.storefront-themed h1 { font-size: 20px; }'));
  assert.ok(lightCss.includes('@media (min-width: 575px)'));
  assert.ok(lightCss.includes('.storefront-themed h1 { font-size: 24px; }'));
  assert.ok(lightCss.includes('@media (min-width: 1200px)'));
  assert.ok(lightCss.includes('.storefront-themed h1 { font-size: 28px; }'));
  assert.ok(lightCss.includes('.storefront-themed h1.storefront-hero-heading { width: 650px; max-width: 100%; font-size: 42px; line-height: 1.16; }'));
  assert.ok(lightCss.includes('background-color: #1d4ed8;'));
  assert.ok(lightCss.includes('color: #fef08a;'));
  assert.ok(lightCss.includes('background-color: #be123c;'));
  assert.ok(lightCss.includes('color: #38bdf8;'));
  assert.ok(lightCss.includes('color: #cbd5e1;'));
  assert.ok(lightCss.includes('.storefront-themed .storefront-header-heading { color: #0f172a; }'));

  // In dark mode with default headerHeadingColor, auto-flips to #ffffff
  const darkCss = buildDynamicThemeCss({ mode: 'dark' });
  assert.ok(darkCss.includes('.storefront-themed .storefront-header-heading { color: #ffffff; }'));
});

import {
  calculateMagnifierPosition,
  clampPanOffset,
  clampPopupZoomScale,
  shouldEnableProductZoom,
  stepPopupZoom,
} from './detailZoom';

test('calculateMagnifierPosition clamps lens inside container and maps edge-to-edge zoom positions', () => {
  const rect = { left: 100, top: 50, width: 400, height: 400 };

  // Center pointer aligns lens and background cleanly at 50%
  const center = calculateMagnifierPosition({
    clientX: 300,
    clientY: 250,
    rect,
    zoomFactor: 2.5,
  });
  assert.equal(center.pointerXPct, 50);
  assert.equal(center.pointerYPct, 50);
  assert.equal(center.bgPosXPct, 50);
  assert.equal(center.bgPosYPct, 50);
  assert.equal(center.bgSizePct, 250);
  assert.equal(center.lensWidthPct, 40);
  assert.equal(center.lensLeftPct, 30);

  // Far top-left corner clamps lens at 0% and bgPos at 0%
  const topLeft = calculateMagnifierPosition({
    clientX: 90,
    clientY: 40,
    rect,
    zoomFactor: 2.5,
  });
  assert.equal(topLeft.lensLeftPct, 0);
  assert.equal(topLeft.lensTopPct, 0);
  assert.equal(topLeft.bgPosXPct, 0);
  assert.equal(topLeft.bgPosYPct, 0);

  // Far bottom-right clamps lens inside container without overflow
  const bottomRight = calculateMagnifierPosition({
    clientX: 520,
    clientY: 480,
    rect,
    zoomFactor: 2.5,
  });
  assert.equal(Number((bottomRight.lensLeftPct + bottomRight.lensWidthPct).toFixed(2)), 100);
  assert.equal(bottomRight.bgPosXPct, 100);
  assert.equal(bottomRight.bgPosYPct, 100);
});

test('popup zoom scale, step, pan clamp, and admin toggle helpers behave deterministically', () => {
  assert.equal(clampPopupZoomScale(0.4), 1);
  assert.equal(clampPopupZoomScale(5), 3);
  assert.equal(stepPopupZoom(1, 0.5), 1.5);
  assert.equal(stepPopupZoom(2.5, 1), 3);
  assert.equal(stepPopupZoom(1.2, -0.5), 1);

  assert.deepEqual(
    clampPanOffset({ x: 120, y: -90, scale: 1, containerWidth: 500, containerHeight: 500 }),
    { x: 0, y: 0 }
  );
  assert.deepEqual(
    clampPanOffset({ x: 999, y: -999, scale: 2, containerWidth: 500, containerHeight: 400 }),
    { x: 250, y: -200 }
  );

  assert.equal(shouldEnableProductZoom(null), true);
  assert.equal(shouldEnableProductZoom({ isProductZoomEnabled: true }), true);
  assert.equal(shouldEnableProductZoom({ isProductZoomEnabled: false }), false);
});

test('resolveStorefrontContainerClass toggles full screen width vs 1440px container', () => {
  assert.equal(resolveStorefrontContainerClass('full'), 'max-w-full');
  assert.equal(resolveStorefrontContainerClass('container'), 'max-w-[1440px]');
  assert.equal(resolveStorefrontContainerClass(undefined), 'max-w-[1440px]');
});

test('resolveVariantGroupLabel returns custom dynamic option group names or sensible defaults', () => {
  assert.equal(resolveVariantGroupLabel({ bn: 'র‍্যাম', en: 'RAM' }, 'কালার', 'Color', 'en'), 'RAM');
  assert.equal(resolveVariantGroupLabel({ bn: 'র‍্যাম', en: 'RAM' }, 'কালার', 'Color', 'bn'), 'র‍্যাম');
  assert.equal(resolveVariantGroupLabel({ bn: '', en: 'Storage' }, 'সাইজ', 'Size', 'bn'), 'Storage');
  assert.equal(resolveVariantGroupLabel(undefined, 'সাইজ', 'Size', 'en'), 'Size');
  assert.equal(resolveVariantGroupLabel(undefined, 'কালার', 'Color', 'bn'), 'কালার');
});

test('buildPrintableInvoiceBodyHtml renders dynamic option1/option2 labels safely', () => {
  const html = buildPrintableInvoiceBodyHtml(
    {
      id: 'ord-dyn',
      orderNumber: 'BD-999001',
      customerName: 'Nadia Rahman',
      customerPhone: '01700000000',
      customerEmail: 'nadia@example.com',
      shippingAddress: 'Uttara Sector 7',
      district: 'Dhaka',
      items: [
        {
          product: {
            id: 'p-phone',
            slug: 'galaxy-phone',
            name: { bn: 'গ্যালাক্সি ফোন', en: 'Galaxy Phone' },
            description: { bn: '', en: '' },
            category: 'electronics',
            categoryName: { bn: 'ইলেকট্রনিক্স', en: 'Electronics' },
            price: 25000,
            rating: 4.9,
            reviewCount: 10,
            stock: 5,
            sku: 'PHN-1',
            image: '/img.png',
            salesCount: 0,
            createdAt: '2026-11-30T10:00:00Z',
            option1Label: { bn: 'র‍্যাম', en: 'RAM' },
            option2Label: { bn: 'স্টোরেজ', en: 'Storage' },
          },
          quantity: 1,
          unitPrice: 25000,
          selectedColor: '12GB',
          selectedSize: '256GB',
        },
      ],
      subtotal: 25000,
      shippingFee: 60,
      discount: 0,
      total: 25060,
      paymentMethod: 'bkash',
      paymentStatus: 'paid',
      orderStatus: 'confirmed',
      createdAt: '2026-11-30T10:00:00Z',
    },
    null,
    'en'
  );
  assert.match(html, /RAM: 12GB/);
  assert.match(html, /Storage: 256GB/);
});

test('sortPaymentGatewaysByPosition orders gateways ascending by position then id', () => {
  const gateways = [
    { id: 3, code: 'rocket', position: 3 },
    { id: 1, code: 'bkash', position: 2 },
    { id: 2, code: 'nagad', position: 1 },
    { id: 4, code: 'cod', position: 3 },
  ];
  const sorted = sortPaymentGatewaysByPosition(gateways);
  assert.deepEqual(sorted.map(g => g.code), ['nagad', 'bkash', 'rocket', 'cod']);
});

test('delivery districts helpers sort, format bilingual options, and resolve shipping fee dynamically', () => {
  const districts = [
    { id: 2, nameBn: 'চট্টগ্রাম', nameEn: 'Chittagong', deliveryCharge: 120, isActive: true, position: 2 },
    { id: 1, nameBn: 'ঢাকা সিটি', nameEn: 'Dhaka City', deliveryCharge: 60, isActive: true, position: 1 },
    { id: 3, nameBn: 'কুমিল্লা', nameEn: 'Cumilla', deliveryCharge: 90, isActive: true, position: 3 },
  ];

  const sorted = sortDistrictsByPosition(districts);
  assert.deepEqual(sorted.map(d => d.nameEn), ['Dhaka City', 'Chittagong', 'Cumilla']);
  assert.equal(formatDistrictOptionValue(sorted[2]), 'কুমিল্লা (Cumilla)');

  assert.equal(resolveDistrictShippingFee('কুমিল্লা (Cumilla)', districts), 90);
  assert.equal(resolveDistrictShippingFee('Dhaka City', districts), 60);
  assert.equal(resolveDistrictShippingFee('Unknown District', districts), 120);
  assert.equal(resolveDistrictShippingFee('ঢাকা', []), 60);
});

test('getEnabledSocialProviders respects master toggle and per-provider toggles', () => {
  assert.deepEqual(getEnabledSocialProviders(null), {
    anyEnabled: true,
    google: true,
    facebook: true,
    apple: true,
  });

  assert.deepEqual(
    getEnabledSocialProviders({
      isSocialLoginEnabled: true,
      isGoogleLoginEnabled: true,
      isFacebookLoginEnabled: false,
      isAppleLoginEnabled: true,
    }),
    {
      anyEnabled: true,
      google: true,
      facebook: false,
      apple: true,
    }
  );

  assert.deepEqual(
    getEnabledSocialProviders({
      isSocialLoginEnabled: false,
      isGoogleLoginEnabled: true,
      isFacebookLoginEnabled: true,
      isAppleLoginEnabled: true,
    }),
    {
      anyEnabled: false,
      google: false,
      facebook: false,
      apple: false,
    }
  );

  assert.deepEqual(
    getEnabledSocialProviders({
      isSocialLoginEnabled: true,
      isGoogleLoginEnabled: false,
      isFacebookLoginEnabled: false,
      isAppleLoginEnabled: false,
    }),
    {
      anyEnabled: false,
      google: false,
      facebook: false,
      apple: false,
    }
  );
});

test('Google Analytics & Facebook Pixel active guards respect ON/OFF toggle and non-empty ID', () => {
  assert.equal(normalizeTrackingId('  G-TEST1234  '), 'G-TEST1234');
  assert.equal(isGoogleAnalyticsActive(null), false);
  assert.equal(
    isGoogleAnalyticsActive({ isGoogleAnalyticsEnabled: true, googleAnalyticsId: '   ' }),
    false
  );
  assert.equal(
    isGoogleAnalyticsActive({ isGoogleAnalyticsEnabled: false, googleAnalyticsId: 'G-TEST1234' }),
    false
  );
  assert.equal(
    isGoogleAnalyticsActive({ isGoogleAnalyticsEnabled: true, googleAnalyticsId: 'G-TEST1234' }),
    true
  );

  assert.equal(isFacebookPixelActive(null), false);
  assert.equal(
    isFacebookPixelActive({ isFacebookPixelEnabled: true, facebookPixelId: '' }),
    false
  );
  assert.equal(
    isFacebookPixelActive({ isFacebookPixelEnabled: false, facebookPixelId: '1234567890' }),
    false
  );
  assert.equal(
    isFacebookPixelActive({ isFacebookPixelEnabled: true, facebookPixelId: '1234567890' }),
    true
  );
});

import {
  ALL_ORDER_STATUSES,
  buildOrderNotificationContent,
  buildSmsProviderRequest,
  buildWhatsappProviderRequest,
  cleanBDPhone as cleanNotificationPhone,
  mergeOrderNotificationRules,
  resolveNotificationPlan,
  resolveSmtpTransportConfig,
  sanitizeStoreSettingsForClient,
  validatePublicWebhookUrl,
} from './notifications';

test('mergeOrderNotificationRules covers all 6 order statuses and preserves overrides', () => {
  const rules = mergeOrderNotificationRules({
    pending: { enabled: false, sms: true, whatsapp: false, email: true },
    shipped: { enabled: true, sms: true, whatsapp: true, email: false, customMessageBn: 'কুরিয়ারে পাঠানো হয়েছে #{{orderNumber}}' },
  });

  assert.deepEqual(ALL_ORDER_STATUSES, ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled']);
  assert.equal(rules.pending.enabled, false);
  assert.equal(rules.pending.whatsapp, false);
  assert.equal(rules.confirmed.enabled, true);
  assert.equal(rules.shipped.email, false);
  assert.equal(rules.shipped.customMessageBn, 'কুরিয়ারে পাঠানো হয়েছে #{{orderNumber}}');
  assert.equal(rules.delivered.enabled, true);
});

test('resolveNotificationPlan enforces global channel ON/OFF toggles and per-status Enabled/Disabled rules', () => {
  const settings = {
    isSmsEnabled: true,
    isWhatsappEnabled: false,
    isEmailEnabled: true,
    orderNotificationRules: {
      pending: { enabled: true, sms: true, whatsapp: true, email: true },
      confirmed: { enabled: true, sms: false, whatsapp: true, email: true },
      shipped: { enabled: false, sms: true, whatsapp: true, email: true },
    },
  };

  // Pending: SMS + Email fire, WhatsApp blocked by global toggle
  assert.deepEqual(resolveNotificationPlan(settings, 'pending'), {
    status: 'pending',
    statusEnabled: true,
    sms: true,
    whatsapp: false,
    email: true,
  });

  // Confirmed: SMS disabled on rule, WhatsApp disabled globally -> only Email fires
  assert.deepEqual(resolveNotificationPlan(settings, 'confirmed'), {
    status: 'confirmed',
    statusEnabled: true,
    sms: false,
    whatsapp: false,
    email: true,
  });

  // Shipped: status disabled -> all channels false
  assert.deepEqual(resolveNotificationPlan(settings, 'shipped'), {
    status: 'shipped',
    statusEnabled: false,
    sms: false,
    whatsapp: false,
    email: false,
  });
});

test('cleanBDPhone, validatePublicWebhookUrl, buildOrderNotificationContent, and sanitizeStoreSettingsForClient enforce security', () => {
  assert.equal(cleanNotificationPhone('01712-345678'), '8801712345678');
  assert.equal(cleanNotificationPhone('+8801812345678'), '8801812345678');

  // SSRF guard blocks localhost & private networks, allows public HTTPS endpoints
  assert.equal(validatePublicWebhookUrl('http://localhost:3000/hook'), null);
  assert.equal(validatePublicWebhookUrl('http://127.0.0.1/hook'), null);
  assert.equal(validatePublicWebhookUrl('http://169.254.169.254/latest/meta-data'), null);
  assert.equal(validatePublicWebhookUrl('http://192.168.1.5/sms'), null);
  assert.equal(validatePublicWebhookUrl('https://10.0.0.1/sms'), null);
  assert.equal(validatePublicWebhookUrl('https://172.16.0.10/sms'), null);
  assert.ok(validatePublicWebhookUrl('https://bulksmsbd.net/api/smsapi'));

  // XSS escaping in HTML email body
  const content = buildOrderNotificationContent({
    order: {
      orderNumber: 'BD-888111',
      customerName: '<script>alert(1)</script>Rahim',
      customerPhone: '01712345678',
      customerEmail: 'rahim@example.com',
      shippingAddress: '<b>Mirpur</b>',
      district: 'Dhaka',
      total: 1500,
    },
    status: 'shipped',
    storeName: 'AmarDokan',
    supportPhone: '09612-000000',
    lang: 'en',
  });
  assert.ok(!content.emailHtml.includes('<script>'));
  assert.ok(content.emailHtml.includes('&lt;script&gt;alert(1)&lt;/script&gt;Rahim'));
  assert.ok(content.smsText.includes('BD-888111'));

  // Custom message template interpolation + XSS escape
  const customContent = buildOrderNotificationContent({
    order: {
      orderNumber: 'BD-555222',
      customerName: 'Karim',
      customerPhone: '01712345678',
      total: 2400,
    },
    status: 'confirmed',
    storeName: 'AmarDokan',
    supportPhone: '09612-000000',
    lang: 'en',
    rule: {
      enabled: true,
      sms: true,
      whatsapp: true,
      email: true,
      customMessageEn: 'Hi {{customerName}}, order #{{orderNumber}} is {{status}} for ৳{{total}}!',
    },
  });
  assert.equal(customContent.smsText, 'Hi Karim, order #BD-555222 is Confirmed for ৳2,400!');

  // Secret masking strips private credentials and exposes has* flags
  const sanitized = sanitizeStoreSettingsForClient({
    id: 1,
    storeNameEn: 'AmarDokan',
    smsApiKey: 'super-secret-sms-key',
    smsApiSecret: 'super-secret-sms-secret',
    whatsappApiToken: 'wa-token-xyz',
    smtpPass: 'smtp-app-pass',
  });
  assert.equal('smsApiKey' in sanitized, false);
  assert.equal('smsApiSecret' in sanitized, false);
  assert.equal('whatsappApiToken' in sanitized, false);
  assert.equal('smtpPass' in sanitized, false);
  assert.equal(sanitized.hasSmsApiKey, true);
  assert.equal(sanitized.hasSmsApiSecret, true);
  assert.equal(sanitized.hasWhatsappApiToken, true);
  assert.equal(sanitized.hasSmtpPass, true);
});

test('provider request builders and SMTP transport resolver construct safe provider payloads', () => {
  // BulkSMSBD default URL resolution when API key is provided
  const bulkReq = buildSmsProviderRequest({
    provider: 'bulksmsbd',
    apiKey: 'key-123',
    senderId: 'AmarDokan',
    recipient: '8801712345678',
    message: 'Order confirmed',
  });
  assert.equal(bulkReq.ok, true);
  if (bulkReq.ok) {
    assert.equal(bulkReq.request.url, 'https://bulksmsbd.net/api/smsapi');
    const parsed = JSON.parse(bulkReq.request.body);
    assert.equal(parsed.api_key, 'key-123');
    assert.equal(parsed.senderid, 'AmarDokan');
  }

  // Twilio Basic Auth + form URL encoding
  const twilioReq = buildSmsProviderRequest({
    provider: 'twilio',
    accountSid: 'AC12345',
    apiSecret: 'tok-999',
    senderId: '+15551234567',
    recipient: '8801712345678',
    message: 'Shipped',
  });
  assert.equal(twilioReq.ok, true);
  if (twilioReq.ok) {
    assert.match(twilioReq.request.url, /Accounts\/AC12345\/Messages\.json/);
    assert.match(twilioReq.request.headers.Authorization, /^Basic /);
  }

  // SSRF rejection on SMS URL
  const badSms = buildSmsProviderRequest({
    provider: 'custom',
    apiUrl: 'http://127.0.0.1:8080/send',
    recipient: '8801712345678',
    message: 'hi',
  });
  assert.equal(badSms.ok, false);

  // Meta Cloud WhatsApp auto-URL from Phone Number ID
  const metaWa = buildWhatsappProviderRequest({
    provider: 'meta_cloud',
    phoneNumberId: '10987654321',
    apiToken: 'wa-secret',
    recipient: '8801712345678',
    message: 'Order #BD-111 confirmed',
  });
  assert.equal(metaWa.ok, true);
  if (metaWa.ok) {
    assert.equal(metaWa.request.url, 'https://graph.facebook.com/v19.0/10987654321/messages');
    assert.equal(metaWa.request.headers.Authorization, 'Bearer wa-secret');
    assert.equal(metaWa.resolvedProvider, 'whatsapp-cloud-api');
  }

  // SMTP encryption config resolution
  const sslCfg = resolveSmtpTransportConfig({
    host: 'mail.store.com',
    port: '465',
    encryption: 'ssl',
    user: 'orders@store.com',
    pass: 'pw',
  });
  assert.equal(sslCfg.secure, true);
  assert.equal(sslCfg.port, 465);

  const tlsCfg = resolveSmtpTransportConfig({
    host: 'smtp.gmail.com',
    port: 587,
    encryption: 'tls',
    user: 'orders@store.com',
    pass: 'pw',
  });
  assert.equal(tlsCfg.secure, false);
  assert.equal(tlsCfg.requireTLS, true);
});

import {
  buildCourierApiRequest,
  buildCourierTrackingUrl,
  buildSteadfastOrderPayload,
  BUILTIN_COURIER_CODES,
  calculateCourierCodAmount,
  COURIER_ADAPTER_REGISTRY,
  DEFAULT_COURIER_PARTNER_SEEDS,
  filterActiveCourierProviders,
  mapCourierStatusToOrderStatus,
  normalizeCourierPhone,
  resolveDefaultActiveCourier,
  sanitizeCourierPayloadForLog,
  sanitizeCourierProviderForClient,
  sortCourierProvidersByPosition,
} from './courier';

test('sanitizeCourierProviderForClient strips apiKey, apiSecret, and nested secrets while setting boolean flags', () => {
  const sanitized = sanitizeCourierProviderForClient(
    {
      id: 1,
      code: 'steadfast',
      adapterType: 'steadfast',
      nameBn: 'স্টেডফাস্ট কুরিয়ার',
      nameEn: 'Steadfast Courier',
      baseUrl: 'https://portal.packzy.com/api/v1',
      isActive: true,
      isDefault: true,
      apiKey: 'sf-super-key',
      apiSecret: 'sf-super-secret',
      extraConfig: { webhookVersion: 'v1', apiKey: 'nested-leak', token: 'nested-tok' },
      position: 1,
    },
    false
  );

  assert.equal('apiKey' in sanitized, false);
  assert.equal('apiSecret' in sanitized, false);
  assert.equal(sanitized.hasApiKey, true);
  assert.equal(sanitized.hasApiSecret, true);
  assert.equal(sanitized.extraConfig?.webhookVersion, 'v1');
  assert.equal(sanitized.extraConfig?.apiKey, undefined);
  assert.equal(sanitized.extraConfig?.token, undefined);

  const payloadClean = sanitizeCourierPayloadForLog({
    status: 200,
    api_key: 'leak-1',
    consignment: {
      consignment_id: 12345,
      tracking_code: 'SF-999',
      secret_key: 'leak-2',
    },
  });
  assert.equal(payloadClean?.api_key, undefined);
  assert.equal(payloadClean?.consignment?.secret_key, undefined);
  assert.equal(payloadClean?.consignment?.tracking_code, 'SF-999');
});

test('normalizeCourierPhone, calculateCourierCodAmount, and buildSteadfastOrderPayload format valid Packzy payloads', () => {
  assert.equal(normalizeCourierPhone('+8801712-345678'), '01712345678');
  assert.equal(normalizeCourierPhone('8801812345678'), '01812345678');
  assert.equal(normalizeCourierPhone('01912345678'), '01912345678');
  assert.equal(normalizeCourierPhone('1612345678'), '01612345678');

  assert.equal(calculateCourierCodAmount({ total: 2500, paymentStatus: 'paid' }), 0);
  assert.equal(calculateCourierCodAmount({ total: 2500, paymentStatus: 'pending' }), 2500);

  const payload = buildSteadfastOrderPayload({
    order: {
      orderNumber: 'BD-101010',
      customerName: 'Tanvir Ahmed',
      customerPhone: '+8801712345678',
      shippingAddress: 'House 12, Road 5, Dhanmondi',
      district: 'Dhaka City',
      total: 1850,
      paymentStatus: 'pending',
    },
    noteOverride: 'Call before delivery',
  });
  assert.equal(payload.invoice, 'BD-101010');
  assert.equal(payload.recipient_phone, '01712345678');
  assert.equal(payload.cod_amount, 1850);
  assert.equal(payload.recipient_address, 'House 12, Road 5, Dhanmondi, Dhaka City');
  assert.equal(payload.note, 'Call before delivery');
});

test('buildCourierApiRequest enforces SSRF protection, attaches Steadfast headers, and supports extensible adapters', () => {
  const ssrfBlocked = buildCourierApiRequest({
    adapterType: 'steadfast',
    baseUrl: 'http://127.0.0.1:8080/api',
    apiKey: 'k',
    apiSecret: 's',
    operation: 'get_balance',
  });
  assert.equal(ssrfBlocked.ok, false);
  if (!ssrfBlocked.ok) {
    assert.equal(ssrfBlocked.reason, 'invalid_url');
  }

  const missingSecrets = buildCourierApiRequest({
    adapterType: 'steadfast',
    baseUrl: 'https://portal.packzy.com/api/v1',
    apiKey: '',
    apiSecret: '',
    operation: 'create_order',
    payload: {},
  });
  assert.equal(missingSecrets.ok, false);
  if (!missingSecrets.ok) {
    assert.equal(missingSecrets.reason, 'unconfigured');
  }

  const createReq = buildCourierApiRequest({
    adapterType: 'steadfast',
    baseUrl: 'https://portal.packzy.com/api/v1',
    apiKey: 'my-key',
    apiSecret: 'my-secret',
    operation: 'create_order',
    payload: { invoice: 'BD-111' },
  });
  assert.equal(createReq.ok, true);
  if (createReq.ok) {
    assert.equal(createReq.request.url, 'https://portal.packzy.com/api/v1/create_order');
    assert.equal(createReq.request.method, 'POST');
    assert.equal(createReq.request.headers['Api-Key'], 'my-key');
    assert.equal(createReq.request.headers['Secret-Key'], 'my-secret');
  }

  const statusReq = buildCourierApiRequest({
    adapterType: 'steadfast',
    baseUrl: 'https://portal.packzy.com/api/v1',
    apiKey: 'my-key',
    apiSecret: 'my-secret',
    operation: 'check_status',
    trackingCode: 'SF-TRK-77',
  });
  assert.equal(statusReq.ok, true);
  if (statusReq.ok) {
    assert.equal(
      statusReq.request.url,
      'https://portal.packzy.com/api/v1/status_by_trackingcode/SF-TRK-77'
    );
    assert.equal(statusReq.request.method, 'GET');
  }

  // Extensible adapter preset registry check (Pathao / RedX / Custom)
  assert.ok(COURIER_ADAPTER_REGISTRY.pathao);
  assert.ok(COURIER_ADAPTER_REGISTRY.redx);
  const customReq = buildCourierApiRequest({
    adapterType: 'custom_webhook',
    baseUrl: 'https://openapi.redx.com.bd/v1.0.0-beta',
    apiKey: 'redx-tok',
    merchantId: 'store-99',
    operation: 'create_order',
    payload: { invoice: 'BD-222' },
  });
  assert.equal(customReq.ok, true);
  if (customReq.ok) {
    assert.equal(customReq.request.headers.Authorization, 'Bearer redx-tok');
    assert.equal(customReq.request.headers['X-Merchant-Id'], 'store-99');
  }
});

test('mapCourierStatusToOrderStatus and buildCourierTrackingUrl map courier statuses and tracking links', () => {
  assert.equal(mapCourierStatusToOrderStatus('delivered'), 'delivered');
  assert.equal(mapCourierStatusToOrderStatus('cancelled'), 'cancelled');
  assert.equal(mapCourierStatusToOrderStatus('in_review'), 'shipped');
  assert.equal(mapCourierStatusToOrderStatus('pending'), 'shipped');
  assert.equal(mapCourierStatusToOrderStatus(''), null);

  assert.equal(
    buildCourierTrackingUrl('steadfast', '15BA267'),
    'https://steadfast.com.bd/t/15BA267'
  );
  assert.equal(buildCourierTrackingUrl('steadfast', ''), null);
  assert.equal(
    buildCourierTrackingUrl('pathao', 'P123'),
    'https://merchant.pathao.com/tracking?consignment_id=P123'
  );
  assert.equal(
    buildCourierTrackingUrl('redx', 'RX-42'),
    'https://redx.com.bd/track-global-parcel/?trackingId=RX-42'
  );
  assert.equal(
    buildCourierTrackingUrl('paperfly', 'PF-9'),
    'https://paperfly.com.bd/track?order=PF-9'
  );
  assert.equal(buildCourierTrackingUrl('custom', 'C1'), null);
});

test('DEFAULT_COURIER_PARTNER_SEEDS, sorting, active filtering, and Pathao/RedX/Paperfly adapter requests work correctly', () => {
  assert.deepEqual(
    DEFAULT_COURIER_PARTNER_SEEDS.map(s => s.code),
    ['steadfast', 'pathao', 'redx', 'paperfly', 'custom']
  );
  assert.equal(BUILTIN_COURIER_CODES.has('pathao'), true);
  assert.equal(BUILTIN_COURIER_CODES.has('redx'), true);
  assert.equal(BUILTIN_COURIER_CODES.has('paperfly'), true);
  assert.equal(BUILTIN_COURIER_CODES.has('my-local-courier'), false);

  const sorted = sortCourierProvidersByPosition([
    { id: 3, code: 'redx', isActive: true, isDefault: false, position: 3 },
    { id: 1, code: 'steadfast', isActive: false, isDefault: true, position: 1 },
    { id: 2, code: 'pathao', isActive: true, isDefault: false, position: 2 },
  ]);
  assert.deepEqual(sorted.map(c => c.code), ['steadfast', 'pathao', 'redx']);

  // Disabled default falls back cleanly to first active courier by position
  const activeOnly = filterActiveCourierProviders(sorted);
  assert.deepEqual(activeOnly.map(c => c.code), ['pathao', 'redx']);
  assert.equal(resolveDefaultActiveCourier(sorted)?.code, 'pathao');
  assert.equal(
    resolveDefaultActiveCourier([
      { id: 1, code: 'steadfast', isActive: false, isDefault: true, position: 1 },
      { id: 2, code: 'pathao', isActive: false, isDefault: false, position: 2 },
    ]),
    null
  );

  // Pathao adapter builds /orders with Bearer token & store_id
  const pathaoReq = buildCourierApiRequest({
    adapterType: 'pathao',
    baseUrl: 'https://api-hermes.pathao.com/aladdin/api/v1',
    apiKey: 'pathao-jwt',
    merchantId: 'store-101',
    operation: 'create_order',
    payload: {
      invoice: 'BD-301',
      recipient_name: 'Nadia',
      recipient_phone: '01711111111',
      recipient_address: 'Banani, Dhaka',
      cod_amount: 1200,
    },
  });
  assert.equal(pathaoReq.ok, true);
  if (pathaoReq.ok) {
    assert.equal(pathaoReq.request.url, 'https://api-hermes.pathao.com/aladdin/api/v1/orders');
    assert.equal(pathaoReq.request.headers.Authorization, 'Bearer pathao-jwt');
    const body = JSON.parse(pathaoReq.request.body || '{}');
    assert.equal(body.store_id, 'store-101');
    assert.equal(body.amount_to_collect, 1200);
  }

  // RedX adapter builds /parcel with API-ACCESS-TOKEN
  const redxReq = buildCourierApiRequest({
    adapterType: 'redx',
    baseUrl: 'https://openapi.redx.com.bd/v1.0.0-beta',
    apiKey: 'redx-jwt',
    operation: 'create_order',
    payload: {
      invoice: 'BD-302',
      recipient_name: 'Tariq',
      recipient_phone: '01811111111',
      recipient_address: 'Chattogram',
      cod_amount: 950,
    },
  });
  assert.equal(redxReq.ok, true);
  if (redxReq.ok) {
    assert.equal(redxReq.request.url, 'https://openapi.redx.com.bd/v1.0.0-beta/parcel');
    assert.equal(redxReq.request.headers['API-ACCESS-TOKEN'], 'Bearer redx-jwt');
  }

  // Paperfly adapter sends paperflykey header and merchantCode
  const pfReq = buildCourierApiRequest({
    adapterType: 'paperfly',
    baseUrl: 'https://api.paperfly.com.bd/OrderPlacement',
    apiKey: 'pf-user-tok',
    apiSecret: 'pf-secret-key',
    merchantId: 'M-77',
    operation: 'create_order',
    payload: {
      invoice: 'BD-303',
      recipient_name: 'Sadia',
      recipient_phone: '01911111111',
      recipient_address: 'Sylhet',
      cod_amount: 500,
    },
  });
  assert.equal(pfReq.ok, true);
  if (pfReq.ok) {
    assert.equal(pfReq.request.headers.paperflykey, 'pf-secret-key');
    const body = JSON.parse(pfReq.request.body || '{}');
    assert.equal(body.merchantCode, 'M-77');
    assert.equal(body.merOrderRef, 'BD-303');
  }
});

import {
  isImageOnlyBanner,
  isValidBannerImageUrl,
  resolveBannerLinkAction,
  sanitizeBannerPayload,
  sortBannersByPosition,
} from './heroBanner';

test('heroBanner helpers support Image-Only slider mode, link validation, sorting, and sanitization', () => {
  // Explicit imageOnly flag
  assert.equal(
    isImageOnlyBanner({
      imageUrl: 'https://cdn.example.com/hero.jpg',
      titleBn: 'কিছু লেখা',
      imageOnly: true,
    }),
    true
  );

  // Implicit image-only when all text fields are empty
  assert.equal(
    isImageOnlyBanner({
      imageUrl: '/assets/slider-1.jpg',
      titleBn: '',
      titleEn: '',
      imageOnly: false,
    }),
    true
  );

  // Full banner with text
  assert.equal(
    isImageOnlyBanner({
      imageUrl: 'https://cdn.example.com/hero.jpg',
      titleEn: 'Summer Sale',
      imageOnly: false,
    }),
    false
  );

  // Image URL validation
  assert.equal(isValidBannerImageUrl('https://images.unsplash.com/photo-1'), true);
  assert.equal(isValidBannerImageUrl('/src/assets/images/banner.jpg'), true);
  assert.equal(isValidBannerImageUrl('data:image/png;base64,iVBORw0KGgo='), true);
  assert.equal(isValidBannerImageUrl('javascript:alert(1)'), false);
  assert.equal(isValidBannerImageUrl(''), false);

  // Link resolution blocks unsafe schemes
  assert.deepEqual(resolveBannerLinkAction('#store-sections'), {
    kind: 'hash',
    hashId: 'store-sections',
  });
  assert.deepEqual(resolveBannerLinkAction('category:electronics'), {
    kind: 'category',
    categoryId: 'electronics',
  });
  assert.deepEqual(resolveBannerLinkAction('https://amardokan.com/offers'), {
    kind: 'external',
    url: 'https://amardokan.com/offers',
  });
  assert.equal(resolveBannerLinkAction('javascript:alert(1)'), null);
  assert.equal(resolveBannerLinkAction(''), null);

  // Payload sanitization allows blank titles for imageOnly slides and enforces title for full slides
  const imgOnlyRes = sanitizeBannerPayload(
    {
      imageOnly: true,
      imageUrl: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8',
      linkUrl: '',
      isActive: true,
      position: 3,
    },
    'create'
  );
  assert.equal(imgOnlyRes.ok, true);
  if (imgOnlyRes.ok) {
    assert.equal(imgOnlyRes.data.imageOnly, true);
    assert.equal(imgOnlyRes.data.titleBn, '');
    assert.equal(imgOnlyRes.data.titleEn, '');
    assert.equal(imgOnlyRes.data.position, 3);
  }

  const missingTitleFull = sanitizeBannerPayload(
    {
      imageOnly: false,
      imageUrl: 'https://images.unsplash.com/photo-1',
    },
    'create'
  );
  assert.equal(missingTitleFull.ok, false);

  // Deterministic banner position sort
  const sorted = sortBannersByPosition([
    { id: 4, position: 3 },
    { id: 1, position: 1 },
    { id: 3, position: 2 },
  ]);
  assert.deepEqual(
    sorted.map(b => b.id),
    [1, 3, 4]
  );
});

import {
  DEFAULT_FAQ_SEEDS,
  DEFAULT_TERMS_PAGE,
  filterActiveFaqs,
  filterFaqsBySearchAndCategory,
  getFaqCategories,
  normalizeTermsSections,
  sanitizeFaqPayload,
  sanitizeLegalPagePayload,
  sortFaqItems,
} from './contentPages';

test('contentPages helpers sort, filter, sanitize FAQs and Terms & Conditions, and resolve routes', () => {
  assert.equal(resolveViewFromUrl('#faq', '/'), 'faq');
  assert.equal(resolveViewFromUrl('', '/faq'), 'faq');
  assert.equal(resolveViewFromUrl('#terms', '/'), 'terms');
  assert.equal(resolveViewFromUrl('', '/terms'), 'terms');
  assert.equal(resolveViewFromUrl('', '/terms-and-conditions'), 'terms');

  const sampleFaqs = [
    {
      id: 2,
      categoryBn: 'পেমেন্ট',
      categoryEn: 'Payments',
      questionBn: 'বিকাশে পেমেন্ট করা যাবে?',
      questionEn: 'Can I pay with bKash?',
      answerBn: 'হ্যাঁ, বিকাশ ও নগদ সাপোর্ট করে।',
      answerEn: 'Yes, bKash and Nagad are supported.',
      isActive: true,
      position: 2,
    },
    {
      id: 1,
      categoryBn: 'ডেলিভারি',
      categoryEn: 'Delivery',
      questionBn: 'ডেলিভারি চার্জ কত?',
      questionEn: 'What is the delivery fee?',
      answerBn: 'ঢাকায় ৬০ টাকা।',
      answerEn: '60 BDT inside Dhaka.',
      isActive: true,
      position: 1,
    },
    {
      id: 3,
      categoryBn: 'গোপন',
      categoryEn: 'Hidden',
      questionBn: 'খসড়া প্রশ্ন',
      questionEn: 'Draft Question',
      answerBn: 'লুকানো',
      answerEn: 'Hidden answer',
      isActive: false,
      position: 3,
    },
  ];

  assert.deepEqual(
    sortFaqItems(sampleFaqs).map(f => f.id),
    [1, 2, 3]
  );

  const active = filterActiveFaqs(sampleFaqs);
  assert.deepEqual(
    active.map(f => f.id),
    [1, 2]
  );

  assert.deepEqual(getFaqCategories(active, 'en'), ['Delivery', 'Payments']);
  assert.deepEqual(
    filterFaqsBySearchAndCategory(sampleFaqs, 'bkash', 'all', 'en').map(f => f.id),
    [2]
  );
  assert.deepEqual(
    filterFaqsBySearchAndCategory(sampleFaqs, '', 'Delivery', 'en').map(f => f.id),
    [1]
  );
  assert.equal(filterFaqsBySearchAndCategory(sampleFaqs, 'Draft', 'all', 'en').length, 0);

  // Sanitization checks
  assert.equal(sanitizeFaqPayload({ questionEn: '', answerEn: 'Ans' }, 'create').ok, false);
  assert.equal(sanitizeFaqPayload({ questionEn: 'Q?', answerEn: '' }, 'create').ok, false);

  const validFaq = sanitizeFaqPayload(
    { questionEn: 'Warranty?', answerEn: '1 Year Official Warranty' },
    'create'
  );
  assert.equal(validFaq.ok, true);
  if (validFaq.ok) {
    assert.equal(validFaq.data.questionBn, 'Warranty?');
    assert.equal(validFaq.data.categoryEn, 'General');
    assert.equal(validFaq.data.isActive, true);
  }

  // Terms normalization & sanitization
  assert.ok(DEFAULT_FAQ_SEEDS.length >= 5);
  assert.ok(DEFAULT_TERMS_PAGE.sections.length >= 5);

  const normalizedSections = normalizeTermsSections([
    { id: 's2', position: 2, titleEn: 'Second', bodyEn: 'Body 2' },
    { id: 's1', position: 1, titleEn: 'First', bodyEn: 'Body 1' },
    { id: 'empty', position: 3, titleEn: '', bodyEn: '' },
  ]);
  assert.deepEqual(
    normalizedSections.map(s => s.id),
    ['s1', 's2']
  );

  const badTerms = sanitizeLegalPagePayload({ titleEn: 'Terms', sections: [] });
  assert.equal(badTerms.ok, false);

  const validTerms = sanitizeLegalPagePayload({
    titleEn: 'Terms & Conditions',
    sections: [{ id: 'sec-1', titleEn: 'Overview', bodyEn: 'Welcome to AmarDokan.' }],
    isActive: true,
  });
  assert.equal(validTerms.ok, true);
  if (validTerms.ok) {
    assert.equal(validTerms.data.titleBn, 'Terms & Conditions');
    assert.equal(validTerms.data.sections.length, 1);
  }
});

import {
  buildYouTubeEmbedUrl,
  buildYouTubeThumbnailUrl,
  extractYouTubeVideoId,
  isValidYouTubeUrl,
  normalizeYouTubeUrl,
} from './youtube';

test('youtube helpers parse valid YouTube formats, reject unsafe/invalid URLs, and build embed/thumb URLs', () => {
  // Standard watch, youtu.be, shorts, embed, live, and protocol-less youtube.com links
  assert.equal(extractYouTubeVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(extractYouTubeVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=42s'), 'dQw4w9WgXcQ');
  assert.equal(extractYouTubeVideoId('https://youtu.be/dQw4w9WgXcQ?si=abc123'), 'dQw4w9WgXcQ');
  assert.equal(extractYouTubeVideoId('https://youtube.com/shorts/dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(extractYouTubeVideoId('https://www.youtube.com/embed/dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(extractYouTubeVideoId('https://www.youtube.com/live/dQw4w9WgXcQ?feature=share'), 'dQw4w9WgXcQ');
  assert.equal(extractYouTubeVideoId('youtube.com/watch?v=dQw4w9WgXcQ'), 'dQw4w9WgXcQ');

  // Safe embed & thumbnail outputs
  assert.equal(
    buildYouTubeEmbedUrl('https://youtu.be/dQw4w9WgXcQ'),
    'https://www.youtube.com/embed/dQw4w9WgXcQ?rel=0'
  );
  assert.equal(
    buildYouTubeThumbnailUrl('https://www.youtube.com/shorts/dQw4w9WgXcQ'),
    'https://img.youtube.com/vi/dQw4w9WgXcQ/hqdefault.jpg'
  );

  // Blank / optional checks
  assert.equal(normalizeYouTubeUrl('  https://youtu.be/dQw4w9WgXcQ  '), 'https://youtu.be/dQw4w9WgXcQ');
  assert.equal(isValidYouTubeUrl(''), true);
  assert.equal(isValidYouTubeUrl('   '), true);
  assert.equal(isValidYouTubeUrl(undefined), true);
  assert.equal(buildYouTubeEmbedUrl(''), null);

  // Invalid / non-YouTube / XSS rejection
  assert.equal(extractYouTubeVideoId('javascript:alert(1)'), null);
  assert.equal(extractYouTubeVideoId('https://evil.com/watch?v=dQw4w9WgXcQ'), null);
  assert.equal(extractYouTubeVideoId('https://vimeo.com/123456'), null);
  assert.equal(extractYouTubeVideoId('https://www.youtube.com/watch?v=too_short'), null);
  assert.equal(isValidYouTubeUrl('https://evil.com/watch?v=dQw4w9WgXcQ'), false);
  assert.equal(isValidYouTubeUrl('not-a-url'), false);
});

test('sanitizeEntityId and getUniqueListKey reject nullish, empty, and sentinel strings', () => {
  assert.equal(sanitizeEntityId(undefined), '');
  assert.equal(sanitizeEntityId(null), '');
  assert.equal(sanitizeEntityId('   '), '');
  assert.equal(sanitizeEntityId('undefined'), '');
  assert.equal(sanitizeEntityId('NULL'), '');
  assert.equal(sanitizeEntityId('NaN'), '');
  assert.equal(sanitizeEntityId(42), '42');
  assert.equal(sanitizeEntityId('  prod-101  '), 'prod-101');

  assert.equal(getUniqueListKey(0, 'prod', undefined, 'undefined', '  ', 'sku-9'), 'sku-9');
  assert.equal(getUniqueListKey(3, 'order', null, 'null', ''), 'order-idx-3');
});

test('assignUniqueListKeys guarantees unique non-empty keys under missing and colliding IDs', () => {
  const dirtyRows = [
    { id: undefined, sku: '' },
    { id: 'undefined', sku: undefined },
    { id: 'dup-1', sku: 'S1' },
    { id: 'dup-1', sku: 'S2' },
    { id: 'dup-1', sku: 'S3' },
    { id: 0, sku: 'S4' },
  ];

  const mapped = assignUniqueListKeys(dirtyRows, 'row', r => [r.id, r.sku]);
  const keys = mapped.map(entry => entry.key);
  assert.equal(keys.length, dirtyRows.length);
  assert.equal(new Set(keys).size, dirtyRows.length);
  assert.ok(keys.every(k => typeof k === 'string' && k.length > 0 && k !== 'undefined' && k !== 'null'));
  assert.deepEqual(keys, ['row-idx-0', 'row-idx-1', 'dup-1', 'dup-1__dup_1', 'dup-1__dup_2', '0']);
});

test('dedupeByKey collapses duplicate IDs while preserving distinct records missing keys', () => {
  const rows = [
    { id: 'cat-1', name: 'First' },
    { id: 'cat-1', name: 'Duplicate' },
    { id: undefined as unknown as string, name: 'Missing A' },
    { id: 'undefined', name: 'Missing B' },
    { id: 'cat-2', name: 'Second' },
  ];

  const deduped = dedupeByKey(rows, r => r.id);
  assert.deepEqual(
    deduped.map(r => r.name),
    ['First', 'Missing A', 'Missing B', 'Second']
  );
});

test('buildCategorySlug produces non-empty slugs for non-ASCII Bangla names', () => {
  assert.equal(buildCategorySlug('', 'Mens Fashion', ''), 'mens-fashion');
  const banglaOnlySlug = buildCategorySlug('', '', 'নতুন কালেকশন');
  assert.ok(banglaOnlySlug.startsWith('cat-'));
  assert.ok(banglaOnlySlug.length > 4);
});

import {
  evaluateCouponDiscount,
  generateRandomCouponCode,
  isOfferPopupCurrentlyActive,
  isValidOfferActionUrl,
  isValidOfferImageUrl,
  normalizeCouponCode,
  pickActiveOfferPopup,
  resolveTrustBadgeConfig,
  sanitizeCouponPayload,
  sanitizeOfferPopupPayload,
} from './promotions';
import {
  buildBulkSavingsPreviewCards,
  calculateBundleAvailableStock,
  calculateBundlePricing,
  resolveBulkSavingsTier,
  sanitizeBulkDiscountConfig,
  sanitizeBundleConfig,
} from './bundlePricing';

test('coupon sanitization and evaluateCouponDiscount handle percentage caps, fixed, free_shipping, limits, and master toggle', () => {
  assert.equal(normalizeCouponCode(' save 20! '), 'SAVE20');
  assert.match(generateRandomCouponCode('EID'), /^EID[A-Z0-9]{6}$/);

  const badCoupon = sanitizeCouponPayload({ code: 'A', discountType: 'percentage', discountValue: 20 });
  assert.equal(badCoupon.ok, false);

  const validPct = sanitizeCouponPayload({
    code: 'save20',
    discountType: 'percentage',
    discountValue: 20,
    maxDiscountAmount: 500,
    minOrderAmount: 1000,
    applicableCategories: ['electronics'],
    allowedPaymentMethods: ['bkash', 'COD'],
  });
  assert.equal(validPct.ok, true);
  if (!validPct.ok) return;
  assert.equal(validPct.data.code, 'SAVE20');
  assert.equal(validPct.data.maxDiscountAmount, 500);
  assert.deepEqual(validPct.data.allowedPaymentMethods, ['bkash', 'cod']);

  // Disabled system blocks any coupon
  const disabledRes = evaluateCouponDiscount({
    coupon: { ...validPct.data, isActive: true },
    items: [{ productId: '1', categoryId: 'electronics', unitPrice: 3000, quantity: 1 }],
    subtotal: 3000,
    shippingFee: 60,
    isCouponSystemEnabled: false,
  });
  assert.equal(disabledRes.valid, false);
  assert.equal(disabledRes.reason, 'system_disabled');

  // Percentage discount hits maxDiscountAmount cap (20% of 4000 = 800, capped at 500)
  const cappedRes = evaluateCouponDiscount({
    coupon: { ...validPct.data, isActive: true, usedCount: 0 },
    items: [{ productId: '1', categoryId: 'electronics', unitPrice: 4000, quantity: 1 }],
    subtotal: 4000,
    shippingFee: 60,
    paymentMethod: 'bkash',
  });
  assert.equal(cappedRes.valid, true);
  assert.equal(cappedRes.discountAmount, 500);

  // Payment method restriction blocks nagad
  const wrongPay = evaluateCouponDiscount({
    coupon: { ...validPct.data, isActive: true },
    items: [{ productId: '1', categoryId: 'electronics', unitPrice: 2000, quantity: 1 }],
    subtotal: 2000,
    shippingFee: 60,
    paymentMethod: 'nagad',
  });
  assert.equal(wrongPay.valid, false);
  assert.equal(wrongPay.reason, 'payment_method_restricted');

  // First-order-only check rejects repeat customers
  const repeatRes = evaluateCouponDiscount({
    coupon: { code: 'NEW100', discountType: 'fixed', discountValue: 100, firstOrderOnly: true, isActive: true },
    items: [{ productId: '1', unitPrice: 500, quantity: 1 }],
    subtotal: 500,
    shippingFee: 60,
    customerPreviousOrderCount: 2,
  });
  assert.equal(repeatRes.valid, false);
  assert.equal(repeatRes.reason, 'first_order_only');

  // Free shipping grants full shippingFee discount
  const freeShip = evaluateCouponDiscount({
    coupon: { code: 'FREEDEL', discountType: 'free_shipping', discountValue: 0, isActive: true },
    items: [{ productId: '1', unitPrice: 500, quantity: 1 }],
    subtotal: 500,
    shippingFee: 120,
  });
  assert.equal(freeShip.valid, true);
  assert.equal(freeShip.freeShipping, true);
  assert.equal(freeShip.discountAmount, 120);

  // Expired coupon rejected
  const expiredRes = evaluateCouponDiscount({
    coupon: { code: 'OLD', discountType: 'fixed', discountValue: 50, expiresAt: '2020-01-01T00:00:00Z', isActive: true },
    items: [{ productId: '1', unitPrice: 500, quantity: 1 }],
    subtotal: 500,
    shippingFee: 60,
    now: new Date('2026-12-01T00:00:00Z'),
  });
  assert.equal(expiredRes.valid, false);
  assert.equal(expiredRes.reason, 'expired');

  // Returning customer with 10 previous non-coupon orders CAN still redeem perUserLimit=2 coupon
  const returningEligible = evaluateCouponDiscount({
    coupon: { code: 'WELCOME10', discountType: 'percentage', discountValue: 10, maxDiscountAmount: 500, perUserLimit: 2, firstOrderOnly: false, isActive: true },
    items: [{ productId: '1', unitPrice: 6538, quantity: 3 }],
    subtotal: 19614,
    shippingFee: 60,
    customerPreviousOrderCount: 10,
    customerCouponUsageCount: 0,
  });
  assert.equal(returningEligible.valid, true);
  assert.equal(returningEligible.discountAmount, 500);

  // Returning customer who already used this specific coupon twice IS blocked by perUserLimit=2
  const returningExhausted = evaluateCouponDiscount({
    coupon: { code: 'WELCOME10', discountType: 'percentage', discountValue: 10, maxDiscountAmount: 500, perUserLimit: 2, firstOrderOnly: false, isActive: true },
    items: [{ productId: '1', unitPrice: 6538, quantity: 3 }],
    subtotal: 19614,
    shippingFee: 60,
    customerPreviousOrderCount: 10,
    customerCouponUsageCount: 2,
  });
  assert.equal(returningExhausted.valid, false);
  assert.equal(returningExhausted.reason, 'per_user_limit');
});

test('offer popup sanitization blocks XSS URLs, accepts raster base64, and picks highest-priority active popup', () => {
  assert.equal(isValidOfferImageUrl('data:image/png;base64,iVBORw0KGgo='), true);
  assert.equal(isValidOfferImageUrl('data:image/svg+xml;base64,PHN2Zz4='), false);
  assert.equal(isValidOfferImageUrl('javascript:alert(1)'), false);
  assert.equal(isValidOfferActionUrl('javascript:alert(1)'), false);
  assert.equal(isValidOfferActionUrl('category:electronics'), true);

  const sanitized = sanitizeOfferPopupPayload({
    titleEn: 'Flash Eid Deal',
    imageUrl: 'data:image/jpeg;base64,/9j/4AAQSkZJRg==',
    buttonTextEn: 'Get Offer',
    couponCode: 'eid20',
    delaySeconds: 2,
  });
  assert.equal(sanitized.ok, true);
  if (sanitized.ok) {
    assert.equal(sanitized.data.couponCode, 'EID20');
    assert.equal(sanitized.data.buttonTextEn, 'Get Offer');
  }

  const now = new Date('2026-12-03T12:00:00Z');
  const inactive = { id: 1, titleEn: 'Off', isActive: false, position: 1, imageUrl: '', buttonTextBn: '', buttonTextEn: 'Get Offer', buttonUrl: '#store-sections', delaySeconds: 0, showOncePerSession: true, titleBn: '', subtitleBn: '', subtitleEn: '', badgeBn: '', badgeEn: '' };
  const future = { ...inactive, id: 2, isActive: true, startsAt: '2026-12-10T00:00:00Z', position: 1 };
  const activeLowPos = { ...inactive, id: 3, isActive: true, titleEn: 'Win Offer', position: 2 };
  const activeLaterPos = { ...inactive, id: 4, isActive: true, titleEn: 'Second', position: 5 };

  assert.equal(isOfferPopupCurrentlyActive(future, now), false);
  assert.equal(isOfferPopupCurrentlyActive(activeLowPos, now), true);
  assert.equal(pickActiveOfferPopup([inactive, future, activeLaterPos, activeLowPos], now)?.id, 3);

  // Trust badge config respects toggle and bilingual overrides
  assert.equal(resolveTrustBadgeConfig({ isTrustBadgeEnabled: false }, 'en').enabled, false);
  assert.equal(resolveTrustBadgeConfig({ isTrustBadgeEnabled: true, trustBadgeTitleEn: 'Safe Pay' }, 'en').title, 'Safe Pay');
});

test('smart bundle pricing, bottleneck stock, and bulk savings tiers calculate accurately', () => {
  const catalog: Product[] = [
    {
      id: '101',
      slug: 'velvet-shoulder',
      name: { bn: 'ভেলভেট', en: 'Velvet Shoulder' },
      description: { bn: '', en: '' },
      category: 'fashion',
      categoryName: { bn: 'ফ্যাশন', en: 'Fashion' },
      price: 79,
      rating: 4.8,
      reviewCount: 10,
      stock: 12,
      sku: '489',
      image: '',
      salesCount: 0,
      createdAt: '2026-12-01T00:00:00Z',
    },
    {
      id: '102',
      slug: 'jeans-for-men',
      name: { bn: 'জিন্স', en: 'Jeans For Men' },
      description: { bn: '', en: '' },
      category: 'fashion',
      categoryName: { bn: 'ফ্যাশন', en: 'Fashion' },
      price: 78,
      rating: 4.7,
      reviewCount: 8,
      stock: 5,
      sku: '445',
      image: '',
      salesCount: 0,
      createdAt: '2026-12-01T00:00:00Z',
    },
    {
      id: '103',
      slug: 'strong-men',
      name: { bn: 'স্ট্রং মেন', en: 'Strong Men' },
      description: { bn: '', en: '' },
      category: 'fashion',
      categoryName: { bn: 'ফ্যাশন', en: 'Fashion' },
      price: 99,
      rating: 4.9,
      reviewCount: 14,
      stock: 9,
      sku: '2989',
      image: '',
      salesCount: 0,
      createdAt: '2026-12-01T00:00:00Z',
    },
  ];

  // Screenshot scenario: 79 + 78 + 99 = 256 regular price; 25% discount = 192
  const bundlePct = sanitizeBundleConfig({
    enabled: true,
    items: [
      { productId: '101', defaultQty: 1 },
      { productId: '102', defaultQty: 1 },
      { productId: '103', defaultQty: 1 },
    ],
    discountPercent: 25,
    allowCustomQuantity: true,
    manageStock: false,
  })!;
  const pctSummary = calculateBundlePricing({ bundleConfig: bundlePct, catalogProducts: catalog });
  assert.equal(pctSummary.regularPrice, 256);
  assert.equal(pctSummary.finalPrice, 192);
  assert.equal(pctSummary.savingsPercent, 25);

  // When both amount & percent are provided, discountAmount wins
  const bothCfg = sanitizeBundleConfig({ ...bundlePct, discountAmount: 56, discountPercent: 10 })!;
  assert.equal(calculateBundlePricing({ bundleConfig: bothCfg, catalogProducts: catalog }).finalPrice, 200);

  // Manual fixed price override
  const fixedCfg = sanitizeBundleConfig({ ...bundlePct, fixedPrice: true, manualPrice: 180 })!;
  assert.equal(calculateBundlePricing({ bundleConfig: fixedCfg, catalogProducts: catalog }).finalPrice, 180);

  // Bottleneck stock when manageStock is false (limited by product 102 stock = 5)
  assert.equal(
    calculateBundleAvailableStock({
      product: { stock: 99, productType: 'bundle', bundleConfig: bundlePct },
      catalogProducts: catalog,
    }),
    5
  );
  // If bundle stock itself is managed, uses product.stock directly
  assert.equal(
    calculateBundleAvailableStock({
      product: { stock: 42, productType: 'bundle', bundleConfig: { ...bundlePct, manageStock: true } },
      catalogProducts: catalog,
    }),
    42
  );

  // Bulk savings tiers matching screenshot (BUY 1 -> 96, BUY 2 -> 91, BUY 3+ -> 88)
  const bulkCfg = sanitizeBulkDiscountConfig({
    enabled: true,
    tiers: [
      { id: 't1', minQty: 1, discountType: 'fixed_price', value: 96 },
      { id: 't2', minQty: 2, discountType: 'fixed_price', value: 91 },
      { id: 't3', minQty: 3, discountType: 'fixed_price', value: 88 },
    ],
  })!;

  assert.equal(resolveBulkSavingsTier({ bulkConfig: bulkCfg, quantity: 1, baseUnitPrice: 96 }).unitPrice, 96);
  assert.equal(resolveBulkSavingsTier({ bulkConfig: bulkCfg, quantity: 2, baseUnitPrice: 96 }).unitPrice, 91);
  assert.equal(resolveBulkSavingsTier({ bulkConfig: bulkCfg, quantity: 5, baseUnitPrice: 96 }).unitPrice, 88);
  // Disabled system returns baseUnitPrice
  assert.equal(
    resolveBulkSavingsTier({ bulkConfig: bulkCfg, quantity: 5, baseUnitPrice: 96, isBulkSystemEnabled: false }).unitPrice,
    96
  );

  const cards = buildBulkSavingsPreviewCards({
    bulkConfig: bulkCfg,
    baseUnitPrice: 96,
    currentQuantity: 2,
    lang: 'en',
  });
  assert.equal(cards.length, 3);
  assert.equal(cards[0].title, 'BUY 1');
  assert.equal(cards[1].isActive, true);
  assert.equal(cards[2].title, 'BUY 3 or more');
});

test('Product customization config, image URL safety, required validation, and cart signatures', () => {
  // Sanitize bounds maxExtraImages to [1..10]
  const cfg = sanitizeCustomizationConfig({
    ...DEFAULT_CUSTOMIZATION_CONFIG,
    enabled: true,
    mainImageRequired: true,
    extraImagesRequired: false,
    textNoteRequired: true,
    maxExtraImages: 25,
  })!;
  assert.equal(cfg.enabled, true);
  assert.equal(cfg.maxExtraImages, 10);
  assert.equal(isProductCustomizationActive(cfg, true), true);
  assert.equal(isProductCustomizationActive(cfg, false), false);
  assert.equal(isProductCustomizationActive({ ...cfg, enabled: false }, true), false);

  // Image URL safety rejects javascript:, vbscript:, SVG data URLs
  assert.equal(isValidCustomImageUrl('data:image/png;base64,iVBORw0KGgo='), true);
  assert.equal(isValidCustomImageUrl('https://example.com/photo.jpg'), true);
  assert.equal(isValidCustomImageUrl('javascript:alert(1)'), false);
  assert.equal(isValidCustomImageUrl('data:image/svg+xml;base64,PHN2Zz4='), false);

  // Cart item customization sanitization deduplicates & caps extra images
  const sanitizedItem = sanitizeCartItemCustomization(
    {
      mainImage: 'javascript:alert(1)',
      extraImages: [
        'https://example.com/1.jpg',
        'https://example.com/1.jpg',
        'https://example.com/2.jpg',
        'https://example.com/3.jpg',
      ],
      noteText: '  Happy Birthday Rafi!  ',
    },
    2
  );
  assert.equal(sanitizedItem?.mainImage, undefined);
  assert.deepEqual(sanitizedItem?.extraImages, ['https://example.com/1.jpg', 'https://example.com/2.jpg']);
  assert.equal(sanitizedItem?.noteText, 'Happy Birthday Rafi!');

  // Required validation blocks missing main image or note when enabled, passes when global switch is OFF
  const failMain = validateRequiredCustomization({
    config: cfg,
    customization: { noteText: 'Hello' },
    isCustomizationSystemEnabled: true,
    lang: 'en',
  });
  assert.equal(failMain.ok, false);

  const failNote = validateRequiredCustomization({
    config: cfg,
    customization: { mainImage: 'https://example.com/main.jpg' },
    isCustomizationSystemEnabled: true,
    lang: 'en',
  });
  assert.equal(failNote.ok, false);

  const passAll = validateRequiredCustomization({
    config: cfg,
    customization: { mainImage: 'https://example.com/main.jpg', noteText: 'Custom Name' },
    isCustomizationSystemEnabled: true,
    lang: 'en',
  });
  assert.equal(passAll.ok, true);

  const passWhenGlobalDisabled = validateRequiredCustomization({
    config: cfg,
    customization: undefined,
    isCustomizationSystemEnabled: false,
    lang: 'en',
  });
  assert.equal(passWhenGlobalDisabled.ok, true);

  // Cart item deduplication signatures distinguish different notes/images
  const sigA = getCustomizationSignature({ mainImage: 'https://example.com/a.jpg', noteText: 'Note 1' });
  const sigB = getCustomizationSignature({ mainImage: 'https://example.com/a.jpg', noteText: 'Note 2' });
  assert.notEqual(sigA, sigB);
  assert.equal(getCustomizationSignature(undefined), '');
});

test('Direct WhatsApp Order phone normalization, admin toggle, customer prefill, and message template interpolation', () => {
  // BD local 01... converts to 8801..., international preserved, comma fallback works
  assert.equal(normalizeWhatsappPhone('01712-345678'), '8801712345678');
  assert.equal(normalizeWhatsappPhone('+880 1812-345678'), '8801812345678');
  assert.equal(normalizeWhatsappPhone('', '01911223344, 01700000000'), '8801911223344');
  assert.equal(normalizeWhatsappPhone('+1 (415) 555-2671'), '14155552671');

  // Enable/disable master switch defaults to true unless explicitly false
  assert.equal(isDirectWhatsappOrderEnabled(null), true);
  assert.equal(isDirectWhatsappOrderEnabled({ isDirectWhatsappOrderEnabled: true } as StoreSettings), true);
  assert.equal(isDirectWhatsappOrderEnabled({ isDirectWhatsappOrderEnabled: false } as StoreSettings), false);

  // Custom button labels fallback cleanly
  assert.equal(
    getDirectWhatsappButtonLabel({ directWhatsappOrderLabelEn: 'Order on WhatsApp Now' } as StoreSettings, 'en'),
    'Order on WhatsApp Now'
  );
  assert.equal(getDirectWhatsappButtonLabel(null, 'en'), 'Direct WhatsApp Order');
  assert.equal(getDirectWhatsappButtonLabel(null, 'bn'), 'হোয়াটসঅ্যাপে সরাসরি অর্ডার');

  // Customer info resolution prioritizes saved guest overrides, falls back to logged-in user
  const resolved = resolveInitialWhatsappCustomerInfo(
    {
      uid: 'u-1',
      email: 'rafi@example.com',
      displayName: 'Rafi Ahmed',
      role: 'customer',
      phone: '01711112222',
      address: 'Road 7, Dhanmondi',
      district: 'Dhaka City',
    },
    { phone: '01899998888' }
  );
  assert.equal(resolved.name, 'Rafi Ahmed');
  assert.equal(resolved.phone, '01899998888');
  assert.equal(resolved.address, 'Road 7, Dhanmondi');
  assert.equal(resolved.district, 'Dhaka City');

  const sampleProduct = {
    id: 'prod-wa-1',
    slug: 'titan-sport-smartwatch',
    name: { bn: 'টাইটান স্মার্টওয়াচ', en: 'Titan Sport Smartwatch' },
    description: { bn: '', en: '' },
    category: 'electronics',
    categoryName: { bn: 'ইলেকট্রনিক্স', en: 'Electronics' },
    price: 5290,
    rating: 4.9,
    reviewCount: 40,
    stock: 10,
    sku: 'TS-SW-02',
    image: '',
    salesCount: 100,
    createdAt: '',
  };

  // Pre-filled message & wa.me URL include product details, variant, customization, and customer info
  const result = buildDirectWhatsappOrderUrl({
    product: sampleProduct,
    quantity: 2,
    unitPrice: 5290,
    lang: 'en',
    storeSettings: {
      storeNameEn: 'AmarDokan',
      directWhatsappOrderNumber: '01799001122',
      adminWhatsappNumbers: '01712345678',
    } as StoreSettings,
    selectedColor: 'Titanium Silver',
    selectedSize: '45mm',
    customization: { mainImage: 'https://example.com/photo.jpg', noteText: 'Gift wrap please' },
    customer: {
      name: 'Nadia Karim',
      phone: '01755667788',
      address: 'House 10, Banani',
      district: 'Dhaka City',
    },
    productUrl: 'https://amardokan.com/#store',
  });

  assert.equal(result.phone, '8801799001122');
  assert.ok(result.url.startsWith('https://wa.me/8801799001122?text='));
  assert.ok(result.message.includes('Titan Sport Smartwatch'));
  assert.ok(result.message.includes('TS-SW-02'));
  assert.ok(result.message.includes('Titanium Silver'));
  assert.ok(result.message.includes('45mm'));
  assert.ok(result.message.includes('৳10,580'));
  assert.ok(result.message.includes('Gift wrap please'));
  assert.ok(result.message.includes('Nadia Karim'));
  assert.ok(result.message.includes('01755667788'));
  assert.ok(result.message.includes('House 10, Banani'));

  // Optional lines (variant & customNote) are omitted cleanly when not applicable
  const minimalMessage = buildDirectWhatsappOrderMessage({
    product: sampleProduct,
    quantity: 1,
    unitPrice: 5290,
    lang: 'en',
  });
  assert.equal(minimalMessage.includes('• Variant:'), false);
  assert.equal(minimalMessage.includes('• Custom Details:'), false);
  assert.ok(minimalMessage.includes('[Your Name]'));
});

import {
  countActiveLowStockAlerts,
  countUnreadLowStockAlerts,
  DEFAULT_LOW_STOCK_THRESHOLD,
  evaluateProductStockAlert,
  getLowStockProducts,
  isLowStockAlertsEnabled,
  MAX_LOW_STOCK_THRESHOLD,
  MIN_LOW_STOCK_THRESHOLD,
  resolveLowStockThreshold,
  sanitizeLowStockThreshold,
} from './lowStock';

test('low-stock threshold sanitization, strict below-threshold evaluation, product filtering, and alert counters', () => {
  // Threshold clamping & defaults
  assert.equal(DEFAULT_LOW_STOCK_THRESHOLD, 5);
  assert.equal(sanitizeLowStockThreshold(undefined), 5);
  assert.equal(sanitizeLowStockThreshold('not-a-number'), 5);
  assert.equal(sanitizeLowStockThreshold(0), MIN_LOW_STOCK_THRESHOLD);
  assert.equal(sanitizeLowStockThreshold(-10), MIN_LOW_STOCK_THRESHOLD);
  assert.equal(sanitizeLowStockThreshold(12.9), 12);
  assert.equal(sanitizeLowStockThreshold(999999), MAX_LOW_STOCK_THRESHOLD);

  // Settings resolvers
  assert.equal(isLowStockAlertsEnabled(null), true);
  assert.equal(isLowStockAlertsEnabled({ isLowStockAlertsEnabled: true } as StoreSettings), true);
  assert.equal(isLowStockAlertsEnabled({ isLowStockAlertsEnabled: false } as StoreSettings), false);
  assert.equal(resolveLowStockThreshold({ lowStockThreshold: 15 } as StoreSettings), 15);
  assert.equal(resolveLowStockThreshold(null), 5);

  // Strict < threshold semantics: 0 -> out_of_stock, 4 (<5) -> low_stock, 5 (==5) -> healthy
  assert.deepEqual(evaluateProductStockAlert(0, 5), {
    isLow: true,
    severity: 'out_of_stock',
    normalizedStock: 0,
    normalizedThreshold: 5,
  });
  assert.deepEqual(evaluateProductStockAlert(-3, 5), {
    isLow: true,
    severity: 'out_of_stock',
    normalizedStock: 0,
    normalizedThreshold: 5,
  });
  assert.deepEqual(evaluateProductStockAlert(4, 5), {
    isLow: true,
    severity: 'low_stock',
    normalizedStock: 4,
    normalizedThreshold: 5,
  });
  assert.deepEqual(evaluateProductStockAlert(5, 5), {
    isLow: false,
    severity: 'healthy',
    normalizedStock: 5,
    normalizedThreshold: 5,
  });

  // getLowStockProducts excludes deleted items & threshold-equal items, sorts 0 first then ascending
  const sampleProducts: Product[] = [
    {
      id: 'p-healthy',
      slug: 'healthy',
      name: { bn: 'সুস্থ', en: 'Healthy' },
      description: { bn: '', en: '' },
      category: 'cat',
      categoryName: { bn: 'ক্যাট', en: 'Cat' },
      price: 500,
      rating: 4.5,
      reviewCount: 2,
      stock: 5,
      sku: 'H1',
      image: '',
      salesCount: 0,
      createdAt: '',
    },
    {
      id: 'p-low-3',
      slug: 'low-3',
      name: { bn: 'কম ৩', en: 'Low 3' },
      description: { bn: '', en: '' },
      category: 'cat',
      categoryName: { bn: 'ক্যাট', en: 'Cat' },
      price: 500,
      rating: 4.5,
      reviewCount: 2,
      stock: 3,
      sku: 'L3',
      image: '',
      salesCount: 0,
      createdAt: '',
    },
    {
      id: 'p-zero',
      slug: 'zero',
      name: { bn: 'শূন্য', en: 'Out' },
      description: { bn: '', en: '' },
      category: 'cat',
      categoryName: { bn: 'ক্যাট', en: 'Cat' },
      price: 500,
      rating: 4.5,
      reviewCount: 2,
      stock: 0,
      sku: 'Z0',
      image: '',
      salesCount: 0,
      createdAt: '',
    },
    {
      id: 'p-deleted',
      slug: 'deleted',
      name: { bn: 'ডিলিট', en: 'Deleted' },
      description: { bn: '', en: '' },
      category: 'cat',
      categoryName: { bn: 'ক্যাট', en: 'Cat' },
      price: 500,
      rating: 4.5,
      reviewCount: 2,
      stock: 1,
      sku: 'D1',
      image: '',
      salesCount: 0,
      createdAt: '',
      isDeleted: true,
    },
  ];
  assert.deepEqual(
    getLowStockProducts(sampleProducts, 5).map(p => p.id),
    ['p-zero', 'p-low-3']
  );

  // Active & unread alert counters
  const alerts = [
    {
      id: 1,
      productId: 10,
      productNameBn: 'ক',
      productNameEn: 'A',
      sku: 'SKU-10',
      currentStock: 0,
      threshold: 5,
      severity: 'out_of_stock' as const,
      triggerSource: 'order' as const,
      isRead: false,
      isResolved: false,
      createdAt: '2026-12-04T00:00:00Z',
      updatedAt: '2026-12-04T00:00:00Z',
    },
    {
      id: 2,
      productId: 11,
      productNameBn: 'খ',
      productNameEn: 'B',
      sku: 'SKU-11',
      currentStock: 2,
      threshold: 5,
      severity: 'low_stock' as const,
      triggerSource: 'manual_edit' as const,
      isRead: true,
      isResolved: false,
      createdAt: '2026-12-04T00:00:00Z',
      updatedAt: '2026-12-04T00:00:00Z',
    },
    {
      id: 3,
      productId: 12,
      productNameBn: 'গ',
      productNameEn: 'C',
      sku: 'SKU-12',
      currentStock: 20,
      threshold: 5,
      severity: 'low_stock' as const,
      triggerSource: 'scan' as const,
      isRead: false,
      isResolved: true,
      createdAt: '2026-12-04T00:00:00Z',
      updatedAt: '2026-12-04T00:00:00Z',
    },
  ];
  assert.equal(countActiveLowStockAlerts(alerts), 2);
  assert.equal(countUnreadLowStockAlerts(alerts), 1);

  // sanitizeStoreSettingsForClient passes low-stock configuration cleanly
  const sanitized = sanitizeStoreSettingsForClient({
    id: 1,
    isLowStockAlertsEnabled: false,
    lowStockThreshold: 12,
  });
  assert.equal(sanitized.isLowStockAlertsEnabled, false);
  assert.equal(sanitized.lowStockThreshold, 12);
});



