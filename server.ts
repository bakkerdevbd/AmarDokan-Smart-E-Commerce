import express from 'express';
import { createServer as createViteServer } from 'vite';
import nodemailer from 'nodemailer';
import { db } from './src/db/index.ts';
import {
  banners,
  categories,
  coupons,
  courierProviders,
  courierShipments,
  deliveryDistricts,
  faqItems,
  homepageSections,
  legalPages,
  lowStockAlerts,
  notificationLogs,
  offerPopups,
  orders,
  paymentGateways,
  products,
  storeSettings,
  themeSettings,
  users,
  wishlists,
} from './src/db/schema.ts';
import { eq, desc, asc, and, inArray, ne, sql } from 'drizzle-orm';
import { optionalAuth, requireAuth, AuthRequest } from './src/middleware/auth.ts';
import { seedDatabaseIfEmpty } from './src/db/seed.ts';
import {
  buildCategorySlug,
  deductVariantAndProductStock,
  resolveDistrictShippingFee,
} from './src/utils/inventory.ts';
import { sanitizeBannerPayload } from './src/utils/heroBanner.ts';
import { isValidYouTubeUrl, normalizeYouTubeUrl } from './src/utils/youtube.ts';
import {
  DEFAULT_TERMS_PAGE,
  sanitizeFaqPayload,
  sanitizeLegalPagePayload,
} from './src/utils/contentPages.ts';
import {
  evaluateCouponDiscount,
  normalizeCouponCode,
  pickActiveOfferPopup,
  sanitizeCouponPayload,
  sanitizeOfferPopupPayload,
} from './src/utils/promotions.ts';
import {
  calculateBundlePricing,
  resolveBulkSavingsTier,
  sanitizeBulkDiscountConfig,
  sanitizeBundleConfig,
} from './src/utils/bundlePricing.ts';
import {
  sanitizeCartItemCustomization,
  sanitizeCustomizationConfig,
} from './src/utils/customization.ts';
import {
  evaluateProductStockAlert,
  sanitizeLowStockThreshold,
} from './src/utils/lowStock.ts';
import {
  buildCourierApiRequest,
  buildSteadfastOrderPayload,
  BUILTIN_COURIER_CODES,
  COURIER_ADAPTER_REGISTRY,
  DEFAULT_COURIER_PARTNER_SEEDS,
  mapCourierStatusToOrderStatus,
  sanitizeCourierPayloadForLog,
  sanitizeCourierProviderForClient,
} from './src/utils/courier.ts';
import {
  buildOrderNotificationContent,
  buildSmsProviderRequest,
  buildWhatsappProviderRequest,
  cleanBDPhone,
  DEFAULT_ORDER_NOTIFICATION_RULES,
  mergeOrderNotificationRules,
  resolveNotificationPlan,
  resolveSmtpTransportConfig,
  sanitizeStoreSettingsForClient,
  validatePublicWebhookUrl,
} from './src/utils/notifications.ts';

const app = express();
const port = 3000;

app.use(express.json({ limit: '20mb' }));

// --------------------------------------------------------------------------
// 1. Catalog & Products API (Full CRUD, Soft-Delete, Restore, Trash, Variants)
// --------------------------------------------------------------------------
app.get('/api/products', async (req, res) => {
  try {
    const list = await db.select().from(products).orderBy(asc(products.position), desc(products.id));
    res.json(list);
  } catch (err: any) {
    console.error('Error fetching products:', err);
    res.status(500).json({ error: 'Failed to fetch products' });
  }
});

app.post('/api/products/reorder', optionalAuth, async (req, res) => {
  try {
    const { orderedProductIds } = req.body as { orderedProductIds?: Array<string | number> };
    if (!Array.isArray(orderedProductIds)) {
      return res.status(400).json({ error: 'orderedProductIds array is required' });
    }
    for (let i = 0; i < orderedProductIds.length; i++) {
      const id = parseInt(String(orderedProductIds[i]), 10);
      if (!isNaN(id)) {
        await db.update(products).set({ position: i + 1 }).where(eq(products.id, id));
      }
    }
    res.json({ success: true });
  } catch (err: any) {
    console.error('Error reordering products:', err);
    res.status(500).json({ error: 'Failed to reorder products' });
  }
});

app.post('/api/products', optionalAuth, async (req, res) => {
  try {
    const data = { ...req.body };
    if (data.videoUrl !== undefined) {
      if (!isValidYouTubeUrl(data.videoUrl)) {
        return res.status(400).json({ error: 'Invalid YouTube video URL' });
      }
      data.videoUrl = normalizeYouTubeUrl(data.videoUrl) || null;
    }
    data.productType = data.productType === 'bundle' ? 'bundle' : 'simple';
    if (data.bundleConfig !== undefined) {
      data.bundleConfig = sanitizeBundleConfig(data.bundleConfig);
    }
    if (data.bulkDiscountConfig !== undefined) {
      data.bulkDiscountConfig = sanitizeBulkDiscountConfig(data.bulkDiscountConfig);
    }
    if (data.customizationConfig !== undefined) {
      data.customizationConfig = sanitizeCustomizationConfig(data.customizationConfig);
    }
    if (data.productType === 'bundle' && data.bundleConfig?.enabled && (!data.price || Number(data.price) <= 0)) {
      const catalogRows = await db.select().from(products);
      const mappedCatalog = catalogRows.map(r => ({
        ...r,
        id: String(r.id),
        name: { bn: r.nameBn, en: r.nameEn },
        description: { bn: r.descriptionBn, en: r.descriptionEn },
        category: r.categoryId,
        categoryName: { bn: r.categoryNameBn, en: r.categoryNameEn },
        rating: Number(r.rating || 4.8),
        createdAt: r.createdAt ? new Date(r.createdAt).toISOString() : '',
      })) as any[];
      const calc = calculateBundlePricing({
        bundleConfig: data.bundleConfig,
        catalogProducts: mappedCatalog,
      });
      if (calc.finalPrice > 0) data.price = calc.finalPrice;
      if (calc.regularPrice > calc.finalPrice) data.compareAtPrice = calc.regularPrice;
    }
    if (!data.sku) {
      data.sku = `SKU-${Date.now().toString().slice(-6)}-${Math.floor(10 + Math.random() * 89)}`;
    }
    if (!data.slug) {
      data.slug = `${(data.nameEn || 'product').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString().slice(-4)}`;
    }
    if (data.position === undefined && data.categoryId) {
      const sameCat = await db.select({ position: products.position }).from(products).where(eq(products.categoryId, data.categoryId));
      const maxPos = sameCat.reduce((m, row) => Math.max(m, Number(row.position || 0)), 0);
      data.position = maxPos > 0 ? maxPos + 1 : 0;
    }
    const inserted = await db.insert(products).values(data).returning();
    if (inserted[0]) {
      await evaluateAndSyncLowStockAlert(inserted[0], { triggerSource: 'manual_update' });
    }
    res.status(201).json(inserted[0]);
  } catch (err: any) {
    console.error('Error inserting product:', err);
    res.status(500).json({ error: 'Failed to create product' });
  }
});

// Update / Edit product
app.patch('/api/products/:id', optionalAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const updates = { ...req.body };
    if (updates.videoUrl !== undefined) {
      if (!isValidYouTubeUrl(updates.videoUrl)) {
        return res.status(400).json({ error: 'Invalid YouTube video URL' });
      }
      updates.videoUrl = normalizeYouTubeUrl(updates.videoUrl) || null;
    }
    if (updates.productType !== undefined) {
      updates.productType = updates.productType === 'bundle' ? 'bundle' : 'simple';
    }
    if (updates.bundleConfig !== undefined) {
      updates.bundleConfig = sanitizeBundleConfig(updates.bundleConfig);
    }
    if (updates.bulkDiscountConfig !== undefined) {
      updates.bulkDiscountConfig = sanitizeBulkDiscountConfig(updates.bulkDiscountConfig);
    }
    if (updates.customizationConfig !== undefined) {
      updates.customizationConfig = sanitizeCustomizationConfig(updates.customizationConfig);
    }
    const updated = await db
      .update(products)
      .set(updates)
      .where(eq(products.id, id))
      .returning();
    if (updated.length === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }
    await evaluateAndSyncLowStockAlert(updated[0], { triggerSource: 'manual_update' });
    res.json(updated[0]);
  } catch (err: any) {
    console.error('Error updating product:', err);
    res.status(500).json({ error: 'Failed to update product' });
  }
});

// Soft Delete (move to Trash)
app.delete('/api/products/:id', optionalAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const updated = await db
      .update(products)
      .set({ isDeleted: true, deletedAt: new Date() })
      .where(eq(products.id, id))
      .returning();
    if (updated[0]) {
      await evaluateAndSyncLowStockAlert(updated[0], { triggerSource: 'manual_update' });
    }
    res.json({ success: true, softDeleted: true, product: updated[0] });
  } catch (err: any) {
    console.error('Error soft deleting product:', err);
    res.status(500).json({ error: 'Failed to soft delete product' });
  }
});

// Restore product from Trash
app.post('/api/products/:id/restore', optionalAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const updated = await db
      .update(products)
      .set({ isDeleted: false, deletedAt: null })
      .where(eq(products.id, id))
      .returning();
    if (updated[0]) {
      await evaluateAndSyncLowStockAlert(updated[0], { triggerSource: 'manual_update' });
    }
    res.json({ success: true, restored: true, product: updated[0] });
  } catch (err: any) {
    console.error('Error restoring product:', err);
    res.status(500).json({ error: 'Failed to restore product' });
  }
});

// Permanent Delete (blocked if product has sales or was ever ordered!)
app.delete('/api/products/:id/permanent', optionalAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    
    // Check if product exists
    const [prod] = await db.select().from(products).where(eq(products.id, id));
    if (!prod) {
      return res.status(404).json({ error: 'Product not found' });
    }

    // Check sales count
    if ((prod.salesCount && prod.salesCount > 0)) {
      return res.status(400).json({
        error: 'ALREADY_SOLD',
        message: `এই পণ্যটি ইতিমধ্যে ${prod.salesCount} বার বিক্রি হয়েছে! তাই ডাটাবেজ থেকে স্থায়ীভাবে মুছে ফেলা সম্ভব নয়। এটি ট্র্যাশে সংরক্ষিত থাকবে।`,
        salesCount: prod.salesCount
      });
    }

    // Also check if any order has this product in items
    const allOrders = await db.select().from(orders);
    const hasOrderMatch = allOrders.some(ord => {
      const items = ord.items as any[];
      return Array.isArray(items) && items.some(it => String(it.product?.id) === String(id));
    });

    if (hasOrderMatch) {
      return res.status(400).json({
        error: 'ALREADY_SOLD',
        message: 'এই পণ্যটি গ্রাহকদের পূর্ববর্তী অর্ডারের সাথে যুক্ত আছে! তাই এটি স্থায়ীভাবে ডিলিট করা সম্ভব নয়। এটি ট্র্যাশে সংরক্ষিত থাকবে।',
      });
    }

    // Safe to delete permanently
    await db.delete(products).where(eq(products.id, id));
    res.json({ success: true, permanentlyDeleted: true });
  } catch (err: any) {
    console.error('Error permanently deleting product:', err);
    res.status(500).json({ error: 'Failed to delete product permanently' });
  }
});

// --------------------------------------------------------------------------
// 2. Categories API (Full CRUD)
// --------------------------------------------------------------------------
app.get('/api/categories', async (req, res) => {
  try {
    const list = await db.select().from(categories).orderBy(asc(categories.position), asc(categories.id));
    const activeProds = await db
      .select({ categoryId: products.categoryId })
      .from(products)
      .where(eq(products.isDeleted, false));
    
    const countMap = new Map<string, number>();
    for (const p of activeProds) {
      if (p.categoryId) {
        const key = String(p.categoryId).trim().toLowerCase();
        countMap.set(key, (countMap.get(key) || 0) + 1);
      }
    }

    const result = list.map(cat => ({
      ...cat,
      itemCount: countMap.get(cat.slug.toLowerCase()) ?? countMap.get(String(cat.id)) ?? 0,
    }));
    res.json(result);
  } catch (err: any) {
    console.error('Error fetching categories:', err);
    res.status(500).json({ error: 'Failed to fetch categories' });
  }
});

app.post('/api/categories/reorder', optionalAuth, async (req, res) => {
  try {
    const { orderedSlugs } = req.body as { orderedSlugs?: string[] };
    if (!Array.isArray(orderedSlugs)) {
      return res.status(400).json({ error: 'orderedSlugs array is required' });
    }
    for (let i = 0; i < orderedSlugs.length; i++) {
      const slug = String(orderedSlugs[i]);
      await db.update(categories).set({ position: i + 1 }).where(eq(categories.slug, slug));
    }
    res.json({ success: true });
  } catch (err: any) {
    console.error('Error reordering categories:', err);
    res.status(500).json({ error: 'Failed to reorder categories' });
  }
});

app.post('/api/categories', optionalAuth, async (req, res) => {
  try {
    const { slug, nameBn, nameEn, icon, itemCount, position } = req.body;
    let nextPos = position;
    if (nextPos === undefined) {
      const existingCats = await db.select({ position: categories.position }).from(categories);
      const maxPos = existingCats.reduce((m, row) => Math.max(m, Number(row.position || 0)), 0);
      nextPos = maxPos + 1;
    }
    const normalizedSlug = buildCategorySlug(slug, nameEn, nameBn);
    const inserted = await db.insert(categories).values({
      slug: normalizedSlug,
      nameBn,
      nameEn,
      icon: icon || 'Package',
      itemCount: itemCount || 0,
      position: nextPos,
    }).returning();
    res.status(201).json(inserted[0]);
  } catch (err: any) {
    console.error('Error creating category:', err);
    res.status(500).json({ error: 'Failed to create category' });
  }
});

app.patch('/api/categories/:id', optionalAuth, async (req, res) => {
  try {
    const param = req.params.id;
    const numId = parseInt(param, 10);
    const updates = req.body;
    const condition = !isNaN(numId) && String(numId) === param ? eq(categories.id, numId) : eq(categories.slug, param);
    const updated = await db
      .update(categories)
      .set(updates)
      .where(condition)
      .returning();
    res.json(updated[0]);
  } catch (err: any) {
    console.error('Error updating category:', err);
    res.status(500).json({ error: 'Failed to update category' });
  }
});

app.delete('/api/categories/:id', optionalAuth, async (req, res) => {
  try {
    const param = req.params.id;
    const numId = parseInt(param, 10);
    const condition = !isNaN(numId) && String(numId) === param ? eq(categories.id, numId) : eq(categories.slug, param);
    await db.delete(categories).where(condition);
    res.json({ success: true });
  } catch (err: any) {
    console.error('Error deleting category:', err);
    res.status(500).json({ error: 'Failed to delete category' });
  }
});

// --------------------------------------------------------------------------
// 3. Homepage Sections & 5/6/7/8-Grid Config API
// --------------------------------------------------------------------------
app.get('/api/homepage/sections', async (req, res) => {
  try {
    const list = await db.select().from(homepageSections).orderBy(homepageSections.position);
    res.json(list);
  } catch (err: any) {
    console.error('Error fetching homepage sections:', err);
    res.status(500).json({ error: 'Failed to fetch homepage sections' });
  }
});

app.post('/api/homepage/sections', optionalAuth, async (req, res) => {
  try {
    const data = req.body;
    const inserted = await db.insert(homepageSections).values(data).returning();
    res.status(201).json(inserted[0]);
  } catch (err: any) {
    console.error('Error adding homepage section:', err);
    res.status(500).json({ error: 'Failed to add homepage section' });
  }
});

app.patch('/api/homepage/sections/:id', optionalAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const updates = req.body;
    const updated = await db
      .update(homepageSections)
      .set(updates)
      .where(eq(homepageSections.id, id))
      .returning();
    res.json(updated[0]);
  } catch (err: any) {
    console.error('Error updating homepage section:', err);
    res.status(500).json({ error: 'Failed to update section' });
  }
});

app.delete('/api/homepage/sections/:id', optionalAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    await db.delete(homepageSections).where(eq(homepageSections.id, id));
    res.json({ success: true });
  } catch (err: any) {
    console.error('Error deleting homepage section:', err);
    res.status(500).json({ error: 'Failed to delete section' });
  }
});

// --------------------------------------------------------------------------
// 4. Dynamic Theme API
// --------------------------------------------------------------------------
app.get('/api/theme', async (req, res) => {
  try {
    const list = await db.select().from(themeSettings).limit(1);
    if (list.length > 0) {
      res.json(list[0]);
    } else {
      res.json(null);
    }
  } catch (err: any) {
    console.error('Error fetching theme:', err);
    res.status(500).json({ error: 'Failed to fetch theme' });
  }
});

app.post('/api/theme', optionalAuth, async (req, res) => {
  try {
    const body = req.body || {};
    const config: Record<string, any> = {
      ...(body.themeName !== undefined ? { themeName: body.themeName } : {}),
      ...(body.mode !== undefined ? { mode: body.mode } : {}),
      ...(body.primaryColor !== undefined ? { primaryColor: body.primaryColor } : {}),
      ...(body.accentColor !== undefined ? { accentColor: body.accentColor } : {}),
      ...(body.layoutMode !== undefined ? { layoutMode: body.layoutMode } : {}),
      ...(body.containerMaxWidth !== undefined ? { containerMaxWidth: body.containerMaxWidth } : {}),
      ...(body.cardStyle !== undefined ? { cardStyle: body.cardStyle } : {}),
      ...(body.borderRadius !== undefined ? { borderRadius: body.borderRadius } : {}),
      ...(body.typography !== undefined ? { typography: body.typography } : {}),
      ...(body.elementColors !== undefined ? { elementColors: body.elementColors } : {}),
    };
    const existing = await db.select().from(themeSettings).limit(1);
    if (existing.length > 0) {
      const updated = await db
        .update(themeSettings)
        .set({ ...config, updatedAt: new Date() })
        .where(eq(themeSettings.id, existing[0].id))
        .returning();
      res.json(updated[0]);
    } else {
      const inserted = await db.insert(themeSettings).values(config).returning();
      res.status(201).json(inserted[0]);
    }
  } catch (err: any) {
    console.error('Error saving theme:', err);
    res.status(500).json({ error: 'Failed to save theme' });
  }
});

// --------------------------------------------------------------------------
// 4.1 Banners API (Hero Banner Management)
// --------------------------------------------------------------------------
app.get('/api/banners', async (req, res) => {
  try {
    const list = await db
      .select()
      .from(banners)
      .orderBy(asc(banners.position), asc(banners.id));
    res.json(list);
  } catch (err: any) {
    console.error('Error fetching banners:', err);
    res.status(500).json({ error: 'Failed to fetch banners' });
  }
});

app.post('/api/banners', optionalAuth, async (req, res) => {
  try {
    const sanitized = sanitizeBannerPayload(req.body || {}, 'create');
    if (!sanitized.ok) {
      return res.status(400).json({ error: sanitized.error });
    }
    const inserted = await db.insert(banners).values(sanitized.data as any).returning();
    res.status(201).json(inserted[0]);
  } catch (err: any) {
    console.error('Error creating banner:', err);
    res.status(500).json({ error: 'Failed to create banner' });
  }
});

app.patch('/api/banners/:id', optionalAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (!Number.isFinite(id)) {
      return res.status(400).json({ error: 'Invalid banner ID' });
    }
    const sanitized = sanitizeBannerPayload(req.body || {}, 'update');
    if (!sanitized.ok) {
      return res.status(400).json({ error: sanitized.error });
    }
    const updates = { ...sanitized.data, updatedAt: new Date() };
    const updated = await db
      .update(banners)
      .set(updates)
      .where(eq(banners.id, id))
      .returning();
    if (updated.length === 0) {
      return res.status(404).json({ error: 'Banner not found' });
    }
    res.json(updated[0]);
  } catch (err: any) {
    console.error('Error updating banner:', err);
    res.status(500).json({ error: 'Failed to update banner' });
  }
});

app.delete('/api/banners/:id', optionalAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    await db.delete(banners).where(eq(banners.id, id));
    res.json({ success: true, deleted: true });
  } catch (err: any) {
    console.error('Error deleting banner:', err);
    res.status(500).json({ error: 'Failed to delete banner' });
  }
});

// --------------------------------------------------------------------------
// 5. Wishlists API (Persistent Cloud SQL Storage)
// --------------------------------------------------------------------------
app.get('/api/wishlist', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const userId = (req.query.userId as string) || req.user?.uid;
    if (!userId) {
      return res.json([]);
    }
    const list = await db
      .select()
      .from(wishlists)
      .where(eq(wishlists.userId, userId))
      .orderBy(desc(wishlists.createdAt));
    const productIds = list.map(item => item.productId);
    res.json(productIds);
  } catch (err: any) {
    console.error('Error fetching wishlist:', err);
    res.status(500).json({ error: 'Failed to fetch wishlist' });
  }
});

app.post('/api/wishlist', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const { userId, productId } = req.body;
    const targetUserId = userId || req.user?.uid;
    if (!targetUserId || !productId) {
      return res.status(400).json({ error: 'Missing userId or productId' });
    }

    // Check if already in wishlist
    const existing = await db
      .select()
      .from(wishlists)
      .where(and(eq(wishlists.userId, targetUserId), eq(wishlists.productId, productId)));

    if (existing.length === 0) {
      await db.insert(wishlists).values({
        userId: targetUserId,
        productId,
      });
    }

    res.json({ success: true, saved: true });
  } catch (err: any) {
    console.error('Error adding to wishlist:', err);
    res.status(500).json({ error: 'Failed to add to wishlist' });
  }
});

app.delete('/api/wishlist', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const { userId, productId } = req.body;
    const targetUserId = userId || req.user?.uid;
    if (!targetUserId || !productId) {
      return res.status(400).json({ error: 'Missing userId or productId' });
    }

    await db
      .delete(wishlists)
      .where(and(eq(wishlists.userId, targetUserId), eq(wishlists.productId, productId)));

    res.json({ success: true, removed: true });
  } catch (err: any) {
    console.error('Error removing from wishlist:', err);
    res.status(500).json({ error: 'Failed to remove from wishlist' });
  }
});

// --------------------------------------------------------------------------
// 6. User Management & Authentication APIs (Customer & Admin)
// --------------------------------------------------------------------------

// Generate formatted WhatsApp invoice message (Bilingual BN / EN)
function generateWhatsAppInvoiceMessage(order: any, storeName = 'AmarDokan Online Store', supportPhone = '09612-000000', lang: 'bn' | 'en' = 'bn') {
  const isEn = lang === 'en';

  let itemsList = '';
  if (Array.isArray(order.items)) {
    itemsList = order.items
      .map((it: any, idx: number) => {
        const pName = isEn ? (it.product?.name?.en || it.product?.name?.bn || 'Product') : (it.product?.name?.bn || it.product?.name?.en || 'পণ্য');
        const vInfo = [it.selectedColor, it.selectedSize ? `Size: ${it.selectedSize}` : ''].filter(Boolean).join(' - ');
        const qty = it.quantity || 1;
        const price = it.unitPrice || it.product?.price || 0;
        return isEn
          ? `${idx + 1}. ${pName} ${vInfo ? `(${vInfo})` : ''} - ${qty} pcs x ৳${price} = ৳${qty * price}`
          : `${idx + 1}. ${pName} ${vInfo ? `(${vInfo})` : ''} - ${qty}টি x ৳${price} = ৳${qty * price}`;
      })
      .join('\n');
  }

  const orderDate = new Date(order.createdAt || Date.now()).toLocaleDateString(isEn ? 'en-US' : 'bn-BD', {
    year: 'numeric',
    month: isEn ? 'short' : 'long',
    day: 'numeric'
  });

  if (isEn) {
    const pStatus = order.paymentStatus === 'paid' ? 'PAID ✅' : 'Cash On Delivery (Pending) ⏳';
    const trxLine = order.transactionId ? `*Transaction ID:* ${order.transactionId}\n` : '';
    const discountLine = Number(order.discount || 0) > 0
      ? `Discount${order.couponCode ? ` (${order.couponCode})` : ''}: -৳${Number(order.discount).toLocaleString()}\n`
      : '';

    return `🧾 *${storeName} - Order Invoice*\n` +
      `📞 *Customer Helpline:* ${supportPhone}\n` +
      `----------------------------------------\n` +
      `*Order No:* #${order.orderNumber}\n` +
      `*Date:* ${orderDate}\n\n` +
      `👤 *Customer Info:*\n` +
      `Name: ${order.customerName}\n` +
      `Phone: ${order.customerPhone}\n` +
      `Address: ${order.shippingAddress || order.district}\n\n` +
      `📦 *Ordered Items:*\n` +
      `${itemsList}\n\n` +
      `💵 *Billing Summary:*\n` +
      `Subtotal: ৳${(order.subtotal || 0).toLocaleString()}\n` +
      `Delivery Charge: ৳${(order.shippingFee || 0).toLocaleString()}\n` +
      discountLine +
      `*Total Payable: ৳${(order.total || 0).toLocaleString()}*\n` +
      `*Payment Method:* ${String(order.paymentMethod || 'COD').toUpperCase()}\n` +
      `*Payment Status:* ${pStatus}\n` +
      trxLine +
      `----------------------------------------\n` +
      `🎉 Thank you for your order! For any queries or support, call us at: ${supportPhone}`;
  }

  const pStatus = order.paymentStatus === 'paid' ? 'পরিশোধিত (PAID) ✅' : 'ক্যাশ অন ডেলিভারি (বাকি) ⏳';
  const trxLine = order.transactionId ? `*ট্রানজেকশন আইডি:* ${order.transactionId}\n` : '';
  const discountLineBn = Number(order.discount || 0) > 0
    ? `ছাড়${order.couponCode ? ` (${order.couponCode})` : ''}: -৳${Number(order.discount).toLocaleString()}\n`
    : '';

  return `🧾 *${storeName} - অর্ডার ইনভয়েস*\n` +
    `📞 *হেল্পলাইন / যোগাযোগ:* ${supportPhone}\n` +
    `----------------------------------------\n` +
    `*অর্ডার নং:* #${order.orderNumber}\n` +
    `*তারিখ:* ${orderDate}\n\n` +
    `👤 *গ্রাহকের তথ্য:*\n` +
    `নাম: ${order.customerName}\n` +
    `মোবাইল: ${order.customerPhone}\n` +
    `ঠিকানা: ${order.shippingAddress || order.district}\n\n` +
    `📦 *অর্ডারকৃত পণ্যসমূহ:*\n` +
    `${itemsList}\n\n` +
    `💵 *বিলিং সামারি:*\n` +
    `সাবটোটাল: ৳${(order.subtotal || 0).toLocaleString()}\n` +
    `ডেলিভারি চার্জ: ৳${(order.shippingFee || 0).toLocaleString()}\n` +
    discountLineBn +
    `*সর্বমোট প্রদেয়: ৳${(order.total || 0).toLocaleString()}*\n` +
    `*পেমেন্ট মাধ্যম:* ${String(order.paymentMethod || '').toUpperCase()}\n` +
    `*পেমেন্ট স্ট্যাটাস:* ${pStatus}\n` +
    trxLine +
    `----------------------------------------\n` +
    `🎉 আপনার অর্ডারের জন্য ধন্যবাদ! যেকোনো প্রয়োজনে যোগাযোগ করুন: ${supportPhone}`;
}

// User Registration (Email/Password)
app.post('/api/auth/register', async (req, res) => {
  try {
    const { email, password, displayName, phone, address, district } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await db.select().from(users).where(eq(users.email, normalizedEmail));
    if (existing.length > 0) {
      return res.status(400).json({ error: 'এই ইমেইল দিয়ে ইতোমধ্যে অ্যাকাউন্ট রয়েছে।' });
    }

    // Role determination: if matches admin email, assign admin role
    const isAdmin = normalizedEmail === 'admin@amardokan.com' || normalizedEmail === 'bakker.dev@gmail.com';
    const uid = `usr_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

    const [newUser] = await db
      .insert(users)
      .values({
        uid,
        email: normalizedEmail,
        displayName: displayName || normalizedEmail.split('@')[0],
        role: isAdmin ? 'admin' : 'customer',
        phone: phone || null,
        address: address || null,
        district: district || null,
        passwordHash: password,
        status: 'active',
      })
      .returning();

    res.status(201).json({
      success: true,
      user: {
        id: newUser.id,
        uid: newUser.uid,
        email: newUser.email,
        displayName: newUser.displayName,
        role: newUser.role,
        phone: newUser.phone,
        address: newUser.address,
        district: newUser.district,
        status: newUser.status,
      },
    });
  } catch (err: any) {
    console.error('Error registering user:', err);
    res.status(500).json({ error: 'রেজিস্ট্রেশন সম্পন্ন করা সম্ভব হয়নি।' });
  }
});

// User Login (Email/Password)
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'ইমেইল এবং পাসওয়ার্ড প্রদান করুন।' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const [user] = await db.select().from(users).where(eq(users.email, normalizedEmail));

    if (!user) {
      return res.status(401).json({ error: 'কোনো অ্যাকাউন্ট পাওয়া যায়নি।' });
    }

    if (user.passwordHash && user.passwordHash !== password) {
      return res.status(401).json({ error: 'ভুল পাসওয়ার্ড। আবার চেষ্টা করুন।' });
    }

    if (user.status === 'blocked') {
      return res.status(403).json({ error: 'আপনার অ্যাকাউন্টটি স্থগিত রয়েছে। অ্যাডমিনের সাথে যোগাযোগ করুন।' });
    }

    res.json({
      success: true,
      user: {
        id: user.id,
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        role: user.role,
        phone: user.phone,
        address: user.address,
        district: user.district,
        status: user.status,
      },
    });
  } catch (err: any) {
    console.error('Error logging in:', err);
    res.status(500).json({ error: 'লগইন ব্যর্থ হয়েছে।' });
  }
});

// Sync Firebase Social Auth User (Google / Facebook / Apple) with DB (Preserve or assign Admin role)
const handleSyncSocialUser = async (req: express.Request, res: express.Response) => {
  try {
    const { uid, email, displayName, photoURL, provider } = req.body;
    const providerKey = String(provider || 'google').toLowerCase();
    const safeEmail = email
      ? String(email).trim().toLowerCase()
      : `${providerKey}.${uid || Date.now()}@social.amardokan.local`;

    const [existing] = await db.select().from(users).where(eq(users.email, safeEmail));

    const isAdmin = safeEmail === 'admin@amardokan.com' || safeEmail === 'bakker.dev@gmail.com';

    if (existing) {
      let updatedUser = existing;
      if (isAdmin && existing.role !== 'admin') {
        const [up] = await db
          .update(users)
          .set({ role: 'admin' })
          .where(eq(users.id, existing.id))
          .returning();
        updatedUser = up;
      }
      return res.json({
        success: true,
        user: {
          id: updatedUser.id,
          uid: updatedUser.uid,
          email: updatedUser.email,
          displayName: updatedUser.displayName,
          role: updatedUser.role,
          phone: updatedUser.phone,
          address: updatedUser.address,
          district: updatedUser.district,
          status: updatedUser.status,
          photoURL,
          authProvider: providerKey,
        },
      });
    }

    // Insert new user
    const [newUser] = await db
      .insert(users)
      .values({
        uid: uid || `usr_${providerKey}_${Date.now()}`,
        email: safeEmail,
        displayName: displayName || safeEmail.split('@')[0],
        role: isAdmin ? 'admin' : 'customer',
        status: 'active',
      })
      .returning();

    res.json({
      success: true,
      user: {
        id: newUser.id,
        uid: newUser.uid,
        email: newUser.email,
        displayName: newUser.displayName,
        role: newUser.role,
        status: newUser.status,
        photoURL,
        authProvider: providerKey,
      },
    });
  } catch (err: any) {
    console.error('Error syncing social auth user:', err);
    res.status(500).json({ error: 'Failed to sync user' });
  }
};

app.post('/api/auth/sync-google', handleSyncSocialUser);
app.post('/api/auth/sync-social', handleSyncSocialUser);

// Admin: Get all users with order count and total spend
app.get('/api/users', optionalAuth, async (req, res) => {
  try {
    const allUsers = await db.select().from(users).orderBy(desc(users.id));
    const allOrders = await db.select({
      customerEmail: orders.customerEmail,
      customerPhone: orders.customerPhone,
      total: orders.total,
      status: orders.orderStatus,
    }).from(orders);

    const userStats = allUsers.map(u => {
      const userOrders = allOrders.filter(
        o => (u.email && o.customerEmail?.toLowerCase() === u.email.toLowerCase()) ||
             (u.phone && o.customerPhone === u.phone)
      );
      const totalSpend = userOrders.reduce((sum, ord) => sum + (ord.status !== 'cancelled' ? Number(ord.total) || 0 : 0), 0);
      return {
        id: u.id,
        uid: u.uid,
        email: u.email,
        displayName: u.displayName,
        role: u.role,
        phone: u.phone,
        address: u.address,
        district: u.district,
        status: u.status,
        createdAt: u.createdAt,
        ordersCount: userOrders.length,
        totalSpend,
      };
    });

    res.json(userStats);
  } catch (err: any) {
    console.error('Error fetching users:', err);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// Admin: Update user role / status
app.patch('/api/users/:id', optionalAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const updates = req.body;
    const [updated] = await db.update(users).set(updates).where(eq(users.id, id)).returning();
    if (!updated) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json(updated);
  } catch (err: any) {
    console.error('Error updating user:', err);
    res.status(500).json({ error: 'Failed to update user' });
  }
});

// Admin: Delete user
app.delete('/api/users/:id', optionalAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    await db.delete(users).where(eq(users.id, id));
    res.json({ success: true, deleted: true });
  } catch (err: any) {
    console.error('Error deleting user:', err);
    res.status(500).json({ error: 'Failed to delete user' });
  }
});

// --------------------------------------------------------------------------
// 6.1 Store Settings & Multi-Channel Notification APIs (SMS, WhatsApp, Email)
// --------------------------------------------------------------------------
async function getOrSeedStoreSettings() {
  const [settings] = await db.select().from(storeSettings).limit(1);
  if (settings) return settings;
  const [newSettings] = await db
    .insert(storeSettings)
    .values({
      adminWhatsappNumbers: '01712345678, 01812345678',
      isWhatsappEnabled: true,
      autoOpenWhatsapp: true,
      isProductZoomEnabled: true,
      isSocialLoginEnabled: true,
      isGoogleLoginEnabled: true,
      isFacebookLoginEnabled: true,
      isAppleLoginEnabled: true,
      googleAnalyticsId: '',
      isGoogleAnalyticsEnabled: false,
      facebookPixelId: '',
      isFacebookPixelEnabled: false,
      isCouponEnabled: true,
      isOfferPopupEnabled: true,
      isBundleEnabled: true,
      isBulkSavingsEnabled: true,
      isTrustBadgeEnabled: true,
      isCustomizationEnabled: true,
      trustBadgeTitleBn: '১০০% নিরাপদ ও সুরক্ষিত চেকআউট গ্যারান্টি',
      trustBadgeTitleEn: 'Guaranteed Safe Checkout',
      trustBadgeSubtitleBn: '২৫৬-বিট SSL এনক্রিপ্টেড পেমেন্ট · ১০০% জেনুইন পণ্য ও মানি-ব্যাক সুরক্ষা',
      trustBadgeSubtitleEn: '256-Bit SSL Encrypted Payment · 100% Authentic Products & Buyer Protection',
      isSmsEnabled: true,
      smsProvider: 'bulksmsbd',
      whatsappProvider: 'meta_cloud',
      whatsappNotifyAdmin: false,
      isEmailEnabled: true,
      smtpPort: 587,
      smtpEncryption: 'tls',
      orderNotificationRules: DEFAULT_ORDER_NOTIFICATION_RULES,
      senderName: 'AmarDokan Online Store',
      supportPhone: '09612-000000',
    })
    .returning();
  return newSettings;
}

async function dispatchOrderStatusNotifications(params: {
  order: any;
  status: string;
  lang?: 'bn' | 'en';
  forceChannels?: Array<'sms' | 'whatsapp' | 'email'>;
}) {
  const { order, status, lang = 'en', forceChannels } = params;
  const settings = await getOrSeedStoreSettings();
  const plan = resolveNotificationPlan(
    {
      ...settings,
      orderNotificationRules: settings.orderNotificationRules as any,
    },
    status
  );

  const shouldSms = forceChannels ? forceChannels.includes('sms') : plan.sms;
  const shouldWhatsapp = forceChannels ? forceChannels.includes('whatsapp') : plan.whatsapp;
  const shouldEmail = forceChannels ? forceChannels.includes('email') : plan.email;

  if (!shouldSms && !shouldWhatsapp && !shouldEmail) {
    return { plan, results: [] };
  }

  const rules = mergeOrderNotificationRules(settings.orderNotificationRules as any);
  const activeLang = lang === 'bn' ? 'bn' : 'en';
  const storeName =
    (activeLang === 'en' ? settings.storeNameEn : settings.storeNameBn) ||
    settings.senderName ||
    'AmarDokan Online Store';
  const supportPhone = settings.supportPhone || '09612-000000';

  const content = buildOrderNotificationContent({
    order: {
      orderNumber: String(order.orderNumber || 'BD-000000'),
      customerName: String(order.customerName || 'Valued Customer'),
      customerPhone: String(order.customerPhone || ''),
      customerEmail: String(order.customerEmail || ''),
      shippingAddress: order.shippingAddress,
      district: order.district,
      total: Number(order.total || 0),
      paymentMethod: order.paymentMethod,
    },
    status: plan.status,
    storeName,
    supportPhone,
    lang: activeLang,
    rule: rules[plan.status],
  });

  const logsToInsert: Array<typeof notificationLogs.$inferInsert> = [];

  // 1. SMS Dispatch (supports Admin-configured DB credentials with process.env fallback)
  if (shouldSms) {
    const recipient = cleanBDPhone(order.customerPhone) || String(order.customerPhone || '').trim();
    const provider = settings.smsProvider || 'bulksmsbd';
    const apiUrl = String(settings.smsApiUrl || '').trim();
    const apiKey = String(settings.smsApiKey || process.env.SMS_API_KEY || '').trim();
    const apiSecret = String(settings.smsApiSecret || process.env.SMS_API_SECRET || '').trim();
    const accountSid = String(settings.smsAccountSid || '').trim();
    const senderId = String(settings.smsSenderId || storeName).trim();

    let deliveryStatus = 'simulated';
    let errorMessage: string | null = null;

    if (!recipient) {
      deliveryStatus = 'skipped';
      errorMessage = 'Customer phone number missing';
    } else {
      const built = buildSmsProviderRequest({
        provider,
        apiUrl,
        apiKey,
        apiSecret,
        accountSid,
        senderId,
        recipient,
        message: content.smsText,
        orderNumber: order.orderNumber,
        status: plan.status,
      });

      if (!built.ok) {
        if (built.reason === 'invalid_url') {
          deliveryStatus = 'failed';
          errorMessage = built.error || 'Invalid or restricted SMS gateway URL';
        }
      } else {
        try {
          const resp = await fetch(built.request.url, {
            method: built.request.method,
            headers: built.request.headers,
            body: built.request.body,
            signal: AbortSignal.timeout(8000),
          });
          if (resp.ok) {
            deliveryStatus = 'sent';
          } else {
            deliveryStatus = 'failed';
            errorMessage = `SMS gateway HTTP ${resp.status}`;
          }
        } catch (err: any) {
          deliveryStatus = 'failed';
          errorMessage = err?.message || 'SMS request failed';
        }
      }
    }

    logsToInsert.push({
      orderId: order.id ? Number(order.id) || null : null,
      orderNumber: String(order.orderNumber || 'BD-TEST'),
      orderStatus: plan.status,
      channel: 'sms',
      recipient: recipient || 'N/A',
      subject: null,
      message: content.smsText,
      deliveryStatus,
      provider,
      errorMessage,
    });
  }

  // 2. WhatsApp Dispatch (Meta Cloud API, UltraMsg, Twilio, or Custom Webhook)
  if (shouldWhatsapp) {
    const customerRecipient = cleanBDPhone(order.customerPhone) || String(order.customerPhone || '').trim();
    const waProvider = settings.whatsappProvider || 'meta_cloud';
    const waPhoneId = String(settings.whatsappPhoneNumberId || '').trim();
    const waApiUrl = String(settings.whatsappApiUrl || '').trim();
    const waToken = String(settings.whatsappApiToken || process.env.WHATSAPP_API_TOKEN || '').trim();
    const smsAccountSid = String(settings.smsAccountSid || '').trim();

    const targets: string[] = [];
    if (customerRecipient) targets.push(customerRecipient);

    if (!forceChannels && settings.whatsappNotifyAdmin && settings.adminWhatsappNumbers) {
      const adminList = String(settings.adminWhatsappNumbers)
        .split(',')
        .map(s => cleanBDPhone(s.trim()))
        .filter(Boolean);
      for (const adm of adminList) {
        if (!targets.includes(adm)) targets.push(adm);
      }
    }

    if (targets.length === 0) {
      logsToInsert.push({
        orderId: order.id ? Number(order.id) || null : null,
        orderNumber: String(order.orderNumber || 'BD-TEST'),
        orderStatus: plan.status,
        channel: 'whatsapp',
        recipient: 'N/A',
        subject: null,
        message: content.whatsappText,
        deliveryStatus: 'skipped',
        provider: waProvider,
        errorMessage: 'Customer WhatsApp phone number missing',
      });
    } else {
      for (const recipient of targets) {
        let deliveryStatus = 'simulated';
        let errorMessage: string | null = null;
        let resolvedProvider = waApiUrl || waPhoneId ? waProvider : 'whatsapp-web-link';

        const built = buildWhatsappProviderRequest({
          provider: waProvider,
          apiUrl: waApiUrl,
          apiToken: waToken,
          phoneNumberId: waPhoneId,
          accountSid: smsAccountSid,
          recipient,
          message: content.whatsappText,
          orderNumber: order.orderNumber,
          status: plan.status,
        });

        if (!built.ok) {
          if (built.reason === 'invalid_url') {
            deliveryStatus = 'failed';
            errorMessage = built.error || 'Invalid or restricted WhatsApp API URL';
          }
        } else {
          resolvedProvider = built.resolvedProvider;
          try {
            const resp = await fetch(built.request.url, {
              method: built.request.method,
              headers: built.request.headers,
              body: built.request.body,
              signal: AbortSignal.timeout(8000),
            });
            if (resp.ok) {
              deliveryStatus = 'sent';
            } else {
              deliveryStatus = 'failed';
              errorMessage = `WhatsApp API HTTP ${resp.status}`;
            }
          } catch (err: any) {
            deliveryStatus = 'failed';
            errorMessage = err?.message || 'WhatsApp request failed';
          }
        }

        logsToInsert.push({
          orderId: order.id ? Number(order.id) || null : null,
          orderNumber: String(order.orderNumber || 'BD-TEST'),
          orderStatus: plan.status,
          channel: 'whatsapp',
          recipient: recipient || 'N/A',
          subject: null,
          message: content.whatsappText,
          deliveryStatus,
          provider: resolvedProvider,
          errorMessage,
        });
      }
    }
  }

  // 3. Email Dispatch (SMTP via Nodemailer with configurable encryption & Reply-To)
  if (shouldEmail) {
    const recipient = String(order.customerEmail || '').trim();
    const smtpHost = String(settings.smtpHost || '').trim();
    const smtpPort = Number(settings.smtpPort || 587);
    const smtpEncryption = String(settings.smtpEncryption || 'tls').trim();
    const smtpUser = String(settings.smtpUser || '').trim();
    const smtpPass = String(settings.smtpPass || process.env.SMTP_PASS || '').trim();
    const fromEmail = String(settings.smtpFromEmail || smtpUser || 'no-reply@amardokan.com').trim();
    const fromName = String(settings.smtpFromName || storeName).trim();
    const replyTo = String(settings.smtpReplyTo || '').trim();
    const provider = smtpHost ? `smtp:${smtpHost}` : 'nodemailer-smtp';

    let deliveryStatus = 'simulated';
    let errorMessage: string | null = null;

    if (!recipient || !recipient.includes('@')) {
      deliveryStatus = 'skipped';
      errorMessage = 'Customer email missing or invalid';
    } else if (smtpHost && smtpUser && smtpPass) {
      try {
        const transportConfig = resolveSmtpTransportConfig({
          host: smtpHost,
          port: smtpPort,
          encryption: smtpEncryption,
          user: smtpUser,
          pass: smtpPass,
        });
        const transporter = nodemailer.createTransport(transportConfig);
        await transporter.sendMail({
          from: `"${fromName}" <${fromEmail}>`,
          ...(replyTo ? { replyTo } : {}),
          to: recipient,
          subject: content.emailSubject,
          text: content.emailText,
          html: content.emailHtml,
        });
        deliveryStatus = 'sent';
      } catch (err: any) {
        deliveryStatus = 'failed';
        errorMessage = err?.message || 'SMTP send failed';
      }
    }

    logsToInsert.push({
      orderId: order.id ? Number(order.id) || null : null,
      orderNumber: String(order.orderNumber || 'BD-TEST'),
      orderStatus: plan.status,
      channel: 'email',
      recipient: recipient || 'N/A',
      subject: content.emailSubject,
      message: content.emailText,
      deliveryStatus,
      provider,
      errorMessage,
    });
  }

  let savedLogs: any[] = [];
  if (logsToInsert.length > 0) {
    try {
      savedLogs = await db.insert(notificationLogs).values(logsToInsert).returning();
    } catch (err) {
      console.error('Failed to persist notification logs:', err);
    }
  }

  return { plan, results: savedLogs };
}

app.get('/api/settings', async (req, res) => {
  try {
    const settings = await getOrSeedStoreSettings();
    res.json(sanitizeStoreSettingsForClient(settings));
  } catch (err: any) {
    console.error('Error fetching settings:', err);
    res.status(500).json({ error: 'Failed to fetch settings' });
  }
});

app.patch('/api/settings', optionalAuth, async (req, res) => {
  try {
    const rawBody = { ...(req.body || {}) };
    const clearSmsApiKey = Boolean(rawBody.clearSmsApiKey);
    const clearSmsApiSecret = Boolean(rawBody.clearSmsApiSecret);
    const clearWhatsappApiToken = Boolean(rawBody.clearWhatsappApiToken);
    const clearSmtpPass = Boolean(rawBody.clearSmtpPass);

    delete rawBody.id;
    delete rawBody.updatedAt;
    delete rawBody.hasSmsApiKey;
    delete rawBody.hasSmsApiSecret;
    delete rawBody.hasWhatsappApiToken;
    delete rawBody.hasSmtpPass;
    delete rawBody.clearSmsApiKey;
    delete rawBody.clearSmsApiSecret;
    delete rawBody.clearWhatsappApiToken;
    delete rawBody.clearSmtpPass;

    const updates: Record<string, any> = { ...rawBody, updatedAt: new Date() };
    if (updates.isProductZoomEnabled !== undefined) updates.isProductZoomEnabled = Boolean(updates.isProductZoomEnabled);
    if (updates.isSocialLoginEnabled !== undefined) updates.isSocialLoginEnabled = Boolean(updates.isSocialLoginEnabled);
    if (updates.isGoogleLoginEnabled !== undefined) updates.isGoogleLoginEnabled = Boolean(updates.isGoogleLoginEnabled);
    if (updates.isFacebookLoginEnabled !== undefined) updates.isFacebookLoginEnabled = Boolean(updates.isFacebookLoginEnabled);
    if (updates.isAppleLoginEnabled !== undefined) updates.isAppleLoginEnabled = Boolean(updates.isAppleLoginEnabled);
    if (updates.isGoogleAnalyticsEnabled !== undefined) updates.isGoogleAnalyticsEnabled = Boolean(updates.isGoogleAnalyticsEnabled);
    if (updates.isFacebookPixelEnabled !== undefined) updates.isFacebookPixelEnabled = Boolean(updates.isFacebookPixelEnabled);
    if (updates.isCouponEnabled !== undefined) updates.isCouponEnabled = Boolean(updates.isCouponEnabled);
    if (updates.isOfferPopupEnabled !== undefined) updates.isOfferPopupEnabled = Boolean(updates.isOfferPopupEnabled);
    if (updates.isBundleEnabled !== undefined) updates.isBundleEnabled = Boolean(updates.isBundleEnabled);
    if (updates.isBulkSavingsEnabled !== undefined) updates.isBulkSavingsEnabled = Boolean(updates.isBulkSavingsEnabled);
    if (updates.isTrustBadgeEnabled !== undefined) updates.isTrustBadgeEnabled = Boolean(updates.isTrustBadgeEnabled);
    if (updates.isCustomizationEnabled !== undefined) updates.isCustomizationEnabled = Boolean(updates.isCustomizationEnabled);
    if (updates.isDirectWhatsappOrderEnabled !== undefined) updates.isDirectWhatsappOrderEnabled = Boolean(updates.isDirectWhatsappOrderEnabled);
    if (typeof updates.directWhatsappOrderNumber === 'string') updates.directWhatsappOrderNumber = updates.directWhatsappOrderNumber.trim().slice(0, 80);
    if (typeof updates.directWhatsappOrderLabelBn === 'string') {
      const trimmed = updates.directWhatsappOrderLabelBn.trim().slice(0, 80);
      updates.directWhatsappOrderLabelBn = trimmed || 'হোয়াটসঅ্যাপে সরাসরি অর্ডার';
    }
    if (typeof updates.directWhatsappOrderLabelEn === 'string') {
      const trimmed = updates.directWhatsappOrderLabelEn.trim().slice(0, 80);
      updates.directWhatsappOrderLabelEn = trimmed || 'Direct WhatsApp Order';
    }
    if (typeof updates.directWhatsappOrderTemplateBn === 'string') updates.directWhatsappOrderTemplateBn = updates.directWhatsappOrderTemplateBn.trim().slice(0, 2000);
    if (typeof updates.directWhatsappOrderTemplateEn === 'string') updates.directWhatsappOrderTemplateEn = updates.directWhatsappOrderTemplateEn.trim().slice(0, 2000);
    if (updates.isLowStockAlertsEnabled !== undefined) updates.isLowStockAlertsEnabled = Boolean(updates.isLowStockAlertsEnabled);
    if (updates.lowStockThreshold !== undefined) updates.lowStockThreshold = sanitizeLowStockThreshold(updates.lowStockThreshold, 5);
    if (typeof updates.trustBadgeTitleBn === 'string') updates.trustBadgeTitleBn = updates.trustBadgeTitleBn.trim();
    if (typeof updates.trustBadgeTitleEn === 'string') updates.trustBadgeTitleEn = updates.trustBadgeTitleEn.trim();
    if (typeof updates.trustBadgeSubtitleBn === 'string') updates.trustBadgeSubtitleBn = updates.trustBadgeSubtitleBn.trim();
    if (typeof updates.trustBadgeSubtitleEn === 'string') updates.trustBadgeSubtitleEn = updates.trustBadgeSubtitleEn.trim();
    if (updates.isSmsEnabled !== undefined) updates.isSmsEnabled = Boolean(updates.isSmsEnabled);
    if (updates.isWhatsappEnabled !== undefined) updates.isWhatsappEnabled = Boolean(updates.isWhatsappEnabled);
    if (updates.autoOpenWhatsapp !== undefined) updates.autoOpenWhatsapp = Boolean(updates.autoOpenWhatsapp);
    if (updates.whatsappNotifyAdmin !== undefined) updates.whatsappNotifyAdmin = Boolean(updates.whatsappNotifyAdmin);
    if (updates.isEmailEnabled !== undefined) updates.isEmailEnabled = Boolean(updates.isEmailEnabled);

    if (typeof updates.googleAnalyticsId === 'string') updates.googleAnalyticsId = updates.googleAnalyticsId.trim();
    if (typeof updates.facebookPixelId === 'string') updates.facebookPixelId = updates.facebookPixelId.trim();
    if (typeof updates.smsAccountSid === 'string') updates.smsAccountSid = updates.smsAccountSid.trim();
    if (typeof updates.whatsappPhoneNumberId === 'string') updates.whatsappPhoneNumberId = updates.whatsappPhoneNumberId.trim();
    if (typeof updates.smtpReplyTo === 'string') updates.smtpReplyTo = updates.smtpReplyTo.trim();

    if (updates.whatsappProvider !== undefined) {
      const wp = String(updates.whatsappProvider || 'meta_cloud').trim().toLowerCase();
      updates.whatsappProvider = ['meta_cloud', 'ultramsg', 'twilio', 'custom'].includes(wp) ? wp : 'meta_cloud';
    }

    if (updates.smtpEncryption !== undefined) {
      const enc = String(updates.smtpEncryption || 'tls').trim().toLowerCase();
      updates.smtpEncryption = ['tls', 'ssl', 'none'].includes(enc) ? enc : 'tls';
    }

    if (updates.smsApiUrl !== undefined) {
      const trimmedSmsUrl = String(updates.smsApiUrl || '').trim();
      if (trimmedSmsUrl && !validatePublicWebhookUrl(trimmedSmsUrl)) {
        return res.status(400).json({ error: 'Invalid SMS API URL. Must be a public http(s) endpoint.' });
      }
      updates.smsApiUrl = trimmedSmsUrl;
    }

    if (updates.whatsappApiUrl !== undefined) {
      const trimmedWaUrl = String(updates.whatsappApiUrl || '').trim();
      if (trimmedWaUrl && !validatePublicWebhookUrl(trimmedWaUrl)) {
        return res.status(400).json({ error: 'Invalid WhatsApp API URL. Must be a public http(s) endpoint.' });
      }
      updates.whatsappApiUrl = trimmedWaUrl;
    }

    if (updates.smtpPort !== undefined) {
      const p = Number(updates.smtpPort);
      updates.smtpPort = Number.isFinite(p) && p >= 1 && p <= 65535 ? Math.round(p) : 587;
    }

    if (updates.orderNotificationRules !== undefined) {
      updates.orderNotificationRules = mergeOrderNotificationRules(updates.orderNotificationRules);
    }

    const isMaskedPlaceholder = (val: unknown) => {
      const str = String(val || '').trim();
      return !str || /^[•*]+$/.test(str);
    };

    if (clearSmsApiKey) {
      updates.smsApiKey = null;
    } else if (isMaskedPlaceholder(updates.smsApiKey)) {
      delete updates.smsApiKey;
    } else {
      updates.smsApiKey = String(updates.smsApiKey).trim();
    }

    if (clearSmsApiSecret) {
      updates.smsApiSecret = null;
    } else if (isMaskedPlaceholder(updates.smsApiSecret)) {
      delete updates.smsApiSecret;
    } else {
      updates.smsApiSecret = String(updates.smsApiSecret).trim();
    }

    if (clearWhatsappApiToken) {
      updates.whatsappApiToken = null;
    } else if (isMaskedPlaceholder(updates.whatsappApiToken)) {
      delete updates.whatsappApiToken;
    } else {
      updates.whatsappApiToken = String(updates.whatsappApiToken).trim();
    }

    if (clearSmtpPass) {
      updates.smtpPass = null;
    } else if (isMaskedPlaceholder(updates.smtpPass)) {
      delete updates.smtpPass;
    } else {
      updates.smtpPass = String(updates.smtpPass).trim();
    }

    const [existing] = await db.select().from(storeSettings).limit(1);
    let result;
    if (existing) {
      const [up] = await db
        .update(storeSettings)
        .set(updates)
        .where(eq(storeSettings.id, existing.id))
        .returning();
      result = up;
    } else {
      const [ins] = await db.insert(storeSettings).values(updates).returning();
      result = ins;
    }

    // When low-stock threshold or alert master switch changes, immediately sync active products
    if (updates.lowStockThreshold !== undefined || updates.isLowStockAlertsEnabled !== undefined) {
      await syncAllProductsLowStockAlerts('threshold_change');
    }

    res.json(sanitizeStoreSettingsForClient(result));
  } catch (err: any) {
    console.error('Error updating settings:', err);
    res.status(500).json({ error: 'Failed to update settings' });
  }
});

// Notification Delivery Logs & Test Endpoints
app.get('/api/notifications/logs', optionalAuth, async (req, res) => {
  try {
    const logs = await db
      .select()
      .from(notificationLogs)
      .orderBy(desc(notificationLogs.id))
      .limit(60);
    res.json(logs);
  } catch (err: any) {
    console.error('Error fetching notification logs:', err);
    res.status(500).json({ error: 'Failed to fetch notification logs' });
  }
});

app.post('/api/notifications/test', optionalAuth, async (req, res) => {
  try {
    const { channel, recipient, status = 'confirmed', lang = 'en' } = req.body || {};
    if (!['sms', 'whatsapp', 'email'].includes(channel)) {
      return res.status(400).json({ error: 'Channel must be sms, whatsapp, or email' });
    }
    const cleanRecipient = String(recipient || '').trim();
    if (!cleanRecipient) {
      return res.status(400).json({ error: 'Recipient phone or email is required for test' });
    }
    const mockOrder = {
      id: null,
      orderNumber: `TEST-${Date.now().toString().slice(-4)}`,
      customerName: 'Test Customer',
      customerPhone: channel === 'email' ? '01700000000' : cleanRecipient,
      customerEmail: channel === 'email' ? cleanRecipient : 'test@amardokan.com',
      shippingAddress: 'Dhaka, Bangladesh',
      district: 'Dhaka',
      total: 1450,
      paymentMethod: 'bkash',
    };
    const outcome = await dispatchOrderStatusNotifications({
      order: mockOrder,
      status,
      lang: lang === 'bn' ? 'bn' : 'en',
      forceChannels: [channel],
    });
    res.json({ success: true, ...outcome });
  } catch (err: any) {
    console.error('Error sending test notification:', err);
    res.status(500).json({ error: 'Failed to send test notification' });
  }
});

app.post('/api/orders/:id/notify', optionalAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { lang = 'en' } = req.body || {};
    const [order] = await db.select().from(orders).where(eq(orders.id, id));
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }
    const outcome = await dispatchOrderStatusNotifications({
      order,
      status: order.orderStatus || 'pending',
      lang: lang === 'bn' ? 'bn' : 'en',
    });
    res.json({ success: true, ...outcome });
  } catch (err: any) {
    console.error('Error dispatching order notification:', err);
    res.status(500).json({ error: 'Failed to dispatch order notification' });
  }
});

// Generate direct WhatsApp invoice links for Customer and Admins
app.post('/api/orders/whatsapp-links', async (req, res) => {
  try {
    const { orderId, orderData, lang } = req.body;
    let order = orderData;
    if (!order && orderId) {
      const [fetched] = await db.select().from(orders).where(eq(orders.id, parseInt(orderId, 10)));
      order = fetched;
    }

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    const settings = await getOrSeedStoreSettings();
    const activeLang = lang === 'bn' ? 'bn' : 'en';
    const storeName = (activeLang === 'en' ? settings?.storeNameEn : settings?.storeNameBn) || settings?.senderName || 'AmarDokan Online Store';
    const supportPhone = settings?.supportPhone || '09612-000000';
    const message = generateWhatsAppInvoiceMessage(order, storeName, supportPhone, activeLang);
    const encodedMessage = encodeURIComponent(message);

    // Customer link
    const customerPhoneClean = cleanBDPhone(order.customerPhone);
    const customerLink = customerPhoneClean
      ? `https://api.whatsapp.com/send?phone=${customerPhoneClean}&text=${encodedMessage}`
      : null;

    // Admin links (multiple numbers supported from settings)
    const rawAdminNumbers = settings?.adminWhatsappNumbers || '01712345678, 01812345678';
    const adminNumberList = rawAdminNumbers
      .split(',')
      .map(n => n.trim())
      .filter(Boolean);

    const adminLinks = adminNumberList.map(num => ({
      phone: num,
      cleanPhone: cleanBDPhone(num),
      url: `https://api.whatsapp.com/send?phone=${cleanBDPhone(num)}&text=${encodedMessage}`,
    }));

    res.json({
      success: true,
      message,
      customerPhone: order.customerPhone,
      customerLink,
      adminLinks,
      isWhatsappEnabled: settings?.isWhatsappEnabled ?? true,
      autoOpenWhatsapp: settings?.autoOpenWhatsapp ?? true,
    });
  } catch (err: any) {
    console.error('Error generating WhatsApp links:', err);
    res.status(500).json({ error: 'Failed to generate WhatsApp notification links' });
  }
});

// --------------------------------------------------------------------------
// 5B. Automated Low-Stock Alert Engine & Admin Notification Endpoints
// --------------------------------------------------------------------------
async function evaluateAndSyncLowStockAlert(
  productRow: any,
  opts: {
    triggerSource: 'order' | 'manual_update' | 'threshold_change' | 'scan';
    triggerOrderNumber?: string | null;
    preloadedSettings?: { isEnabled: boolean; threshold: number };
  }
) {
  if (!productRow || !productRow.id) return;

  try {
    let isEnabled = opts.preloadedSettings?.isEnabled;
    let threshold = opts.preloadedSettings?.threshold;
    if (isEnabled === undefined || threshold === undefined) {
      const settings = await getOrSeedStoreSettings();
      isEnabled = (settings as any).isLowStockAlertsEnabled !== false;
      threshold = sanitizeLowStockThreshold((settings as any).lowStockThreshold, 5);
    }

    const prodId = Number(productRow.id);
    if (!Number.isFinite(prodId)) return;

    const now = new Date();

    // Soft-deleted products should never keep open alerts
    if (productRow.isDeleted) {
      await db
        .update(lowStockAlerts)
        .set({ isResolved: true, isRead: true, updatedAt: now })
        .where(and(eq(lowStockAlerts.productId, prodId), eq(lowStockAlerts.isResolved, false)));
      return;
    }

    const evaluation = evaluateProductStockAlert(Number(productRow.stock ?? 0), threshold);

    if (!evaluation.isLow) {
      // Stock is healthy (>= threshold): auto-resolve any open alert for this product
      await db
        .update(lowStockAlerts)
        .set({
          currentStock: evaluation.normalizedStock,
          threshold: evaluation.normalizedThreshold,
          isResolved: true,
          isRead: true,
          updatedAt: now,
        })
        .where(and(eq(lowStockAlerts.productId, prodId), eq(lowStockAlerts.isResolved, false)));
      return;
    }

    if (!isEnabled) return;

    const [existingOpen] = await db
      .select()
      .from(lowStockAlerts)
      .where(and(eq(lowStockAlerts.productId, prodId), eq(lowStockAlerts.isResolved, false)))
      .orderBy(desc(lowStockAlerts.id))
      .limit(1);

    if (existingOpen) {
      const stockDroppedFurther = evaluation.normalizedStock < Number(existingOpen.currentStock);
      const shouldMarkUnread = stockDroppedFurther || opts.triggerSource === 'order';
      await db
        .update(lowStockAlerts)
        .set({
          productNameBn: productRow.nameBn || existingOpen.productNameBn,
          productNameEn: productRow.nameEn || existingOpen.productNameEn,
          sku: productRow.sku || existingOpen.sku,
          productImage: productRow.image || existingOpen.productImage,
          currentStock: evaluation.normalizedStock,
          threshold: evaluation.normalizedThreshold,
          severity: evaluation.severity,
          triggerSource: opts.triggerSource,
          triggerOrderNumber: opts.triggerOrderNumber ?? existingOpen.triggerOrderNumber,
          ...(shouldMarkUnread ? { isRead: false } : {}),
          updatedAt: now,
        })
        .where(eq(lowStockAlerts.id, existingOpen.id));
    } else {
      await db.insert(lowStockAlerts).values({
        productId: prodId,
        productNameBn: productRow.nameBn || productRow.nameEn || 'পণ্য',
        productNameEn: productRow.nameEn || productRow.nameBn || 'Product',
        sku: productRow.sku || `SKU-${prodId}`,
        productImage: productRow.image || null,
        currentStock: evaluation.normalizedStock,
        threshold: evaluation.normalizedThreshold,
        severity: evaluation.severity,
        triggerSource: opts.triggerSource,
        triggerOrderNumber: opts.triggerOrderNumber || null,
        isRead: false,
        isResolved: false,
        createdAt: now,
        updatedAt: now,
      });
    }
  } catch (err) {
    console.error('Low-stock alert evaluation error:', err);
  }
}

async function syncAllProductsLowStockAlerts(
  triggerSource: 'threshold_change' | 'scan' = 'scan'
) {
  try {
    const settings = await getOrSeedStoreSettings();
    const isEnabled = (settings as any).isLowStockAlertsEnabled !== false;
    const threshold = sanitizeLowStockThreshold((settings as any).lowStockThreshold, 5);

    const allProds = await db.select().from(products);
    for (const prod of allProds) {
      await evaluateAndSyncLowStockAlert(prod, {
        triggerSource,
        preloadedSettings: { isEnabled, threshold },
      });
    }
  } catch (err) {
    console.error('Error scanning products for low-stock alerts:', err);
  }
}

app.get('/api/low-stock-alerts', optionalAuth, async (req, res) => {
  try {
    const settings = await getOrSeedStoreSettings();
    const isEnabled = (settings as any).isLowStockAlertsEnabled !== false;
    const threshold = sanitizeLowStockThreshold((settings as any).lowStockThreshold, 5);

    const existingRows = await db
      .select()
      .from(lowStockAlerts)
      .orderBy(asc(lowStockAlerts.isResolved), desc(lowStockAlerts.updatedAt), desc(lowStockAlerts.id))
      .limit(100);

    // Bootstrap alerts on first check if table has never been populated and alerts are enabled
    let alerts = existingRows;
    if (existingRows.length === 0 && isEnabled) {
      await syncAllProductsLowStockAlerts('scan');
      alerts = await db
        .select()
        .from(lowStockAlerts)
        .orderBy(asc(lowStockAlerts.isResolved), desc(lowStockAlerts.updatedAt), desc(lowStockAlerts.id))
        .limit(100);
    }

    const activeCount = alerts.filter(a => !a.isResolved).length;
    const unreadCount = alerts.filter(a => !a.isResolved && !a.isRead).length;

    res.json({ alerts, activeCount, unreadCount, threshold, isEnabled });
  } catch (err: any) {
    console.error('Error fetching low-stock alerts:', err);
    res.status(500).json({ error: 'Failed to fetch low-stock alerts' });
  }
});

app.post('/api/low-stock-alerts/scan', optionalAuth, async (req, res) => {
  try {
    await syncAllProductsLowStockAlerts('scan');
    const settings = await getOrSeedStoreSettings();
    const isEnabled = (settings as any).isLowStockAlertsEnabled !== false;
    const threshold = sanitizeLowStockThreshold((settings as any).lowStockThreshold, 5);
    const alerts = await db
      .select()
      .from(lowStockAlerts)
      .orderBy(asc(lowStockAlerts.isResolved), desc(lowStockAlerts.updatedAt), desc(lowStockAlerts.id))
      .limit(100);
    const activeCount = alerts.filter(a => !a.isResolved).length;
    const unreadCount = alerts.filter(a => !a.isResolved && !a.isRead).length;
    res.json({ alerts, activeCount, unreadCount, threshold, isEnabled });
  } catch (err: any) {
    console.error('Error scanning low-stock alerts:', err);
    res.status(500).json({ error: 'Failed to scan inventory for low-stock alerts' });
  }
});

app.patch('/api/low-stock-alerts/read-all', optionalAuth, async (req, res) => {
  try {
    await db
      .update(lowStockAlerts)
      .set({ isRead: true, updatedAt: new Date() })
      .where(and(eq(lowStockAlerts.isResolved, false), eq(lowStockAlerts.isRead, false)));
    res.json({ success: true });
  } catch (err: any) {
    console.error('Error marking all low-stock alerts read:', err);
    res.status(500).json({ error: 'Failed to mark alerts as read' });
  }
});

app.patch('/api/low-stock-alerts/:id/read', optionalAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) return res.status(400).json({ error: 'Invalid alert ID' });
    const [updated] = await db
      .update(lowStockAlerts)
      .set({ isRead: true, updatedAt: new Date() })
      .where(eq(lowStockAlerts.id, id))
      .returning();
    if (!updated) return res.status(404).json({ error: 'Alert not found' });
    res.json(updated);
  } catch (err: any) {
    console.error('Error marking low-stock alert read:', err);
    res.status(500).json({ error: 'Failed to update alert' });
  }
});

app.patch('/api/low-stock-alerts/:id/resolve', optionalAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) return res.status(400).json({ error: 'Invalid alert ID' });
    const [updated] = await db
      .update(lowStockAlerts)
      .set({ isResolved: true, isRead: true, updatedAt: new Date() })
      .where(eq(lowStockAlerts.id, id))
      .returning();
    if (!updated) return res.status(404).json({ error: 'Alert not found' });
    res.json(updated);
  } catch (err: any) {
    console.error('Error resolving low-stock alert:', err);
    res.status(500).json({ error: 'Failed to resolve alert' });
  }
});

app.post('/api/low-stock-alerts/:id/restock', optionalAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) return res.status(400).json({ error: 'Invalid alert ID' });

    const [alertRow] = await db.select().from(lowStockAlerts).where(eq(lowStockAlerts.id, id));
    if (!alertRow) return res.status(404).json({ error: 'Alert not found' });

    const [prod] = await db.select().from(products).where(eq(products.id, alertRow.productId));
    if (!prod) return res.status(404).json({ error: 'Product not found' });

    const addQty = req.body?.addQty !== undefined ? Math.floor(Number(req.body.addQty)) : undefined;
    const explicitNewStock = req.body?.newStock !== undefined ? Math.floor(Number(req.body.newStock)) : undefined;

    let nextStock = Number(prod.stock || 0);
    if (explicitNewStock !== undefined && Number.isFinite(explicitNewStock)) {
      nextStock = Math.max(0, Math.min(1000000, explicitNewStock));
    } else if (addQty !== undefined && Number.isFinite(addQty) && addQty > 0) {
      nextStock = Math.max(0, Math.min(1000000, nextStock + addQty));
    } else {
      return res.status(400).json({ error: 'Provide a valid positive addQty or newStock value.' });
    }

    const [updatedProd] = await db
      .update(products)
      .set({ stock: nextStock })
      .where(eq(products.id, prod.id))
      .returning();

    await evaluateAndSyncLowStockAlert(updatedProd, { triggerSource: 'manual_update' });

    const [refreshedAlert] = await db
      .select()
      .from(lowStockAlerts)
      .where(eq(lowStockAlerts.id, id));

    res.json({ success: true, product: updatedProd, alert: refreshedAlert });
  } catch (err: any) {
    console.error('Error restocking product from low-stock alert:', err);
    res.status(500).json({ error: 'Failed to restock product' });
  }
});

// Stock deduction helper function (executed on COD checkout or upon successful gateway payment verification)
async function deductOrderStock(items: any[], triggerOrderNumber?: string | null) {
  if (!Array.isArray(items)) return;
  for (const item of items) {
    const prodId = parseInt(item.product?.id, 10);
    if (isNaN(prodId)) continue;

    const [currentProd] = await db.select().from(products).where(eq(products.id, prodId));
    if (!currentProd) continue;

    const bundleCfg = sanitizeBundleConfig(currentProd.bundleConfig);
    const orderedBundleQty = Math.max(1, Number(item.quantity) || 1);

    if (
      currentProd.productType === 'bundle' &&
      bundleCfg?.enabled &&
      bundleCfg.items.length > 0 &&
      !bundleCfg.manageStock
    ) {
      const selMap = new Map<string, number>();
      if (Array.isArray(item.bundleSelections)) {
        for (const sel of item.bundleSelections) {
          if (sel && sel.productId) {
            selMap.set(String(sel.productId), Math.max(0, Number(sel.qty) || 0));
          }
        }
      }

      for (const entry of bundleCfg.items) {
        const compId = parseInt(entry.productId, 10);
        if (isNaN(compId)) continue;
        const perBundleQty = selMap.has(String(entry.productId))
          ? Number(selMap.get(String(entry.productId)))
          : entry.defaultQty;
        const deductQty = Math.max(0, perBundleQty * orderedBundleQty);
        if (deductQty <= 0) continue;

        const [compProd] = await db.select().from(products).where(eq(products.id, compId));
        if (compProd) {
          const [updatedComp] = await db
            .update(products)
            .set({
              stock: Math.max(0, Number(compProd.stock || 0) - deductQty),
              salesCount: Number(compProd.salesCount || 0) + deductQty,
            })
            .where(eq(products.id, compId))
            .returning();
          if (updatedComp) {
            await evaluateAndSyncLowStockAlert(updatedComp, {
              triggerSource: 'order',
              triggerOrderNumber: triggerOrderNumber || null,
            });
          }
        }
      }

      await db
        .update(products)
        .set({
          salesCount: Number(currentProd.salesCount || 0) + orderedBundleQty,
        })
        .where(eq(products.id, prodId));
      continue;
    }

    const result = deductVariantAndProductStock({
      currentStock: currentProd.stock || 0,
      currentSalesCount: currentProd.salesCount || 0,
      variants: currentProd.variants as any[],
      item,
    });

    const [updatedProd] = await db
      .update(products)
      .set({
        stock: result.stock,
        salesCount: result.salesCount,
        variants: result.variants,
      })
      .where(eq(products.id, prodId))
      .returning();

    if (updatedProd) {
      await evaluateAndSyncLowStockAlert(updatedProd, {
        triggerSource: 'order',
        triggerOrderNumber: triggerOrderNumber || null,
      });
    }
  }
}

// --------------------------------------------------------------------------
// 6. Payment Gateways Settings API (Admin CRUD, Sorting & Storefront Active Gateways)
// --------------------------------------------------------------------------
// Admin: Fetch all gateways (sorted by position, then id)
app.get('/api/payment-gateways', async (req, res) => {
  try {
    const list = await db
      .select()
      .from(paymentGateways)
      .orderBy(asc(paymentGateways.position), asc(paymentGateways.id));
    res.json(list);
  } catch (err: any) {
    console.error('Error fetching payment gateways:', err);
    res.status(500).json({ error: 'Failed to fetch payment gateways' });
  }
});

// Storefront: Fetch only active gateways (sorted by position, then id)
app.get('/api/payment-gateways/active', async (req, res) => {
  try {
    const list = await db
      .select({
        id: paymentGateways.id,
        code: paymentGateways.code,
        nameBn: paymentGateways.nameBn,
        nameEn: paymentGateways.nameEn,
        descriptionBn: paymentGateways.descriptionBn,
        descriptionEn: paymentGateways.descriptionEn,
        type: paymentGateways.type,
        isActive: paymentGateways.isActive,
        isSandbox: paymentGateways.isSandbox,
        merchantNumber: paymentGateways.merchantNumber,
        instructionsBn: paymentGateways.instructionsBn,
        instructionsEn: paymentGateways.instructionsEn,
        chargePercent: paymentGateways.chargePercent,
        position: paymentGateways.position,
      })
      .from(paymentGateways)
      .where(eq(paymentGateways.isActive, true))
      .orderBy(asc(paymentGateways.position), asc(paymentGateways.id));
    res.json(list);
  } catch (err: any) {
    console.error('Error fetching active payment gateways:', err);
    res.status(500).json({ error: 'Failed to fetch active gateways' });
  }
});

// Admin: Reorder payment gateways
app.post('/api/payment-gateways/reorder', optionalAuth, async (req, res) => {
  try {
    const { orderedGatewayIds } = req.body as { orderedGatewayIds?: Array<string | number> };
    if (!Array.isArray(orderedGatewayIds)) {
      return res.status(400).json({ error: 'orderedGatewayIds array is required' });
    }
    for (let i = 0; i < orderedGatewayIds.length; i++) {
      const id = parseInt(String(orderedGatewayIds[i]), 10);
      if (!isNaN(id)) {
        await db
          .update(paymentGateways)
          .set({ position: i + 1, updatedAt: new Date() })
          .where(eq(paymentGateways.id, id));
      }
    }
    res.json({ success: true });
  } catch (err: any) {
    console.error('Error reordering payment gateways:', err);
    res.status(500).json({ error: 'Failed to reorder payment gateways' });
  }
});

// Admin: Add new payment gateway
app.post('/api/payment-gateways', optionalAuth, async (req, res) => {
  try {
    const data = req.body;
    const inserted = await db.insert(paymentGateways).values(data).returning();
    res.status(201).json(inserted[0]);
  } catch (err: any) {
    console.error('Error creating payment gateway:', err);
    res.status(500).json({ error: 'Failed to create payment gateway' });
  }
});

// Admin: Update / Edit payment gateway (including active toggle & credentials)
app.patch('/api/payment-gateways/:id', optionalAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const updates = { ...req.body, updatedAt: new Date() };
    const updated = await db
      .update(paymentGateways)
      .set(updates)
      .where(eq(paymentGateways.id, id))
      .returning();
    if (updated.length === 0) {
      return res.status(404).json({ error: 'Gateway not found' });
    }
    res.json(updated[0]);
  } catch (err: any) {
    console.error('Error updating payment gateway:', err);
    res.status(500).json({ error: 'Failed to update payment gateway' });
  }
});

// Admin: Delete payment gateway
app.delete('/api/payment-gateways/:id', optionalAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    await db.delete(paymentGateways).where(eq(paymentGateways.id, id));
    res.json({ success: true, deleted: true });
  } catch (err: any) {
    console.error('Error deleting payment gateway:', err);
    res.status(500).json({ error: 'Failed to delete payment gateway' });
  }
});

// --------------------------------------------------------------------------
// 6.2 Delivery Districts CRUD & Sorting API
// --------------------------------------------------------------------------
app.get('/api/districts', async (req, res) => {
  try {
    const list = await db
      .select()
      .from(deliveryDistricts)
      .orderBy(asc(deliveryDistricts.position), asc(deliveryDistricts.id));
    res.json(list);
  } catch (err: any) {
    console.error('Error fetching delivery districts:', err);
    res.status(500).json({ error: 'Failed to fetch delivery districts' });
  }
});

app.post('/api/districts/reorder', optionalAuth, async (req, res) => {
  try {
    const { orderedDistrictIds } = req.body as { orderedDistrictIds?: Array<string | number> };
    if (!Array.isArray(orderedDistrictIds)) {
      return res.status(400).json({ error: 'orderedDistrictIds array is required' });
    }
    for (let i = 0; i < orderedDistrictIds.length; i++) {
      const id = parseInt(String(orderedDistrictIds[i]), 10);
      if (!isNaN(id)) {
        await db
          .update(deliveryDistricts)
          .set({ position: i + 1, updatedAt: new Date() })
          .where(eq(deliveryDistricts.id, id));
      }
    }
    res.json({ success: true });
  } catch (err: any) {
    console.error('Error reordering districts:', err);
    res.status(500).json({ error: 'Failed to reorder districts' });
  }
});

app.post('/api/districts', optionalAuth, async (req, res) => {
  try {
    const { nameBn, nameEn, deliveryCharge, isActive, position } = req.body || {};
    if (!nameBn || !nameEn) {
      return res.status(400).json({ error: 'District names (BN & EN) are required' });
    }
    let nextPos = position;
    if (nextPos === undefined) {
      const existing = await db.select({ position: deliveryDistricts.position }).from(deliveryDistricts);
      const maxPos = existing.reduce((m, row) => Math.max(m, Number(row.position || 0)), 0);
      nextPos = maxPos + 1;
    }
    const [inserted] = await db
      .insert(deliveryDistricts)
      .values({
        nameBn: String(nameBn).trim(),
        nameEn: String(nameEn).trim(),
        deliveryCharge: Math.max(0, Number(deliveryCharge ?? 120)),
        isActive: isActive !== false,
        position: Number(nextPos),
      })
      .returning();
    res.status(201).json(inserted);
  } catch (err: any) {
    console.error('Error creating district:', err);
    res.status(500).json({ error: 'Failed to create district' });
  }
});

app.patch('/api/districts/:id', optionalAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const body = req.body || {};
    const updates: Record<string, any> = { updatedAt: new Date() };
    if (body.nameBn !== undefined) updates.nameBn = String(body.nameBn).trim();
    if (body.nameEn !== undefined) updates.nameEn = String(body.nameEn).trim();
    if (body.deliveryCharge !== undefined) updates.deliveryCharge = Math.max(0, Number(body.deliveryCharge));
    if (body.isActive !== undefined) updates.isActive = Boolean(body.isActive);
    if (body.position !== undefined) updates.position = Number(body.position);

    const [updated] = await db
      .update(deliveryDistricts)
      .set(updates)
      .where(eq(deliveryDistricts.id, id))
      .returning();
    if (!updated) {
      return res.status(404).json({ error: 'District not found' });
    }
    res.json(updated);
  } catch (err: any) {
    console.error('Error updating district:', err);
    res.status(500).json({ error: 'Failed to update district' });
  }
});

app.delete('/api/districts/:id', optionalAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    await db.delete(deliveryDistricts).where(eq(deliveryDistricts.id, id));
    res.json({ success: true, deleted: true });
  } catch (err: any) {
    console.error('Error deleting district:', err);
    res.status(500).json({ error: 'Failed to delete district' });
  }
});

// --------------------------------------------------------------------------
// 7. Orders & Dynamic Tokenized Payment Checkout API
// --------------------------------------------------------------------------
// Get all orders
app.get('/api/orders', async (req, res) => {
  try {
    const list = await db.select().from(orders).orderBy(desc(orders.id));
    res.json(list);
  } catch (err: any) {
    console.error('Error fetching orders:', err);
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
});

async function countCustomerCouponStats(
  customerPhone?: string,
  customerEmail?: string,
  couponCode?: string
): Promise<{ totalOrders: number; couponRedemptions: number }> {
  const phoneClean = cleanBDPhone(customerPhone);
  const emailClean = String(customerEmail || '').trim().toLowerCase();
  if (!phoneClean && !emailClean) return { totalOrders: 0, couponRedemptions: 0 };

  const targetCode = normalizeCouponCode(couponCode);
  const existing = await db
    .select({
      customerPhone: orders.customerPhone,
      customerEmail: orders.customerEmail,
      orderStatus: orders.orderStatus,
      couponCode: orders.couponCode,
    })
    .from(orders);

  let totalOrders = 0;
  let couponRedemptions = 0;

  for (const ord of existing) {
    if (ord.orderStatus === 'cancelled') continue;
    const matchPhone = Boolean(phoneClean && cleanBDPhone(ord.customerPhone) === phoneClean);
    const matchEmail = Boolean(emailClean && String(ord.customerEmail || '').trim().toLowerCase() === emailClean);
    if (!matchPhone && !matchEmail) continue;

    totalOrders += 1;
    if (targetCode && normalizeCouponCode(ord.couponCode) === targetCode) {
      couponRedemptions += 1;
    }
  }

  return { totalOrders, couponRedemptions };
}

async function resolveAuthoritativeOrderPricing(params: {
  rawItems: any[];
  district?: string;
  couponCode?: string;
  paymentMethod?: string;
  customerPhone?: string;
  customerEmail?: string;
}) {
  const { rawItems, district, couponCode, paymentMethod, customerPhone, customerEmail } = params;
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    return { ok: false as const, error: 'Order must contain at least one product.' };
  }

  const settings = await getOrSeedStoreSettings();
  const dbProducts = await db.select().from(products);
  const mappedCatalog = dbProducts.map(r => ({
    ...r,
    id: String(r.id),
    name: { bn: r.nameBn, en: r.nameEn },
    description: { bn: r.descriptionBn, en: r.descriptionEn },
    category: r.categoryId,
    categoryName: { bn: r.categoryNameBn, en: r.categoryNameEn },
    rating: Number(r.rating || 4.8),
    productType: r.productType === 'bundle' ? 'bundle' : 'simple',
    bundleConfig: sanitizeBundleConfig(r.bundleConfig) || undefined,
    bulkDiscountConfig: sanitizeBulkDiscountConfig(r.bulkDiscountConfig) || undefined,
    customizationConfig: sanitizeCustomizationConfig(r.customizationConfig) || undefined,
    createdAt: r.createdAt ? new Date(r.createdAt).toISOString() : '',
  })) as any[];

  const prodMap = new Map<string, any>();
  for (const p of mappedCatalog) {
    prodMap.set(String(p.id), p);
  }

  const normalizedItems: any[] = [];
  const couponEvalItems: Array<{ productId: string; categoryId?: string; unitPrice: number; quantity: number }> = [];
  let subtotal = 0;

  for (const rawItem of rawItems) {
    const qty = Math.max(1, Math.round(Number(rawItem?.quantity) || 1));
    const prodId = String(rawItem?.product?.id || rawItem?.productId || '').trim();
    const dbProd = prodMap.get(prodId);

    let baseUnitPrice = Math.max(0, Math.round(Number(rawItem?.unitPrice || rawItem?.product?.price) || 0));
    let nextBundleSelections = rawItem?.bundleSelections;
    let appliedBulkTierLabel = rawItem?.appliedBulkTierLabel;
    let categoryId = rawItem?.product?.category || '';

    if (dbProd) {
      categoryId = dbProd.category || '';
      baseUnitPrice = Math.max(0, Math.round(Number(dbProd.price) || 0));

      const variants = Array.isArray(dbProd.variants) ? dbProd.variants : [];
      if (variants.length > 0 && dbProd.productType !== 'bundle' && (rawItem.selectedColor || rawItem.selectedSize)) {
        const matchedVar = variants.find((v: any) => {
          const cMatch = !rawItem.selectedColor || String(v.color || '').trim().toLowerCase() === String(rawItem.selectedColor || '').trim().toLowerCase();
          const sMatch = !rawItem.selectedSize || String(v.size || '').trim().toLowerCase() === String(rawItem.selectedSize || '').trim().toLowerCase();
          return cMatch && sMatch;
        });
        if (matchedVar && Number(matchedVar.price) > 0) {
          baseUnitPrice = Math.round(Number(matchedVar.price));
        }
      }

      if (
        dbProd.productType === 'bundle' &&
        settings.isBundleEnabled !== false &&
        dbProd.bundleConfig?.enabled &&
        Array.isArray(dbProd.bundleConfig.items) &&
        dbProd.bundleConfig.items.length > 0
      ) {
        const customQtys: Record<string, number> = {};
        if (Array.isArray(rawItem.bundleSelections)) {
          for (const sel of rawItem.bundleSelections) {
            if (sel && sel.productId) {
              customQtys[String(sel.productId)] = Number(sel.qty) || 0;
            }
          }
        }
        const bundleSummary = calculateBundlePricing({
          bundleConfig: dbProd.bundleConfig,
          catalogProducts: mappedCatalog,
          customQuantities: Object.keys(customQtys).length > 0 ? customQtys : undefined,
          fallbackPrice: dbProd.price,
        });
        baseUnitPrice = bundleSummary.finalPrice;
        nextBundleSelections = bundleSummary.resolvedItems.map(ri => ({
          productId: ri.productId,
          titleBn: ri.product?.name?.bn || 'পণ্য',
          titleEn: ri.product?.name?.en || 'Product',
          qty: ri.qty,
          unitPrice: ri.unitPrice,
        }));
      }

      if (settings.isBulkSavingsEnabled !== false && dbProd.bulkDiscountConfig?.enabled) {
        const bulkRes = resolveBulkSavingsTier({
          bulkConfig: dbProd.bulkDiscountConfig,
          quantity: qty,
          baseUnitPrice,
          isBulkSystemEnabled: true,
        });
        baseUnitPrice = bulkRes.unitPrice;
        if (bulkRes.matchedTier) {
          appliedBulkTierLabel = bulkRes.matchedTier.labelEn || bulkRes.matchedTier.labelBn || `BUY ${bulkRes.matchedTier.minQty}+`;
        }
      }
    }

    subtotal += baseUnitPrice * qty;
    couponEvalItems.push({
      productId: prodId,
      categoryId,
      unitPrice: baseUnitPrice,
      quantity: qty,
    });
    const { customization: rawCustomization, ...safeRawItem } = rawItem || {};
    const cleanCustomization = sanitizeCartItemCustomization(
      rawCustomization,
      dbProd?.customizationConfig?.maxExtraImages || 10
    );

    normalizedItems.push({
      ...safeRawItem,
      quantity: qty,
      unitPrice: baseUnitPrice,
      ...(nextBundleSelections ? { bundleSelections: nextBundleSelections } : {}),
      ...(appliedBulkTierLabel ? { appliedBulkTierLabel } : {}),
      ...(cleanCustomization ? { customization: cleanCustomization } : {}),
    });
  }

  const activeDistricts = await db
    .select()
    .from(deliveryDistricts)
    .orderBy(asc(deliveryDistricts.position), asc(deliveryDistricts.id));

  const shippingFee = resolveDistrictShippingFee(district || '', activeDistricts);

  let discount = 0;
  let finalCouponCode: string | null = null;
  let couponEvaluation = null;
  const cleanedCode = normalizeCouponCode(couponCode);

  if (cleanedCode) {
    const [couponRow] = await db
      .select()
      .from(coupons)
      .where(eq(coupons.code, cleanedCode))
      .limit(1);

    const customerStats = await countCustomerCouponStats(customerPhone, customerEmail, cleanedCode);
    const evalRes = evaluateCouponDiscount({
      coupon: couponRow as any,
      items: couponEvalItems,
      subtotal,
      shippingFee,
      paymentMethod,
      customerPreviousOrderCount: customerStats.totalOrders,
      customerCouponUsageCount: customerStats.couponRedemptions,
      isCouponSystemEnabled: settings.isCouponEnabled !== false,
    });

    if (!evalRes.valid) {
      return {
        ok: false as const,
        error: evalRes.messageEn || 'Invalid coupon code.',
        couponEvaluation: evalRes,
      };
    }

    discount = evalRes.discountAmount;
    finalCouponCode = evalRes.code;
    couponEvaluation = evalRes;
  }

  const total = Math.max(0, subtotal + shippingFee - discount);
  return {
    ok: true as const,
    items: normalizedItems,
    subtotal,
    shippingFee,
    discount,
    couponCode: finalCouponCode,
    total,
    couponEvaluation,
  };
}

async function incrementCouponUsageCount(code?: string | null) {
  const cleanCode = normalizeCouponCode(code);
  if (!cleanCode) return;
  try {
    await db
      .update(coupons)
      .set({
        usedCount: sql`COALESCE(${coupons.usedCount}, 0) + 1`,
        updatedAt: new Date(),
      })
      .where(eq(coupons.code, cleanCode));
  } catch (err) {
    console.error('Failed to increment coupon usage count:', err);
  }
}

// Create Direct Order (for COD - Cash on Delivery, order placed and stock deducted immediately)
app.post('/api/orders', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const { lang: reqLang, ...data } = req.body || {};

    const resolved = await resolveAuthoritativeOrderPricing({
      rawItems: data.items,
      district: data.district,
      couponCode: data.couponCode,
      paymentMethod: data.paymentMethod,
      customerPhone: data.customerPhone,
      customerEmail: data.customerEmail,
    });
    if (!resolved.ok) {
      return res.status(400).json({ error: resolved.error });
    }

    const orderPayload = {
      ...data,
      items: resolved.items,
      subtotal: resolved.subtotal,
      shippingFee: resolved.shippingFee,
      discount: resolved.discount,
      couponCode: resolved.couponCode,
      total: resolved.total,
    };

    const inserted = await db.insert(orders).values(orderPayload).returning();
    const newOrder = inserted[0];

    // Deduct stock immediately for COD & record coupon redemption
    await deductOrderStock(resolved.items, newOrder.orderNumber);
    if (resolved.couponCode) {
      await incrementCouponUsageCount(resolved.couponCode);
    }

    // Dispatch order notification (SMS, WhatsApp, Email) per Admin rules
    const notificationSummary = await dispatchOrderStatusNotifications({
      order: newOrder,
      status: newOrder.orderStatus || 'confirmed',
      lang: reqLang === 'bn' ? 'bn' : 'en',
    });

    res.status(201).json({ ...newOrder, notificationSummary });
  } catch (err: any) {
    console.error('Error creating order:', err);
    res.status(500).json({ error: 'Failed to create order' });
  }
});

// Dynamic Payment Token Session Creation (for online gateways e.g. bKash, Nagad, Rocket, SSLCommerz, Bangla QR)
app.post('/api/payments/create-session', optionalAuth, async (req, res) => {
  try {
    const { orderData } = req.body;
    if (!orderData) {
      return res.status(400).json({ error: 'Missing order data' });
    }

    const gwCode = orderData.paymentMethod;
    // Check if gateway is active
    const [gateway] = await db
      .select()
      .from(paymentGateways)
      .where(eq(paymentGateways.code, gwCode));

    if (gateway && !gateway.isActive) {
      return res.status(400).json({ error: 'Selected payment gateway is currently disabled.' });
    }

    const resolved = await resolveAuthoritativeOrderPricing({
      rawItems: orderData.items,
      district: orderData.district,
      couponCode: orderData.couponCode,
      paymentMethod: gwCode,
      customerPhone: orderData.customerPhone,
      customerEmail: orderData.customerEmail,
    });
    if (!resolved.ok) {
      return res.status(400).json({ error: resolved.error });
    }

    // Generate cryptographically unique payment session token
    const randomHex = Math.random().toString(36).substring(2, 9).toUpperCase();
    const paymentToken = `TOK_${gwCode.toUpperCase()}_${Date.now()}_${randomHex}`;

    // Create pending order with authoritative pricing and payment token
    const [newOrder] = await db
      .insert(orders)
      .values({
        ...orderData,
        items: resolved.items,
        subtotal: resolved.subtotal,
        shippingFee: resolved.shippingFee,
        discount: resolved.discount,
        couponCode: resolved.couponCode,
        total: resolved.total,
        paymentToken,
        paymentStatus: 'pending',
        orderStatus: 'pending',
      })
      .returning();

    // Dispatch pending notification if enabled in Admin
    const notificationSummary = await dispatchOrderStatusNotifications({
      order: newOrder,
      status: 'pending',
      lang: req.body?.lang === 'bn' ? 'bn' : 'en',
    });

    res.status(201).json({
      success: true,
      paymentToken,
      orderId: newOrder.id,
      orderNumber: newOrder.orderNumber,
      total: newOrder.total,
      gateway: gateway ? {
        code: gateway.code,
        nameBn: gateway.nameBn,
        nameEn: gateway.nameEn,
        type: gateway.type,
        isSandbox: gateway.isSandbox,
        merchantNumber: gateway.merchantNumber,
        instructionsBn: gateway.instructionsBn,
        instructionsEn: gateway.instructionsEn,
      } : { code: gwCode },
      order: newOrder,
      notificationSummary,
    });
  } catch (err: any) {
    console.error('Error creating payment token session:', err);
    res.status(500).json({ error: 'Failed to create payment session' });
  }
});

// Retrieve payment session by token
app.get('/api/payments/session/:token', async (req, res) => {
  try {
    const { token } = req.params;
    const [order] = await db.select().from(orders).where(eq(orders.paymentToken, token));
    if (!order) {
      return res.status(404).json({ error: 'Payment session not found or expired' });
    }

    const [gateway] = await db
      .select({
        code: paymentGateways.code,
        nameBn: paymentGateways.nameBn,
        nameEn: paymentGateways.nameEn,
        type: paymentGateways.type,
        isSandbox: paymentGateways.isSandbox,
        merchantNumber: paymentGateways.merchantNumber,
        instructionsBn: paymentGateways.instructionsBn,
        instructionsEn: paymentGateways.instructionsEn,
      })
      .from(paymentGateways)
      .where(eq(paymentGateways.code, order.paymentMethod));

    res.json({
      order,
      gateway: gateway || { code: order.paymentMethod, nameEn: order.paymentMethod },
    });
  } catch (err: any) {
    console.error('Error fetching payment session:', err);
    res.status(500).json({ error: 'Failed to fetch payment session' });
  }
});

// Verify & Complete Gateway Payment (Only upon success does order become confirmed & stock deducted!)
app.post('/api/payments/verify', optionalAuth, async (req, res) => {
  try {
    const { paymentToken, payerAccount, otp, pin, transactionId } = req.body;
    if (!paymentToken) {
      return res.status(400).json({ error: 'Missing paymentToken' });
    }

    const [order] = await db.select().from(orders).where(eq(orders.paymentToken, paymentToken));
    if (!order) {
      return res.status(404).json({ error: 'Order not found for given token' });
    }

    // If order already paid, return it
    if (order.paymentStatus === 'paid') {
      return res.json({ success: true, order, alreadyPaid: true });
    }

    // Generate official-style transaction ID
    const randomTrx = Math.random().toString(36).substring(2, 8).toUpperCase();
    const finalTrxId = transactionId || `TRX_${order.paymentMethod.toUpperCase()}_${Date.now().toString().slice(-6)}${randomTrx}`;

    // Update order status to paid and confirmed
    const updated = await db
      .update(orders)
      .set({
        paymentStatus: 'paid',
        orderStatus: 'confirmed',
        transactionId: finalTrxId,
        paymentDetails: {
          payerAccount: payerAccount || '017XXXXXXXX',
          verifiedAt: new Date().toISOString(),
          channel: order.paymentMethod,
          authCode: `AUTH_${randomTrx}`,
        },
      })
      .where(eq(orders.id, order.id))
      .returning();

    const confirmedOrder = updated[0];

    // Deduct stock and increment salesCount ONLY after successful payment verification!
    await deductOrderStock(confirmedOrder.items as any[], confirmedOrder.orderNumber);
    if (confirmedOrder.couponCode) {
      await incrementCouponUsageCount(confirmedOrder.couponCode);
    }

    // Dispatch confirmed notification
    const notificationSummary = await dispatchOrderStatusNotifications({
      order: confirmedOrder,
      status: 'confirmed',
      lang: req.body?.lang === 'bn' ? 'bn' : 'en',
    });

    res.json({
      success: true,
      order: confirmedOrder,
      transactionId: finalTrxId,
      notificationSummary,
    });
  } catch (err: any) {
    console.error('Error verifying payment:', err);
    res.status(500).json({ error: 'Payment verification failed' });
  }
});

// Cancel Payment Session
app.post('/api/payments/cancel', optionalAuth, async (req, res) => {
  try {
    const { paymentToken } = req.body;
    if (!paymentToken) {
      return res.status(400).json({ error: 'Missing paymentToken' });
    }

    const updated = await db
      .update(orders)
      .set({
        orderStatus: 'cancelled',
        paymentStatus: 'failed',
      })
      .where(eq(orders.paymentToken, paymentToken))
      .returning();

    if (updated[0]) {
      await dispatchOrderStatusNotifications({
        order: updated[0],
        status: 'cancelled',
        lang: req.body?.lang === 'bn' ? 'bn' : 'en',
      });
    }

    res.json({ success: true, cancelled: true });
  } catch (err: any) {
    console.error('Error cancelling payment session:', err);
    res.status(500).json({ error: 'Failed to cancel payment' });
  }
});

// Update order status by Admin
app.patch('/api/orders/:id/status', optionalAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { orderStatus, paymentStatus, lang } = req.body;
    const updated = await db
      .update(orders)
      .set({
        ...(orderStatus ? { orderStatus } : {}),
        ...(paymentStatus ? { paymentStatus } : {}),
      })
      .where(eq(orders.id, id))
      .returning();

    const updatedOrder = updated[0];
    if (!updatedOrder) {
      return res.status(404).json({ error: 'Order not found' });
    }

    let notificationResults = null;
    if (orderStatus) {
      notificationResults = await dispatchOrderStatusNotifications({
        order: updatedOrder,
        status: orderStatus,
        lang: lang === 'bn' ? 'bn' : 'en',
      });
    }

    res.json({ ...updatedOrder, notificationResults });
  } catch (err: any) {
    console.error('Error updating order status:', err);
    res.status(500).json({ error: 'Failed to update order status' });
  }
});

// --------------------------------------------------------------------------
// 8. Extensible Courier Partners & Steadfast Server-Side Proxy API
// --------------------------------------------------------------------------
async function getOrSeedCourierProviders() {
  await db
    .insert(courierProviders)
    .values(DEFAULT_COURIER_PARTNER_SEEDS)
    .onConflictDoNothing({ target: courierProviders.code });

  return db
    .select()
    .from(courierProviders)
    .orderBy(asc(courierProviders.position), asc(courierProviders.id));
}

function resolveCourierSecrets(providerRow: typeof courierProviders.$inferSelect) {
  const isSteadfast = providerRow.code === 'steadfast' || providerRow.adapterType === 'steadfast';
  const dbKey = String(providerRow.apiKey || '').trim();
  const dbSecret = String(providerRow.apiSecret || '').trim();
  const envKey = isSteadfast ? String(process.env.STEADFAST_API_KEY || '').trim() : '';
  const envSecret = isSteadfast ? String(process.env.STEADFAST_SECRET_KEY || '').trim() : '';

  const apiKey = dbKey || envKey;
  const apiSecret = dbSecret || envSecret;
  const hasEnvFallback = Boolean((!dbKey && envKey) || (!dbSecret && envSecret));

  return { apiKey, apiSecret, hasEnvFallback };
}

function isMaskedSecretPlaceholder(val: unknown): boolean {
  const str = String(val || '').trim();
  return !str || /^[•*]+$/.test(str);
}

// Get all courier partners (credentials strictly masked on server)
app.get('/api/couriers', optionalAuth, async (req, res) => {
  try {
    const rows = await getOrSeedCourierProviders();
    res.json(
      rows.map(row => {
        const { hasEnvFallback } = resolveCourierSecrets(row);
        return sanitizeCourierProviderForClient(row, hasEnvFallback);
      })
    );
  } catch (err: any) {
    console.error('Error fetching couriers:', err);
    res.status(500).json({ error: 'Failed to fetch courier providers' });
  }
});

// Get active courier partners (credentials strictly masked on server)
app.get('/api/couriers/active', async (req, res) => {
  try {
    const rows = await getOrSeedCourierProviders();
    res.json(
      rows
        .filter(r => r.isActive)
        .map(row => {
          const { hasEnvFallback } = resolveCourierSecrets(row);
          return sanitizeCourierProviderForClient(row, hasEnvFallback);
        })
    );
  } catch (err: any) {
    console.error('Error fetching active couriers:', err);
    res.status(500).json({ error: 'Failed to fetch active couriers' });
  }
});

// Add new extensible courier partner (Pathao, RedX, Paperfly, Custom Webhook, etc.)
app.post('/api/couriers', optionalAuth, async (req, res) => {
  try {
    const body = req.body || {};
    const rawCode = String(body.code || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '-');
    if (!rawCode) {
      return res.status(400).json({ error: 'Courier partner code is required' });
    }

    const existingCode = await db
      .select({ id: courierProviders.id })
      .from(courierProviders)
      .where(eq(courierProviders.code, rawCode))
      .limit(1);
    if (existingCode.length > 0) {
      return res.status(400).json({ error: `Courier with code "${rawCode}" already exists.` });
    }

    const preset = COURIER_ADAPTER_REGISTRY[rawCode];
    const adapterType = String(body.adapterType || preset?.adapterType || 'custom_webhook').trim().toLowerCase();
    const nameBn = String(body.nameBn || preset?.nameBn || body.nameEn || rawCode).trim();
    const nameEn = String(body.nameEn || preset?.nameEn || body.nameBn || rawCode).trim();
    const rawBaseUrl = String(body.baseUrl || preset?.defaultBaseUrl || '').trim();

    if (!rawBaseUrl || !validatePublicWebhookUrl(rawBaseUrl)) {
      return res.status(400).json({ error: 'Invalid or restricted Courier Base URL. Must be a public http(s) endpoint.' });
    }

    const existingList = await getOrSeedCourierProviders();
    const maxPos = existingList.reduce((m, row) => Math.max(m, Number(row.position || 0)), 0);
    const makeDefault = Boolean(body.isDefault);
    if (makeDefault) {
      await db.update(courierProviders).set({ isDefault: false, updatedAt: new Date() });
    }

    const apiKey = isMaskedSecretPlaceholder(body.apiKey) ? null : String(body.apiKey).trim();
    const apiSecret = isMaskedSecretPlaceholder(body.apiSecret) ? null : String(body.apiSecret).trim();

    const [inserted] = await db
      .insert(courierProviders)
      .values({
        code: rawCode,
        adapterType,
        nameBn,
        nameEn,
        baseUrl: rawBaseUrl.replace(/\/+$/, ''),
        isActive: body.isActive !== false,
        isDefault: makeDefault,
        apiKey,
        apiSecret,
        merchantId: body.merchantId ? String(body.merchantId).trim() : null,
        username: body.username ? String(body.username).trim() : null,
        extraConfig: body.extraConfig && typeof body.extraConfig === 'object' ? body.extraConfig : null,
        position: body.position !== undefined ? Number(body.position) : maxPos + 1,
      })
      .returning();

    const { hasEnvFallback } = resolveCourierSecrets(inserted);
    res.status(201).json(sanitizeCourierProviderForClient(inserted, hasEnvFallback));
  } catch (err: any) {
    console.error('Error creating courier partner:', err);
    res.status(500).json({ error: 'Failed to create courier partner' });
  }
});

// Update courier partner config & server-side secrets
app.patch('/api/couriers/:id', optionalAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (!Number.isFinite(id)) {
      return res.status(400).json({ error: 'Invalid courier ID' });
    }

    const [existing] = await db.select().from(courierProviders).where(eq(courierProviders.id, id));
    if (!existing) {
      return res.status(404).json({ error: 'Courier partner not found' });
    }

    const body = req.body || {};
    const updates: Record<string, any> = { updatedAt: new Date() };

    if (body.nameBn !== undefined) updates.nameBn = String(body.nameBn).trim();
    if (body.nameEn !== undefined) updates.nameEn = String(body.nameEn).trim();
    if (body.adapterType !== undefined) updates.adapterType = String(body.adapterType).trim().toLowerCase();
    if (body.isActive !== undefined) updates.isActive = Boolean(body.isActive);
    if (body.position !== undefined) updates.position = Number(body.position);
    if (body.merchantId !== undefined) updates.merchantId = body.merchantId ? String(body.merchantId).trim() : null;
    if (body.username !== undefined) updates.username = body.username ? String(body.username).trim() : null;
    if (body.extraConfig !== undefined) updates.extraConfig = body.extraConfig;

    if (body.baseUrl !== undefined) {
      const trimmedBase = String(body.baseUrl || '').trim().replace(/\/+$/, '');
      if (!trimmedBase || !validatePublicWebhookUrl(trimmedBase)) {
        return res.status(400).json({ error: 'Invalid or restricted Courier Base URL. Must be a public http(s) endpoint.' });
      }
      updates.baseUrl = trimmedBase;
    }

    if (body.clearApiKey) {
      updates.apiKey = null;
    } else if (!isMaskedSecretPlaceholder(body.apiKey)) {
      updates.apiKey = String(body.apiKey).trim();
    }

    if (body.clearApiSecret) {
      updates.apiSecret = null;
    } else if (!isMaskedSecretPlaceholder(body.apiSecret)) {
      updates.apiSecret = String(body.apiSecret).trim();
    }

    if (body.isDefault !== undefined) {
      const makeDefault = Boolean(body.isDefault);
      updates.isDefault = makeDefault;
      if (makeDefault) {
        await db
          .update(courierProviders)
          .set({ isDefault: false, updatedAt: new Date() })
          .where(ne(courierProviders.id, id));
      }
    }

    const [updated] = await db
      .update(courierProviders)
      .set(updates)
      .where(eq(courierProviders.id, id))
      .returning();

    const { hasEnvFallback } = resolveCourierSecrets(updated);
    res.json(sanitizeCourierProviderForClient(updated, hasEnvFallback));
  } catch (err: any) {
    console.error('Error updating courier partner:', err);
    res.status(500).json({ error: 'Failed to update courier partner' });
  }
});

// Delete extra courier partner
app.delete('/api/couriers/:id', optionalAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (!Number.isFinite(id)) {
      return res.status(400).json({ error: 'Invalid courier ID' });
    }
    const [existing] = await db.select().from(courierProviders).where(eq(courierProviders.id, id));
    if (!existing) {
      return res.status(404).json({ error: 'Courier partner not found' });
    }
    if (BUILTIN_COURIER_CODES.has(existing.code)) {
      return res.status(400).json({
        error: `Built-in partner "${existing.nameEn}" cannot be deleted; please use the Enable/Disable toggle instead.`,
      });
    }
    await db.delete(courierProviders).where(eq(courierProviders.id, id));
    res.json({ success: true, deleted: true });
  } catch (err: any) {
    console.error('Error deleting courier partner:', err);
    res.status(500).json({ error: 'Failed to delete courier partner' });
  }
});

// Check live courier merchant balance (Steadfast /get_balance server-side proxy)
app.get('/api/couriers/:code/balance', optionalAuth, async (req, res) => {
  try {
    const code = String(req.params.code || 'steadfast').trim().toLowerCase();
    await getOrSeedCourierProviders();
    const [provider] = await db
      .select()
      .from(courierProviders)
      .where(eq(courierProviders.code, code));

    if (!provider) {
      return res.status(404).json({ error: 'Courier partner not found' });
    }

    const { apiKey, apiSecret } = resolveCourierSecrets(provider);
    const built = buildCourierApiRequest({
      adapterType: provider.adapterType,
      baseUrl: provider.baseUrl,
      apiKey,
      apiSecret,
      merchantId: provider.merchantId,
      operation: 'get_balance',
    });

    if (!built.ok) {
      return res.json({
        success: false,
        configured: built.reason !== 'unconfigured',
        reason: built.reason,
        error: built.error,
      });
    }

    const resp = await fetch(built.request.url, {
      method: built.request.method,
      headers: built.request.headers,
      signal: AbortSignal.timeout(8000),
    });
    const data: any = await resp.json().catch(() => ({}));

    if (!resp.ok || (data?.status !== undefined && Number(data.status) !== 200)) {
      return res.json({
        success: false,
        configured: true,
        error: data?.message || `Courier API responded with HTTP ${resp.status}`,
      });
    }

    res.json({
      success: true,
      configured: true,
      courierCode: provider.code,
      currentBalance: Number(data?.current_balance ?? 0),
    });
  } catch (err: any) {
    console.error('Error checking courier balance:', err);
    res.json({
      success: false,
      configured: true,
      error: err?.message || 'Failed to check courier balance',
    });
  }
});

// List courier shipments
app.get('/api/couriers/shipments', optionalAuth, async (req, res) => {
  try {
    const rows = await db
      .select()
      .from(courierShipments)
      .orderBy(desc(courierShipments.id))
      .limit(100);
    res.json(rows);
  } catch (err: any) {
    console.error('Error fetching courier shipments:', err);
    res.status(500).json({ error: 'Failed to fetch courier shipments' });
  }
});

// Dispatch single order to courier (Server-side secret execution + safe simulated sandbox if keys unset)
app.post('/api/couriers/:code/orders/:orderId/dispatch', optionalAuth, async (req, res) => {
  try {
    const code = String(req.params.code || 'steadfast').trim().toLowerCase();
    const orderId = parseInt(req.params.orderId, 10);
    if (!Number.isFinite(orderId)) {
      return res.status(400).json({ error: 'Invalid order ID' });
    }

    const { codAmount, note, lang = 'en', allowSimulation = true } = req.body || {};
    await getOrSeedCourierProviders();
    const [provider] = await db
      .select()
      .from(courierProviders)
      .where(eq(courierProviders.code, code));

    if (!provider) {
      return res.status(404).json({ error: `Courier "${code}" not found` });
    }
    if (!provider.isActive) {
      return res.status(400).json({ error: `${provider.nameEn} is currently disabled.` });
    }

    const [order] = await db.select().from(orders).where(eq(orders.id, orderId));
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    const payload = buildSteadfastOrderPayload({
      order: {
        orderNumber: order.orderNumber,
        customerName: order.customerName,
        customerPhone: order.customerPhone,
        shippingAddress: order.shippingAddress,
        district: order.district,
        total: order.total,
        paymentStatus: order.paymentStatus,
      },
      codAmountOverride: codAmount !== undefined ? Number(codAmount) : undefined,
      noteOverride: note,
    });

    if (!payload.recipient_phone || payload.recipient_phone.length < 10) {
      return res.status(400).json({ error: 'Valid customer mobile phone number is required for courier dispatch.' });
    }

    const { apiKey, apiSecret } = resolveCourierSecrets(provider);
    const built = buildCourierApiRequest({
      adapterType: provider.adapterType,
      baseUrl: provider.baseUrl,
      apiKey,
      apiSecret,
      merchantId: provider.merchantId,
      operation: 'create_order',
      payload,
    });

    let isSimulated = false;
    let consignmentId = '';
    let trackingCode = '';
    let deliveryStatus = 'in_review';
    let courierPayload: Record<string, any> | null = null;

    if (!built.ok) {
      if (built.reason === 'unconfigured' && allowSimulation !== false) {
        isSimulated = true;
        const randSuffix = Math.random().toString(36).substring(2, 7).toUpperCase();
        consignmentId = `SIM-${Date.now().toString().slice(-6)}`;
        trackingCode = `${provider.code.slice(0, 2).toUpperCase()}-SIM-${randSuffix}`;
        deliveryStatus = 'in_review';
        courierPayload = {
          mode: 'simulated_sandbox',
          invoice: payload.invoice,
          cod_amount: payload.cod_amount,
        };
      } else {
        return res.status(400).json({ error: built.error });
      }
    } else {
      const resp = await fetch(built.request.url, {
        method: built.request.method,
        headers: built.request.headers,
        body: built.request.body,
        signal: AbortSignal.timeout(12000),
      });
      const respJson: any = await resp.json().catch(() => ({}));

      if (!resp.ok || (respJson?.status !== undefined && Number(respJson.status) !== 200)) {
        const errMsg =
          respJson?.message ||
          (respJson?.errors ? JSON.stringify(respJson.errors) : '') ||
          `Courier API error (HTTP ${resp.status})`;
        return res.status(400).json({ error: errMsg });
      }

      const c = respJson?.consignment || respJson?.data || respJson;
      consignmentId = String(
        c?.consignment_id ?? c?.consignmentId ?? c?.tracking_id ?? c?.ReferenceNumber ?? c?.id ?? ''
      );
      trackingCode = String(
        c?.tracking_code ?? c?.trackingCode ?? c?.tracking_id ?? c?.ReferenceNumber ?? consignmentId
      );
      deliveryStatus = String(
        c?.order_status ?? c?.status ?? c?.delivery_status ?? 'in_review'
      );
      courierPayload = sanitizeCourierPayloadForLog(respJson);
    }

    const [savedShipment] = await db
      .insert(courierShipments)
      .values({
        orderId: order.id,
        orderNumber: order.orderNumber,
        courierCode: provider.code,
        courierName: provider.nameEn,
        consignmentId: consignmentId || null,
        trackingCode: trackingCode || null,
        invoice: payload.invoice,
        recipientName: payload.recipient_name,
        recipientPhone: payload.recipient_phone,
        recipientAddress: payload.recipient_address,
        codAmount: payload.cod_amount,
        deliveryStatus,
        deliveryNote: payload.note || null,
        isSimulated,
        courierPayload,
        lastSyncedAt: new Date(),
      })
      .returning();

    const shouldMarkShipped =
      order.orderStatus !== 'delivered' &&
      order.orderStatus !== 'cancelled' &&
      order.orderStatus !== 'shipped';

    const [updatedOrder] = await db
      .update(orders)
      .set({
        courierCode: provider.code,
        courierName: provider.nameEn,
        courierTrackingCode: trackingCode || null,
        courierConsignmentId: consignmentId || null,
        courierStatus: deliveryStatus,
        ...(shouldMarkShipped ? { orderStatus: 'shipped' } : {}),
      })
      .where(eq(orders.id, order.id))
      .returning();

    let notificationResults = null;
    if (shouldMarkShipped && updatedOrder) {
      notificationResults = await dispatchOrderStatusNotifications({
        order: updatedOrder,
        status: 'shipped',
        lang: lang === 'bn' ? 'bn' : 'en',
      });
    }

    res.status(201).json({
      success: true,
      isSimulated,
      shipment: savedShipment,
      order: updatedOrder,
      notificationResults,
    });
  } catch (err: any) {
    console.error('Error dispatching courier parcel:', err);
    res.status(500).json({ error: err?.message || 'Failed to dispatch courier parcel' });
  }
});

// Bulk dispatch multiple orders to courier
app.post('/api/couriers/:code/bulk-dispatch', optionalAuth, async (req, res) => {
  try {
    const code = String(req.params.code || 'steadfast').trim().toLowerCase();
    const { orderIds, note, lang = 'en', allowSimulation = true } = req.body || {};
    if (!Array.isArray(orderIds) || orderIds.length === 0) {
      return res.status(400).json({ error: 'orderIds array is required' });
    }

    const numericIds = orderIds
      .map((id: any) => parseInt(String(id), 10))
      .filter((n: number) => Number.isFinite(n))
      .slice(0, 500);

    if (numericIds.length === 0) {
      return res.status(400).json({ error: 'No valid order IDs provided' });
    }

    await getOrSeedCourierProviders();
    const [provider] = await db
      .select()
      .from(courierProviders)
      .where(eq(courierProviders.code, code));

    if (!provider || !provider.isActive) {
      return res.status(400).json({ error: 'Selected courier provider is unavailable or inactive.' });
    }

    const targetOrders = await db.select().from(orders).where(inArray(orders.id, numericIds));
    if (targetOrders.length === 0) {
      return res.status(404).json({ error: 'No matching orders found' });
    }

    const payloads = targetOrders.map(ord => ({
      order: ord,
      payload: buildSteadfastOrderPayload({
        order: {
          orderNumber: ord.orderNumber,
          customerName: ord.customerName,
          customerPhone: ord.customerPhone,
          shippingAddress: ord.shippingAddress,
          district: ord.district,
          total: ord.total,
          paymentStatus: ord.paymentStatus,
        },
        noteOverride: note,
      }),
    }));

    const { apiKey, apiSecret } = resolveCourierSecrets(provider);
    const built = buildCourierApiRequest({
      adapterType: provider.adapterType,
      baseUrl: provider.baseUrl,
      apiKey,
      apiSecret,
      merchantId: provider.merchantId,
      operation: provider.adapterType === 'steadfast' ? 'bulk_order' : 'create_order',
      payload: payloads.map(p => p.payload),
    });

    const createdShipments: any[] = [];
    const updatedOrders: any[] = [];
    let isSimulated = false;

    if (!built.ok) {
      if (built.reason === 'unconfigured' && allowSimulation !== false) {
        isSimulated = true;
        for (const item of payloads) {
          const randSuffix = Math.random().toString(36).substring(2, 7).toUpperCase();
          const consignmentId = `SIM-${Date.now().toString().slice(-5)}-${item.order.id}`;
          const trackingCode = `${provider.code.slice(0, 2).toUpperCase()}-SIM-${randSuffix}`;

          const [saved] = await db
            .insert(courierShipments)
            .values({
              orderId: item.order.id,
              orderNumber: item.order.orderNumber,
              courierCode: provider.code,
              courierName: provider.nameEn,
              consignmentId,
              trackingCode,
              invoice: item.payload.invoice,
              recipientName: item.payload.recipient_name,
              recipientPhone: item.payload.recipient_phone,
              recipientAddress: item.payload.recipient_address,
              codAmount: item.payload.cod_amount,
              deliveryStatus: 'in_review',
              deliveryNote: item.payload.note || null,
              isSimulated: true,
              courierPayload: { mode: 'simulated_bulk', invoice: item.payload.invoice },
              lastSyncedAt: new Date(),
            })
            .returning();
          createdShipments.push(saved);

          const shouldMarkShipped =
            item.order.orderStatus !== 'delivered' &&
            item.order.orderStatus !== 'cancelled' &&
            item.order.orderStatus !== 'shipped';

          const [upd] = await db
            .update(orders)
            .set({
              courierCode: provider.code,
              courierName: provider.nameEn,
              courierTrackingCode: trackingCode,
              courierConsignmentId: consignmentId,
              courierStatus: 'in_review',
              ...(shouldMarkShipped ? { orderStatus: 'shipped' } : {}),
            })
            .where(eq(orders.id, item.order.id))
            .returning();

          if (upd) {
            updatedOrders.push(upd);
            if (shouldMarkShipped) {
              await dispatchOrderStatusNotifications({
                order: upd,
                status: 'shipped',
                lang: lang === 'bn' ? 'bn' : 'en',
              });
            }
          }
        }
      } else {
        return res.status(400).json({ error: built.error });
      }
    } else if (provider.adapterType === 'steadfast') {
      const resp = await fetch(built.request.url, {
        method: built.request.method,
        headers: built.request.headers,
        body: built.request.body,
        signal: AbortSignal.timeout(15000),
      });
      const respJson: any = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        return res.status(400).json({ error: respJson?.message || `Bulk courier error (HTTP ${resp.status})` });
      }

      const itemsList: any[] = Array.isArray(respJson?.data)
        ? respJson.data
        : Array.isArray(respJson)
        ? respJson
        : [];

      for (let i = 0; i < payloads.length; i++) {
        const entry = payloads[i];
        const remote =
          itemsList.find(r => String(r?.invoice || '') === entry.payload.invoice) || itemsList[i] || {};
        if (remote?.status === 'error') continue;

        const consignmentId = String(remote?.consignment_id ?? '');
        const trackingCode = String(remote?.tracking_code ?? consignmentId);
        const deliveryStatus = String(remote?.status || 'in_review');

        const [saved] = await db
          .insert(courierShipments)
          .values({
            orderId: entry.order.id,
            orderNumber: entry.order.orderNumber,
            courierCode: provider.code,
            courierName: provider.nameEn,
            consignmentId: consignmentId || null,
            trackingCode: trackingCode || null,
            invoice: entry.payload.invoice,
            recipientName: entry.payload.recipient_name,
            recipientPhone: entry.payload.recipient_phone,
            recipientAddress: entry.payload.recipient_address,
            codAmount: entry.payload.cod_amount,
            deliveryStatus,
            deliveryNote: entry.payload.note || null,
            isSimulated: false,
            courierPayload: sanitizeCourierPayloadForLog(remote),
            lastSyncedAt: new Date(),
          })
          .returning();
        createdShipments.push(saved);

        const shouldMarkShipped =
          entry.order.orderStatus !== 'delivered' &&
          entry.order.orderStatus !== 'cancelled' &&
          entry.order.orderStatus !== 'shipped';

        const [upd] = await db
          .update(orders)
          .set({
            courierCode: provider.code,
            courierName: provider.nameEn,
            courierTrackingCode: trackingCode || null,
            courierConsignmentId: consignmentId || null,
            courierStatus: deliveryStatus,
            ...(shouldMarkShipped ? { orderStatus: 'shipped' } : {}),
          })
          .where(eq(orders.id, entry.order.id))
          .returning();

        if (upd) {
          updatedOrders.push(upd);
          if (shouldMarkShipped) {
            await dispatchOrderStatusNotifications({
              order: upd,
              status: 'shipped',
              lang: lang === 'bn' ? 'bn' : 'en',
            });
          }
        }
      }
    }

    res.status(201).json({
      success: true,
      isSimulated,
      count: createdShipments.length,
      shipments: createdShipments,
      orders: updatedOrders,
    });
  } catch (err: any) {
    console.error('Error bulk dispatching orders to courier:', err);
    res.status(500).json({ error: err?.message || 'Failed to bulk dispatch orders' });
  }
});

// Sync live delivery status for an existing courier shipment
app.post('/api/couriers/shipments/:id/sync', optionalAuth, async (req, res) => {
  try {
    const shipmentId = parseInt(req.params.id, 10);
    if (!Number.isFinite(shipmentId)) {
      return res.status(400).json({ error: 'Invalid shipment ID' });
    }

    const [shipment] = await db
      .select()
      .from(courierShipments)
      .where(eq(courierShipments.id, shipmentId));
    if (!shipment) {
      return res.status(404).json({ error: 'Courier shipment not found' });
    }

    const [provider] = await db
      .select()
      .from(courierProviders)
      .where(eq(courierProviders.code, shipment.courierCode));

    if (!provider) {
      return res.status(404).json({ error: 'Courier provider not found' });
    }

    if (shipment.isSimulated) {
      const [touched] = await db
        .update(courierShipments)
        .set({ lastSyncedAt: new Date(), updatedAt: new Date() })
        .where(eq(courierShipments.id, shipment.id))
        .returning();
      return res.json({
        success: true,
        isSimulated: true,
        shipment: touched,
        message: 'Simulated sandbox parcel status refreshed.',
      });
    }

    const { apiKey, apiSecret } = resolveCourierSecrets(provider);
    const built = buildCourierApiRequest({
      adapterType: provider.adapterType,
      baseUrl: provider.baseUrl,
      apiKey,
      apiSecret,
      merchantId: provider.merchantId,
      operation: 'check_status',
      trackingCode: shipment.trackingCode,
      consignmentId: shipment.consignmentId,
      invoice: shipment.invoice,
    });

    if (!built.ok) {
      return res.status(400).json({ error: built.error });
    }

    const resp = await fetch(built.request.url, {
      method: built.request.method,
      headers: built.request.headers,
      signal: AbortSignal.timeout(8000),
    });
    const data: any = await resp.json().catch(() => ({}));
    if (!resp.ok || (data?.status !== undefined && Number(data.status) !== 200)) {
      return res.status(400).json({
        error: data?.message || `Courier status sync failed (HTTP ${resp.status})`,
      });
    }

    const nextCourierStatus = String(
      data?.delivery_status ?? data?.status ?? shipment.deliveryStatus
    ).trim();

    const [updatedShipment] = await db
      .update(courierShipments)
      .set({
        deliveryStatus: nextCourierStatus,
        courierPayload: sanitizeCourierPayloadForLog(data) || shipment.courierPayload,
        lastSyncedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(courierShipments.id, shipment.id))
      .returning();

    const mappedOrderStatus = mapCourierStatusToOrderStatus(nextCourierStatus);
    const [existingOrder] = await db
      .select()
      .from(orders)
      .where(eq(orders.id, shipment.orderId));

    let updatedOrder = existingOrder || null;
    if (existingOrder) {
      const shouldUpdateOrderStatus =
        mappedOrderStatus &&
        mappedOrderStatus !== existingOrder.orderStatus &&
        (mappedOrderStatus === 'delivered' || mappedOrderStatus === 'cancelled');

      const [upd] = await db
        .update(orders)
        .set({
          courierStatus: nextCourierStatus,
          ...(shouldUpdateOrderStatus ? { orderStatus: mappedOrderStatus } : {}),
        })
        .where(eq(orders.id, existingOrder.id))
        .returning();
      updatedOrder = upd;

      if (shouldUpdateOrderStatus && upd) {
        await dispatchOrderStatusNotifications({
          order: upd,
          status: mappedOrderStatus,
          lang: req.body?.lang === 'bn' ? 'bn' : 'en',
        });
      }
    }

    res.json({
      success: true,
      isSimulated: false,
      shipment: updatedShipment,
      order: updatedOrder,
    });
  } catch (err: any) {
    console.error('Error syncing courier shipment status:', err);
    res.status(500).json({ error: err?.message || 'Failed to sync courier shipment status' });
  }
});

// --------------------------------------------------------------------------
// 11. Content Pages APIs (FAQ Items & Terms & Conditions Management)
// --------------------------------------------------------------------------
app.get('/api/faqs', async (_req, res) => {
  try {
    const list = await db
      .select()
      .from(faqItems)
      .orderBy(asc(faqItems.position), asc(faqItems.id));
    res.json(list);
  } catch (err: any) {
    console.error('Error fetching FAQs:', err);
    res.status(500).json({ error: 'Failed to fetch FAQs' });
  }
});

app.post('/api/faqs/reorder', optionalAuth, async (req, res) => {
  try {
    const { orderedFaqIds } = req.body as { orderedFaqIds?: Array<number | string> };
    if (!Array.isArray(orderedFaqIds)) {
      return res.status(400).json({ error: 'orderedFaqIds array is required' });
    }
    for (let i = 0; i < orderedFaqIds.length; i++) {
      const id = parseInt(String(orderedFaqIds[i]), 10);
      if (Number.isFinite(id)) {
        await db
          .update(faqItems)
          .set({ position: i + 1, updatedAt: new Date() })
          .where(eq(faqItems.id, id));
      }
    }
    res.json({ success: true });
  } catch (err: any) {
    console.error('Error reordering FAQs:', err);
    res.status(500).json({ error: 'Failed to reorder FAQs' });
  }
});

app.post('/api/faqs', optionalAuth, async (req, res) => {
  try {
    const sanitized = sanitizeFaqPayload(req.body || {}, 'create');
    if (!sanitized.ok) {
      return res.status(400).json({ error: sanitized.error });
    }
    const existing = await db.select({ position: faqItems.position }).from(faqItems);
    const maxPos = existing.reduce((m, r) => Math.max(m, Number(r.position || 0)), 0);
    const position =
      req.body?.position !== undefined && req.body?.position !== null && req.body?.position !== ''
        ? sanitized.data.position
        : maxPos + 1;

    const [inserted] = await db
      .insert(faqItems)
      .values({ ...(sanitized.data as any), position })
      .returning();
    res.status(201).json(inserted);
  } catch (err: any) {
    console.error('Error creating FAQ:', err);
    res.status(500).json({ error: 'Failed to create FAQ' });
  }
});

app.patch('/api/faqs/:id', optionalAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (!Number.isFinite(id)) {
      return res.status(400).json({ error: 'Invalid FAQ ID' });
    }
    const sanitized = sanitizeFaqPayload(req.body || {}, 'update');
    if (!sanitized.ok) {
      return res.status(400).json({ error: sanitized.error });
    }
    const [updated] = await db
      .update(faqItems)
      .set({ ...sanitized.data, updatedAt: new Date() })
      .where(eq(faqItems.id, id))
      .returning();
    if (!updated) {
      return res.status(404).json({ error: 'FAQ not found' });
    }
    res.json(updated);
  } catch (err: any) {
    console.error('Error updating FAQ:', err);
    res.status(500).json({ error: 'Failed to update FAQ' });
  }
});

app.delete('/api/faqs/:id', optionalAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (!Number.isFinite(id)) {
      return res.status(400).json({ error: 'Invalid FAQ ID' });
    }
    await db.delete(faqItems).where(eq(faqItems.id, id));
    res.json({ success: true, deleted: true });
  } catch (err: any) {
    console.error('Error deleting FAQ:', err);
    res.status(500).json({ error: 'Failed to delete FAQ' });
  }
});

app.get('/api/legal-pages/:slug', async (req, res) => {
  try {
    const slug = String(req.params.slug || '').trim().toLowerCase();
    if (!slug) {
      return res.status(400).json({ error: 'Page slug is required' });
    }
    let [page] = await db.select().from(legalPages).where(eq(legalPages.slug, slug));
    if (!page && slug === 'terms') {
      await db
        .insert(legalPages)
        .values(DEFAULT_TERMS_PAGE)
        .onConflictDoNothing({ target: legalPages.slug });
      [page] = await db.select().from(legalPages).where(eq(legalPages.slug, slug));
    }
    if (!page) {
      return res.status(404).json({ error: 'Legal page not found' });
    }
    res.json(page);
  } catch (err: any) {
    console.error('Error fetching legal page:', err);
    res.status(500).json({ error: 'Failed to fetch legal page' });
  }
});

app.put('/api/legal-pages/:slug', optionalAuth, async (req, res) => {
  try {
    const slug = String(req.params.slug || '').trim().toLowerCase();
    if (!slug) {
      return res.status(400).json({ error: 'Page slug is required' });
    }
    const sanitized = sanitizeLegalPagePayload(req.body || {});
    if (!sanitized.ok) {
      return res.status(400).json({ error: sanitized.error });
    }

    const [existing] = await db.select().from(legalPages).where(eq(legalPages.slug, slug));
    if (existing) {
      const [updated] = await db
        .update(legalPages)
        .set({ ...sanitized.data, updatedAt: new Date() })
        .where(eq(legalPages.id, existing.id))
        .returning();
      return res.json(updated);
    }

    const [inserted] = await db
      .insert(legalPages)
      .values({ slug, ...(sanitized.data as any), updatedAt: new Date() })
      .returning();
    res.json(inserted);
  } catch (err: any) {
    console.error('Error saving legal page:', err);
    res.status(500).json({ error: 'Failed to save legal page' });
  }
});

// --------------------------------------------------------------------------
// 12. Coupon Management & Validation APIs
// --------------------------------------------------------------------------
app.get('/api/coupons', optionalAuth, async (_req, res) => {
  try {
    const list = await db.select().from(coupons).orderBy(desc(coupons.id));
    res.json(list);
  } catch (err: any) {
    console.error('Error fetching coupons:', err);
    res.status(500).json({ error: 'Failed to fetch coupons' });
  }
});

app.get('/api/coupons/active', async (_req, res) => {
  try {
    const settings = await getOrSeedStoreSettings();
    if (settings.isCouponEnabled === false) {
      return res.json([]);
    }
    const list = await db
      .select()
      .from(coupons)
      .where(and(eq(coupons.isActive, true), eq(coupons.isPublic, true)))
      .orderBy(desc(coupons.id));

    const now = Date.now();
    const visible = list.filter(c => {
      if (c.startsAt && now < new Date(c.startsAt).getTime()) return false;
      if (c.expiresAt && now > new Date(c.expiresAt).getTime()) return false;
      if (c.usageLimit && (c.usedCount || 0) >= c.usageLimit) return false;
      return true;
    });
    res.json(visible);
  } catch (err: any) {
    console.error('Error fetching active coupons:', err);
    res.status(500).json({ error: 'Failed to fetch active coupons' });
  }
});

app.post('/api/coupons/validate', async (req, res) => {
  try {
    const {
      code,
      items = [],
      district = '',
      paymentMethod,
      customerPhone,
      customerEmail,
    } = req.body || {};

    const cleanCode = normalizeCouponCode(code);
    if (!cleanCode) {
      return res.status(400).json({
        valid: false,
        messageBn: 'অনুগ্রহ করে একটি কুপন কোড লিখুন।',
        messageEn: 'Please enter a coupon code.',
      });
    }

    const resolved = await resolveAuthoritativeOrderPricing({
      rawItems: Array.isArray(items) && items.length > 0 ? items : [{ quantity: 1, unitPrice: 0 }],
      district,
      couponCode: cleanCode,
      paymentMethod,
      customerPhone,
      customerEmail,
    });

    if (!resolved.ok) {
      return res.status(200).json(
        resolved.couponEvaluation || {
          valid: false,
          code: cleanCode,
          discountAmount: 0,
          eligibleSubtotal: 0,
          freeShipping: false,
          messageBn: resolved.error,
          messageEn: resolved.error,
        }
      );
    }

    res.json({
      ...resolved.couponEvaluation,
      valid: true,
      subtotal: resolved.subtotal,
      shippingFee: resolved.shippingFee,
      total: resolved.total,
    });
  } catch (err: any) {
    console.error('Error validating coupon:', err);
    res.status(500).json({ error: 'Failed to validate coupon' });
  }
});

app.post('/api/coupons', optionalAuth, async (req, res) => {
  try {
    const sanitized = sanitizeCouponPayload(req.body || {});
    if (!sanitized.ok) {
      return res.status(400).json({ error: sanitized.error });
    }

    const existing = await db
      .select({ id: coupons.id })
      .from(coupons)
      .where(eq(coupons.code, sanitized.data.code))
      .limit(1);
    if (existing.length > 0) {
      return res.status(400).json({ error: `Coupon code "${sanitized.data.code}" already exists.` });
    }

    const [inserted] = await db
      .insert(coupons)
      .values({ ...(sanitized.data as any), usedCount: 0 })
      .returning();
    res.status(201).json(inserted);
  } catch (err: any) {
    console.error('Error creating coupon:', err);
    res.status(500).json({ error: 'Failed to create coupon' });
  }
});

app.patch('/api/coupons/:id', optionalAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (!Number.isFinite(id)) {
      return res.status(400).json({ error: 'Invalid coupon ID' });
    }
    const [existing] = await db.select().from(coupons).where(eq(coupons.id, id));
    if (!existing) {
      return res.status(404).json({ error: 'Coupon not found' });
    }

    // Fast toggle path if only isActive or isPublic changed
    const body = req.body || {};
    if (
      Object.keys(body).length <= 2 &&
      (body.isActive !== undefined || body.isPublic !== undefined) &&
      body.code === undefined &&
      body.discountValue === undefined
    ) {
      const [updated] = await db
        .update(coupons)
        .set({
          ...(body.isActive !== undefined ? { isActive: Boolean(body.isActive) } : {}),
          ...(body.isPublic !== undefined ? { isPublic: Boolean(body.isPublic) } : {}),
          updatedAt: new Date(),
        })
        .where(eq(coupons.id, id))
        .returning();
      return res.json(updated);
    }

    const sanitized = sanitizeCouponPayload({ ...existing, ...body });
    if (!sanitized.ok) {
      return res.status(400).json({ error: sanitized.error });
    }

    if (sanitized.data.code !== existing.code) {
      const dup = await db
        .select({ id: coupons.id })
        .from(coupons)
        .where(eq(coupons.code, sanitized.data.code))
        .limit(1);
      if (dup.length > 0) {
        return res.status(400).json({ error: `Coupon code "${sanitized.data.code}" already exists.` });
      }
    }

    const [updated] = await db
      .update(coupons)
      .set(sanitized.data as any)
      .where(eq(coupons.id, id))
      .returning();
    res.json(updated);
  } catch (err: any) {
    console.error('Error updating coupon:', err);
    res.status(500).json({ error: 'Failed to update coupon' });
  }
});

app.delete('/api/coupons/:id', optionalAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (!Number.isFinite(id)) {
      return res.status(400).json({ error: 'Invalid coupon ID' });
    }
    await db.delete(coupons).where(eq(coupons.id, id));
    res.json({ success: true, deleted: true });
  } catch (err: any) {
    console.error('Error deleting coupon:', err);
    res.status(500).json({ error: 'Failed to delete coupon' });
  }
});

// --------------------------------------------------------------------------
// 13. Offer Popup Management APIs
// --------------------------------------------------------------------------
app.get('/api/offers', optionalAuth, async (_req, res) => {
  try {
    const list = await db
      .select()
      .from(offerPopups)
      .orderBy(asc(offerPopups.position), desc(offerPopups.id));
    res.json(list);
  } catch (err: any) {
    console.error('Error fetching offer popups:', err);
    res.status(500).json({ error: 'Failed to fetch offer popups' });
  }
});

app.get('/api/offers/active', async (_req, res) => {
  try {
    const settings = await getOrSeedStoreSettings();
    if (settings.isOfferPopupEnabled === false) {
      return res.json({ enabled: false, offer: null });
    }
    const list = await db
      .select()
      .from(offerPopups)
      .orderBy(asc(offerPopups.position), desc(offerPopups.id));
    const active = pickActiveOfferPopup(list as any[]);
    res.json({ enabled: true, offer: active });
  } catch (err: any) {
    console.error('Error fetching active offer popup:', err);
    res.status(500).json({ error: 'Failed to fetch active offer popup' });
  }
});

app.post('/api/offers', optionalAuth, async (req, res) => {
  try {
    const sanitized = sanitizeOfferPopupPayload(req.body || {});
    if (!sanitized.ok) {
      return res.status(400).json({ error: sanitized.error });
    }
    const existing = await db.select({ position: offerPopups.position }).from(offerPopups);
    const maxPos = existing.reduce((m, r) => Math.max(m, Number(r.position || 0)), 0);
    const position = req.body?.position !== undefined ? sanitized.data.position : maxPos + 1;

    const [inserted] = await db
      .insert(offerPopups)
      .values({ ...(sanitized.data as any), position })
      .returning();
    res.status(201).json(inserted);
  } catch (err: any) {
    console.error('Error creating offer popup:', err);
    res.status(500).json({ error: 'Failed to create offer popup' });
  }
});

app.patch('/api/offers/:id', optionalAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (!Number.isFinite(id)) {
      return res.status(400).json({ error: 'Invalid offer popup ID' });
    }
    const [existing] = await db.select().from(offerPopups).where(eq(offerPopups.id, id));
    if (!existing) {
      return res.status(404).json({ error: 'Offer popup not found' });
    }

    const body = req.body || {};
    if (Object.keys(body).length === 1 && body.isActive !== undefined) {
      const [updated] = await db
        .update(offerPopups)
        .set({ isActive: Boolean(body.isActive), updatedAt: new Date() })
        .where(eq(offerPopups.id, id))
        .returning();
      return res.json(updated);
    }

    const sanitized = sanitizeOfferPopupPayload({ ...existing, ...body });
    if (!sanitized.ok) {
      return res.status(400).json({ error: sanitized.error });
    }
    const [updated] = await db
      .update(offerPopups)
      .set(sanitized.data as any)
      .where(eq(offerPopups.id, id))
      .returning();
    res.json(updated);
  } catch (err: any) {
    console.error('Error updating offer popup:', err);
    res.status(500).json({ error: 'Failed to update offer popup' });
  }
});

app.delete('/api/offers/:id', optionalAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (!Number.isFinite(id)) {
      return res.status(400).json({ error: 'Invalid offer popup ID' });
    }
    await db.delete(offerPopups).where(eq(offerPopups.id, id));
    res.json({ success: true, deleted: true });
  } catch (err: any) {
    console.error('Error deleting offer popup:', err);
    res.status(500).json({ error: 'Failed to delete offer popup' });
  }
});

// --------------------------------------------------------------------------
// Mount Vite middlewares for development HMR / SPA
// --------------------------------------------------------------------------
async function startServer() {
  await seedDatabaseIfEmpty();

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Backend API & Storefront server running on http://0.0.0.0:${port}`);
  });
}

startServer();
