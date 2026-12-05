import { CartBundleSelection, CartItemCustomization, Product, StoreSettings, UserProfile } from '../types/ecommerce';
import { resolveVariantGroupLabel, translateVariantValue } from './localization';

export const DEFAULT_WHATSAPP_ORDER_LABEL_BN = 'হোয়াটসঅ্যাপে সরাসরি অর্ডার';
export const DEFAULT_WHATSAPP_ORDER_LABEL_EN = 'Direct WhatsApp Order';

export const DEFAULT_WHATSAPP_ORDER_TEMPLATE_EN = `Hello {{storeName}}! I would like to place a direct order:

*Product Details:*
• Product: {{productName}}
• SKU: {{sku}}
• Variant: {{variant}}
• Quantity: {{quantity}}
• Unit Price: {{unitPrice}}
• Estimated Total: {{totalPrice}}
• Custom Details: {{customNote}}
• Product Link: {{productUrl}}

*Customer Information:*
• Name: {{customerName}}
• Phone: {{customerPhone}}
• Address: {{customerAddress}}
• District: {{customerDistrict}}

Please confirm availability and delivery charge. Thank you!`;

export const DEFAULT_WHATSAPP_ORDER_TEMPLATE_BN = `আসসালামু আলাইকুম {{storeName}}! আমি সরাসরি হোয়াটসঅ্যাপে অর্ডার করতে চাই:

*পণ্যের বিবরণ:*
• পণ্য: {{productName}}
• SKU: {{sku}}
• ভ্যারিয়েন্ট: {{variant}}
• পরিমাণ: {{quantity}} পিস
• একক মূল্য: {{unitPrice}}
• সম্ভাব্য মোট: {{totalPrice}}
• কাস্টম তথ্য: {{customNote}}
• পণ্যের লিংক: {{productUrl}}

*কাস্টমারের তথ্য:*
• নাম: {{customerName}}
• মোবাইল: {{customerPhone}}
• ঠিকানা: {{customerAddress}}
• জেলা: {{customerDistrict}}

অনুগ্রহ করে স্টক ও ডেলিভারি চার্জ কনফার্ম করুন। ধন্যবাদ!`;

export const WHATSAPP_ORDER_PLACEHOLDERS = [
  '{{storeName}}',
  '{{productName}}',
  '{{sku}}',
  '{{variant}}',
  '{{quantity}}',
  '{{unitPrice}}',
  '{{totalPrice}}',
  '{{customNote}}',
  '{{productUrl}}',
  '{{customerName}}',
  '{{customerPhone}}',
  '{{customerAddress}}',
  '{{customerDistrict}}',
] as const;

export interface DirectWhatsappCustomerInfo {
  name?: string;
  phone?: string;
  address?: string;
  district?: string;
}

export interface DirectWhatsappOrderParams {
  product: Product;
  quantity: number;
  unitPrice: number;
  lang: 'bn' | 'en';
  storeSettings?: StoreSettings | null;
  selectedColor?: string;
  selectedSize?: string;
  bundleSelections?: CartBundleSelection[];
  customization?: CartItemCustomization | null;
  customer?: DirectWhatsappCustomerInfo;
  productUrl?: string;
  templateOverride?: string;
}

/**
 * Normalizes a raw phone number (or comma-separated list) into digits-only international format
 * suitable for https://wa.me/<digits>.
 */
export function normalizeWhatsappPhone(
  primaryNumber?: string | null,
  fallbackNumbers?: string | null,
  supportPhone?: string | null
): string {
  const candidates = [
    ...(String(primaryNumber || '').split(',')),
    ...(String(fallbackNumbers || '').split(',')),
    String(supportPhone || ''),
  ];

  for (const raw of candidates) {
    const digits = raw.replace(/[^0-9]/g, '');
    if (digits.length < 7) continue;
    // Bangladesh local 11-digit mobile numbers (01XXXXXXXXX -> 8801XXXXXXXXX)
    if (digits.length === 11 && digits.startsWith('01')) {
      return `88${digits}`;
    }
    // Bangladesh 10-digit mobile without leading 0 (1XXXXXXXXX -> 8801XXXXXXXXX)
    if (digits.length === 10 && digits.startsWith('1')) {
      return `880${digits}`;
    }
    return digits;
  }

  return '8801712345678';
}

export function isDirectWhatsappOrderEnabled(storeSettings?: StoreSettings | null): boolean {
  return storeSettings?.isDirectWhatsappOrderEnabled !== false;
}

export function getDirectWhatsappButtonLabel(
  storeSettings: StoreSettings | null | undefined,
  lang: 'bn' | 'en'
): string {
  if (lang === 'bn') {
    const custom = storeSettings?.directWhatsappOrderLabelBn?.trim();
    return custom || DEFAULT_WHATSAPP_ORDER_LABEL_BN;
  }
  const custom = storeSettings?.directWhatsappOrderLabelEn?.trim();
  return custom || DEFAULT_WHATSAPP_ORDER_LABEL_EN;
}

export function resolveInitialWhatsappCustomerInfo(
  user?: UserProfile | null,
  savedGuest?: DirectWhatsappCustomerInfo | null
): DirectWhatsappCustomerInfo {
  return {
    name: (savedGuest?.name?.trim() || user?.displayName?.trim() || ''),
    phone: (savedGuest?.phone?.trim() || user?.phone?.trim() || ''),
    address: (savedGuest?.address?.trim() || user?.address?.trim() || ''),
    district: (savedGuest?.district?.trim() || user?.district?.trim() || ''),
  };
}

function formatVariantSummary(
  product: Product,
  lang: 'bn' | 'en',
  selectedColor?: string,
  selectedSize?: string,
  bundleSelections?: CartBundleSelection[]
): string {
  const parts: string[] = [];

  if (selectedColor) {
    const label1 = resolveVariantGroupLabel(product.option1Label, 'রঙ', 'Color', lang);
    parts.push(`${label1}: ${translateVariantValue(selectedColor, lang, 'color')}`);
  }
  if (selectedSize) {
    const label2 = resolveVariantGroupLabel(product.option2Label, 'সাইজ', 'Size', lang);
    parts.push(`${label2}: ${translateVariantValue(selectedSize, lang, 'size')}`);
  }
  if (bundleSelections && bundleSelections.length > 0) {
    const itemsText = bundleSelections
      .map(item => {
        const title = lang === 'bn'
          ? (item.nameBn || item.titleBn || item.nameEn || item.titleEn || item.productId)
          : (item.nameEn || item.titleEn || item.nameBn || item.titleBn || item.productId);
        return `${title} ×${item.qty || item.quantity || 1}`;
      })
      .join(', ');
    parts.push(lang === 'bn' ? `বান্ডেল (${itemsText})` : `Bundle (${itemsText})`);
  }

  return parts.join(' | ');
}

function formatCustomizationSummary(
  customization: CartItemCustomization | null | undefined,
  lang: 'bn' | 'en'
): string {
  if (!customization) return '';
  const pieces: string[] = [];
  const photoCount = (customization.mainImage ? 1 : 0) + (customization.extraImages?.length || 0);
  if (photoCount > 0) {
    pieces.push(
      lang === 'bn'
        ? `${photoCount}টি কাস্টম ছবি সংযুক্ত (চ্যাটে পাঠানো হবে)`
        : `${photoCount} custom photo(s) ready to share in chat`
    );
  }
  if (customization.noteText && customization.noteText.trim()) {
    pieces.push(customization.noteText.trim());
  }
  return pieces.join(' — ');
}

/**
 * Builds the pre-filled Direct WhatsApp Order message from the admin-configured template
 * and live product + customer information.
 */
export function buildDirectWhatsappOrderMessage(params: DirectWhatsappOrderParams): string {
  const {
    product,
    quantity,
    unitPrice,
    lang,
    storeSettings,
    selectedColor,
    selectedSize,
    bundleSelections,
    customization,
    customer,
    productUrl,
    templateOverride,
  } = params;

  const safeQty = Math.max(1, Math.floor(Number(quantity) || 1));
  const safeUnit = Math.max(0, Number(unitPrice) || 0);
  const total = safeUnit * safeQty;

  const storeName =
    lang === 'bn'
      ? storeSettings?.storeNameBn?.trim() || 'আমারদোকান'
      : storeSettings?.storeNameEn?.trim() || 'AmarDokan';

  const productName =
    (lang === 'bn' ? product.name?.bn : product.name?.en) ||
    product.name?.en ||
    product.name?.bn ||
    'Product';

  const variantText = formatVariantSummary(product, lang, selectedColor, selectedSize, bundleSelections);
  const customNoteText = formatCustomizationSummary(customization, lang);

  const rawTemplate =
    templateOverride?.trim() ||
    (lang === 'bn'
      ? storeSettings?.directWhatsappOrderTemplateBn?.trim() || DEFAULT_WHATSAPP_ORDER_TEMPLATE_BN
      : storeSettings?.directWhatsappOrderTemplateEn?.trim() || DEFAULT_WHATSAPP_ORDER_TEMPLATE_EN);

  const fallbackName = lang === 'bn' ? '[আপনার নাম লিখুন]' : '[Your Name]';
  const fallbackPhone = lang === 'bn' ? '[আপনার মোবাইল নম্বর]' : '[Your Phone]';
  const fallbackAddress = lang === 'bn' ? '[আপনার সম্পূর্ণ ঠিকানা]' : '[Your Delivery Address]';
  const fallbackDistrict = lang === 'bn' ? '[আপনার জেলা]' : '[Your District]';

  const replacements: Record<string, string> = {
    '{{storeName}}': storeName,
    '{{productName}}': productName,
    '{{sku}}': product.sku || product.id,
    '{{variant}}': variantText,
    '{{quantity}}': String(safeQty),
    '{{unitPrice}}': `৳${safeUnit.toLocaleString('en-US')}`,
    '{{totalPrice}}': `৳${total.toLocaleString('en-US')}`,
    '{{customNote}}': customNoteText,
    '{{productUrl}}': productUrl?.trim() || '',
    '{{customerName}}': customer?.name?.trim() || fallbackName,
    '{{customerPhone}}': customer?.phone?.trim() || fallbackPhone,
    '{{customerAddress}}': customer?.address?.trim() || fallbackAddress,
    '{{customerDistrict}}': customer?.district?.trim() || fallbackDistrict,
  };

  // Strip optional lines cleanly when variant, customNote, or productUrl are empty
  const lines = rawTemplate.split('\n');
  const filteredLines: string[] = [];

  for (const line of lines) {
    if (line.includes('{{variant}}') && !variantText) continue;
    if (line.includes('{{customNote}}') && !customNoteText) continue;
    if (line.includes('{{productUrl}}') && !replacements['{{productUrl}}']) continue;

    let rendered = line;
    for (const [token, value] of Object.entries(replacements)) {
      if (rendered.includes(token)) {
        rendered = rendered.split(token).join(value);
      }
    }
    filteredLines.push(rendered);
  }

  return filteredLines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

/**
 * Generates the final https://wa.me/<phone>?text=<encoded> URL for a Direct WhatsApp Order.
 */
export function buildDirectWhatsappOrderUrl(params: DirectWhatsappOrderParams): {
  phone: string;
  message: string;
  url: string;
} {
  const phone = normalizeWhatsappPhone(
    params.storeSettings?.directWhatsappOrderNumber,
    params.storeSettings?.adminWhatsappNumbers,
    params.storeSettings?.supportPhone
  );
  const message = buildDirectWhatsappOrderMessage(params);
  const url = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
  return { phone, message, url };
}
