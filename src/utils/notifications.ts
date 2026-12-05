import {
  Language,
  OrderNotificationRules,
  OrderStatusKey,
  OrderStatusNotificationRule,
  StoreSettings,
} from '../types/ecommerce';

export const ALL_ORDER_STATUSES: readonly OrderStatusKey[] = [
  'pending',
  'confirmed',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
] as const;

export const DEFAULT_ORDER_NOTIFICATION_RULES: OrderNotificationRules = {
  pending: { enabled: true, sms: true, whatsapp: true, email: true },
  confirmed: { enabled: true, sms: true, whatsapp: true, email: true },
  processing: { enabled: true, sms: true, whatsapp: true, email: true },
  shipped: { enabled: true, sms: true, whatsapp: true, email: true },
  delivered: { enabled: true, sms: true, whatsapp: true, email: true },
  cancelled: { enabled: true, sms: true, whatsapp: true, email: true },
};

export function mergeOrderNotificationRules(
  rawRules?: Partial<Record<OrderStatusKey, Partial<OrderStatusNotificationRule>>> | null
): OrderNotificationRules {
  const merged = {} as OrderNotificationRules;
  for (const status of ALL_ORDER_STATUSES) {
    const incoming = rawRules?.[status];
    const def = DEFAULT_ORDER_NOTIFICATION_RULES[status];
    merged[status] = {
      enabled: incoming?.enabled !== undefined ? Boolean(incoming.enabled) : def.enabled,
      sms: incoming?.sms !== undefined ? Boolean(incoming.sms) : def.sms,
      whatsapp: incoming?.whatsapp !== undefined ? Boolean(incoming.whatsapp) : def.whatsapp,
      email: incoming?.email !== undefined ? Boolean(incoming.email) : def.email,
      customMessageBn: typeof incoming?.customMessageBn === 'string' ? incoming.customMessageBn : undefined,
      customMessageEn: typeof incoming?.customMessageEn === 'string' ? incoming.customMessageEn : undefined,
    };
  }
  return merged;
}

export interface NotificationSettingsLike {
  isSmsEnabled?: boolean;
  isWhatsappEnabled?: boolean;
  isEmailEnabled?: boolean;
  orderNotificationRules?: Partial<Record<OrderStatusKey, Partial<OrderStatusNotificationRule>>> | null;
}

export interface NotificationPlan {
  status: OrderStatusKey;
  statusEnabled: boolean;
  sms: boolean;
  whatsapp: boolean;
  email: boolean;
}

/**
 * Determines which notification channels (SMS, WhatsApp, Email) should fire
 * for a given order status, respecting both global channel ON/OFF toggles
 * and per-order-status Enabled/Disabled rules.
 */
export function resolveNotificationPlan(
  settings: NotificationSettingsLike | null | undefined,
  statusInput: string
): NotificationPlan {
  const normalized = String(statusInput || 'pending').trim().toLowerCase();
  const status: OrderStatusKey = (ALL_ORDER_STATUSES as readonly string[]).includes(normalized)
    ? (normalized as OrderStatusKey)
    : 'pending';

  const rules = mergeOrderNotificationRules(settings?.orderNotificationRules);
  const rule = rules[status];

  const globalSms = settings?.isSmsEnabled !== false;
  const globalWhatsapp = settings?.isWhatsappEnabled !== false;
  const globalEmail = settings?.isEmailEnabled !== false;

  if (!rule.enabled) {
    return {
      status,
      statusEnabled: false,
      sms: false,
      whatsapp: false,
      email: false,
    };
  }

  return {
    status,
    statusEnabled: true,
    sms: globalSms && rule.sms,
    whatsapp: globalWhatsapp && rule.whatsapp,
    email: globalEmail && rule.email,
  };
}

export function cleanBDPhone(rawPhone?: string | null): string {
  const digits = String(rawPhone || '').replace(/[^0-9]/g, '');
  if (!digits) return '';
  if (digits.startsWith('880') && digits.length >= 13) return digits;
  if (digits.startsWith('0') && digits.length >= 11) return `88${digits}`;
  if (digits.length === 10 && digits.startsWith('1')) return `880${digits}`;
  return digits;
}

export function escapeHtml(input: unknown): string {
  return String(input ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Validates outbound webhook / SMS gateway URLs to prevent SSRF against internal/private networks.
 */
export function validatePublicWebhookUrl(rawUrl?: string | null): URL | null {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return null;
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return null;
  }
  const host = parsed.hostname.toLowerCase();
  if (
    !host ||
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host.endsWith('.local') ||
    host.startsWith('10.') ||
    host.startsWith('192.168.') ||
    host.startsWith('169.254.')
  ) {
    return null;
  }
  const octets = host.split('.');
  if (octets.length === 4 && octets[0] === '172') {
    const second = Number(octets[1]);
    if (second >= 16 && second <= 31) return null;
  }
  return parsed;
}

const STATUS_DESCRIPTIONS: Record<
  OrderStatusKey,
  {
    labelBn: string;
    labelEn: string;
    headlineBn: string;
    headlineEn: string;
    detailBn: string;
    detailEn: string;
  }
> = {
  pending: {
    labelBn: 'পেন্ডিং (Pending)',
    labelEn: 'Pending',
    headlineBn: 'আপনার অর্ডারটি গ্রহণ করা হয়েছে',
    headlineEn: 'Your order has been received',
    detailBn: 'অর্ডারটি বর্তমানে যাচাই/পেন্ডিং অবস্থায় রয়েছে।',
    detailEn: 'Your order is currently pending verification.',
  },
  confirmed: {
    labelBn: 'নিশ্চিত (Confirmed)',
    labelEn: 'Confirmed',
    headlineBn: 'আপনার অর্ডারটি কনফার্ম করা হয়েছে',
    headlineEn: 'Your order is confirmed',
    detailBn: 'আমরা আপনার পণ্য প্যাকিং শুরু করেছি।',
    detailEn: 'We have confirmed your order and started preparing it.',
  },
  processing: {
    labelBn: 'প্রসেসিং (Processing)',
    labelEn: 'Processing',
    headlineBn: 'আপনার অর্ডারটি প্রসেসিং হচ্ছে',
    headlineEn: 'Your order is being processed',
    detailBn: 'আপনার পার্সেলটি প্যাকিং ও কুরিয়ার হ্যান্ডওভারের জন্য প্রস্তুত করা হচ্ছে।',
    detailEn: 'Your parcel is being packed and prepared for courier dispatch.',
  },
  shipped: {
    labelBn: 'কুরিয়ারে পাঠানো হয়েছে (Shipped)',
    labelEn: 'Shipped (Courier)',
    headlineBn: 'আপনার অর্ডার কুরিয়ারে পাঠানো হয়েছে',
    headlineEn: 'Your order has been handed to courier',
    detailBn: 'আপনার পার্সেল কুরিয়ারের মাধ্যমে ডেলিভারির পথে রয়েছে।',
    detailEn: 'Your parcel has been dispatched via courier and is on the way.',
  },
  delivered: {
    labelBn: 'ডেলিভারি সম্পন্ন (Delivered)',
    labelEn: 'Delivered',
    headlineBn: 'আপনার অর্ডার ডেলিভারি সম্পন্ন হয়েছে',
    headlineEn: 'Your order has been delivered',
    detailBn: 'আমাদের সাথে কেনাকাটার জন্য আন্তরিক ধন্যবাদ!',
    detailEn: 'Thank you for shopping with us!',
  },
  cancelled: {
    labelBn: 'বাতিল (Cancelled)',
    labelEn: 'Cancelled',
    headlineBn: 'আপনার অর্ডারটি বাতিল করা হয়েছে',
    headlineEn: 'Your order has been cancelled',
    detailBn: 'যেকোনো তথ্যের জন্য আমাদের সাপোর্ট নম্বরে যোগাযোগ করুন।',
    detailEn: 'Please contact our support helpline if you need assistance.',
  },
};

export interface OrderNotificationContent {
  smsText: string;
  whatsappText: string;
  emailSubject: string;
  emailText: string;
  emailHtml: string;
}

export function buildOrderNotificationContent(params: {
  order: {
    orderNumber: string;
    customerName: string;
    customerPhone: string;
    customerEmail?: string;
    shippingAddress?: string;
    district?: string;
    total: number;
    paymentMethod?: string;
  };
  status: OrderStatusKey;
  storeName: string;
  supportPhone: string;
  lang?: Language;
  rule?: OrderStatusNotificationRule;
}): OrderNotificationContent {
  const { order, status, storeName, supportPhone, lang = 'en', rule } = params;
  const info = STATUS_DESCRIPTIONS[status] || STATUS_DESCRIPTIONS.pending;
  const totalFormatted = Number(order.total || 0).toLocaleString('en-US');

  const customRaw = lang === 'bn' ? rule?.customMessageBn : rule?.customMessageEn;
  if (customRaw && customRaw.trim()) {
    const interpolated = customRaw
      .replace(/\{\{orderNumber\}\}/g, order.orderNumber)
      .replace(/\{\{customerName\}\}/g, order.customerName)
      .replace(/\{\{total\}\}/g, totalFormatted)
      .replace(/\{\{status\}\}/g, lang === 'bn' ? info.labelBn : info.labelEn)
      .replace(/\{\{storeName\}\}/g, storeName)
      .replace(/\{\{supportPhone\}\}/g, supportPhone);

    return {
      smsText: interpolated,
      whatsappText: interpolated,
      emailSubject: `${storeName} - Order #${order.orderNumber} (${info.labelEn})`,
      emailText: interpolated,
      emailHtml: `<div style="font-family:sans-serif;max-width:560px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;">
        <h2 style="color:#059669;margin-top:0;">${escapeHtml(storeName)}</h2>
        <p style="font-size:15px;color:#0f172a;line-height:1.6;">${escapeHtml(interpolated)}</p>
        <hr style="border:none;border-top:1px solid #e2e8f0;margin:18px 0;"/>
        <p style="font-size:12px;color:#64748b;">Order #${escapeHtml(order.orderNumber)} • Total: ৳${escapeHtml(totalFormatted)} • Support: ${escapeHtml(supportPhone)}</p>
      </div>`,
    };
  }

  const smsText =
    lang === 'bn'
      ? `${storeName}: প্রিয় ${order.customerName}, আপনার অর্ডার #${order.orderNumber} (${info.labelBn}) - ${info.detailBn} মোট: ৳${totalFormatted}। সহায়তায়: ${supportPhone}`
      : `${storeName}: Dear ${order.customerName}, Order #${order.orderNumber} is ${info.labelEn}. ${info.detailEn} Total: BDT ${totalFormatted}. Support: ${supportPhone}`;

  const whatsappText =
    lang === 'bn'
      ? `📦 *${storeName} - অর্ডার আপডেট*\n\nপ্রিয় ${order.customerName},\n${info.headlineBn}!\n\n*অর্ডার নং:* #${order.orderNumber}\n*স্ট্যাটাস:* ${info.labelBn}\n*মোট মূল্য:* ৳${totalFormatted}\n\n${info.detailBn}\n📞 সহায়তায়: ${supportPhone}`
      : `📦 *${storeName} - Order Update*\n\nDear ${order.customerName},\n${info.headlineEn}!\n\n*Order No:* #${order.orderNumber}\n*Status:* ${info.labelEn}\n*Total:* ৳${totalFormatted}\n\n${info.detailEn}\n📞 Support: ${supportPhone}`;

  const emailSubject =
    lang === 'bn'
      ? `${storeName} - অর্ডার #${order.orderNumber} আপডেট (${info.labelBn})`
      : `${storeName} - Order #${order.orderNumber} Update (${info.labelEn})`;

  const emailText = whatsappText.replace(/\*/g, '');

  const emailHtml = `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;">
      <div style="background:#059669;padding:20px 24px;color:#ffffff;">
        <h1 style="margin:0;font-size:20px;">${escapeHtml(storeName)}</h1>
        <p style="margin:4px 0 0;font-size:13px;opacity:0.9;">${escapeHtml(lang === 'bn' ? info.headlineBn : info.headlineEn)}</p>
      </div>
      <div style="padding:24px;color:#0f172a;font-size:14px;line-height:1.6;">
        <p style="margin-top:0;">${lang === 'bn' ? 'প্রিয়' : 'Dear'} <strong>${escapeHtml(order.customerName)}</strong>,</p>
        <p>${escapeHtml(lang === 'bn' ? info.detailBn : info.detailEn)}</p>
        <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:16px;margin:16px 0;">
          <p style="margin:0 0 6px;"><strong>${lang === 'bn' ? 'অর্ডার নম্বর:' : 'Order Number:'}</strong> #${escapeHtml(order.orderNumber)}</p>
          <p style="margin:0 0 6px;"><strong>${lang === 'bn' ? 'অর্ডার স্ট্যাটাস:' : 'Order Status:'}</strong> ${escapeHtml(lang === 'bn' ? info.labelBn : info.labelEn)}</p>
          <p style="margin:0 0 6px;"><strong>${lang === 'bn' ? 'সর্বমোট:' : 'Total Amount:'}</strong> ৳${escapeHtml(totalFormatted)}</p>
          ${order.shippingAddress ? `<p style="margin:0;"><strong>${lang === 'bn' ? 'ডেলিভারি ঠিকানা:' : 'Delivery Address:'}</strong> ${escapeHtml(order.shippingAddress)}${order.district ? `, ${escapeHtml(order.district)}` : ''}</p>` : ''}
        </div>
        <p style="font-size:12px;color:#64748b;margin-bottom:0;">${lang === 'bn' ? 'যেকোনো প্রয়োজনে যোগাযোগ করুন:' : 'Need help? Contact us at'} ${escapeHtml(supportPhone)}</p>
      </div>
    </div>
  `;

  return { smsText, whatsappText, emailSubject, emailText, emailHtml };
}

/**
 * Strips private secret credentials from StoreSettings before sending over public APIs.
 */
export function sanitizeStoreSettingsForClient<T extends Record<string, any>>(
  settings: T
): Omit<T, 'smsApiKey' | 'smsApiSecret' | 'whatsappApiToken' | 'smtpPass'> & Partial<StoreSettings> {
  const { smsApiKey, smsApiSecret, whatsappApiToken, smtpPass, ...rest } = settings;
  return {
    ...rest,
    isCouponEnabled: rest.isCouponEnabled !== false,
    isOfferPopupEnabled: rest.isOfferPopupEnabled !== false,
    isBundleEnabled: rest.isBundleEnabled !== false,
    isBulkSavingsEnabled: rest.isBulkSavingsEnabled !== false,
    isTrustBadgeEnabled: rest.isTrustBadgeEnabled !== false,
    isCustomizationEnabled: rest.isCustomizationEnabled !== false,
    isDirectWhatsappOrderEnabled: rest.isDirectWhatsappOrderEnabled !== false,
    directWhatsappOrderNumber:
      typeof rest.directWhatsappOrderNumber === 'string' ? rest.directWhatsappOrderNumber.trim() : '',
    directWhatsappOrderLabelBn:
      typeof rest.directWhatsappOrderLabelBn === 'string' && rest.directWhatsappOrderLabelBn.trim()
        ? rest.directWhatsappOrderLabelBn
        : 'হোয়াটসঅ্যাপে সরাসরি অর্ডার',
    directWhatsappOrderLabelEn:
      typeof rest.directWhatsappOrderLabelEn === 'string' && rest.directWhatsappOrderLabelEn.trim()
        ? rest.directWhatsappOrderLabelEn
        : 'Direct WhatsApp Order',
    directWhatsappOrderTemplateBn:
      typeof rest.directWhatsappOrderTemplateBn === 'string' ? rest.directWhatsappOrderTemplateBn : '',
    directWhatsappOrderTemplateEn:
      typeof rest.directWhatsappOrderTemplateEn === 'string' ? rest.directWhatsappOrderTemplateEn : '',
    isLowStockAlertsEnabled: rest.isLowStockAlertsEnabled !== false,
    lowStockThreshold:
      Number.isFinite(Number(rest.lowStockThreshold)) && Number(rest.lowStockThreshold) >= 1
        ? Math.min(10000, Math.floor(Number(rest.lowStockThreshold)))
        : 5,
    trustBadgeTitleBn:
      typeof rest.trustBadgeTitleBn === 'string' && rest.trustBadgeTitleBn.trim()
        ? rest.trustBadgeTitleBn
        : '১০০% নিরাপদ ও সুরক্ষিত চেকআউট গ্যারান্টি',
    trustBadgeTitleEn:
      typeof rest.trustBadgeTitleEn === 'string' && rest.trustBadgeTitleEn.trim()
        ? rest.trustBadgeTitleEn
        : 'Guaranteed Safe Checkout',
    trustBadgeSubtitleBn:
      typeof rest.trustBadgeSubtitleBn === 'string' && rest.trustBadgeSubtitleBn.trim()
        ? rest.trustBadgeSubtitleBn
        : '২৫৬-বিট SSL এনক্রিপ্টেড পেমেন্ট · ১০০% জেনুইন পণ্য ও মানি-ব্যাক সুরক্ষা',
    trustBadgeSubtitleEn:
      typeof rest.trustBadgeSubtitleEn === 'string' && rest.trustBadgeSubtitleEn.trim()
        ? rest.trustBadgeSubtitleEn
        : '256-Bit SSL Encrypted Payment · 100% Authentic Products & Buyer Protection',
    hasSmsApiKey: Boolean(smsApiKey && String(smsApiKey).trim().length > 0),
    hasSmsApiSecret: Boolean(smsApiSecret && String(smsApiSecret).trim().length > 0),
    hasWhatsappApiToken: Boolean(whatsappApiToken && String(whatsappApiToken).trim().length > 0),
    hasSmtpPass: Boolean(smtpPass && String(smtpPass).trim().length > 0),
    orderNotificationRules: mergeOrderNotificationRules(rest.orderNotificationRules),
  };
}

export const SMS_PROVIDER_DEFAULT_URLS: Record<string, string> = {
  bulksmsbd: 'https://bulksmsbd.net/api/smsapi',
  greenweb: 'https://api.greenweb.com.bd/api.php',
  sslwireless: 'https://smsplus.sslwireless.com/api/v3/send-sms',
};

export interface BuiltDispatchRequest {
  url: string;
  method: 'POST';
  headers: Record<string, string>;
  body: string;
}

/**
 * Builds an outbound HTTP request payload tailored to the selected SMS gateway provider.
 * Returns null if required endpoint/credentials are missing or blocked by SSRF policy.
 */
export function buildSmsProviderRequest(params: {
  provider?: string | null;
  apiUrl?: string | null;
  apiKey?: string | null;
  apiSecret?: string | null;
  accountSid?: string | null;
  senderId?: string | null;
  recipient: string;
  message: string;
  orderNumber?: string;
  status?: string;
}): { ok: true; request: BuiltDispatchRequest } | { ok: false; reason: 'unconfigured' | 'invalid_url'; error?: string } {
  const provider = String(params.provider || 'bulksmsbd').trim().toLowerCase();
  const apiKey = String(params.apiKey || '').trim();
  const apiSecret = String(params.apiSecret || '').trim();
  const accountSid = String(params.accountSid || '').trim();
  const senderId = String(params.senderId || 'AmarDokan').trim();
  let targetUrl = String(params.apiUrl || '').trim();

  if (!targetUrl) {
    if (provider === 'twilio' && accountSid) {
      targetUrl = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(accountSid)}/Messages.json`;
    } else if (SMS_PROVIDER_DEFAULT_URLS[provider] && apiKey) {
      targetUrl = SMS_PROVIDER_DEFAULT_URLS[provider];
    }
  }

  if (!targetUrl) {
    return { ok: false, reason: 'unconfigured' };
  }

  const parsedUrl = validatePublicWebhookUrl(targetUrl);
  if (!parsedUrl) {
    return { ok: false, reason: 'invalid_url', error: 'Invalid or restricted SMS gateway URL' };
  }

  if (provider === 'greenweb') {
    const form = new URLSearchParams();
    if (apiKey) form.set('token', apiKey);
    form.set('to', params.recipient);
    form.set('message', params.message);
    return {
      ok: true,
      request: {
        url: parsedUrl.toString(),
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: form.toString(),
      },
    };
  }

  if (provider === 'twilio') {
    const token = apiSecret || apiKey;
    const credentials = Buffer.from(`${accountSid}:${token}`).toString('base64');
    const toPhone = params.recipient.startsWith('+') ? params.recipient : `+${params.recipient}`;
    const form = new URLSearchParams();
    form.set('To', toPhone);
    form.set('From', senderId);
    form.set('Body', params.message);
    return {
      ok: true,
      request: {
        url: parsedUrl.toString(),
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          ...(accountSid && token ? { Authorization: `Basic ${credentials}` } : {}),
        },
        body: form.toString(),
      },
    };
  }

  if (provider === 'sslwireless') {
    return {
      ok: true,
      request: {
        url: parsedUrl.toString(),
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          api_token: apiKey || undefined,
          sid: accountSid || senderId,
          msisdn: params.recipient,
          sms: params.message,
          csms_id: `${params.orderNumber || 'MSG'}-${Date.now().toString().slice(-6)}`,
        }),
      },
    };
  }

  if (provider === 'bulksmsbd') {
    return {
      ok: true,
      request: {
        url: parsedUrl.toString(),
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          api_key: apiKey || undefined,
          type: 'text',
          number: params.recipient,
          senderid: senderId,
          message: params.message,
        }),
      },
    };
  }

  // Custom HTTP JSON Webhook
  return {
    ok: true,
    request: {
      url: parsedUrl.toString(),
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
      },
      body: JSON.stringify({
        provider,
        api_key: apiKey || undefined,
        api_secret: apiSecret || undefined,
        account_sid: accountSid || undefined,
        senderid: senderId,
        number: params.recipient,
        to: params.recipient,
        message: params.message,
        orderNumber: params.orderNumber,
        status: params.status,
      }),
    },
  };
}

/**
 * Builds an outbound HTTP request tailored to the configured WhatsApp Business / Gateway provider.
 */
export function buildWhatsappProviderRequest(params: {
  provider?: string | null;
  apiUrl?: string | null;
  apiToken?: string | null;
  phoneNumberId?: string | null;
  accountSid?: string | null;
  recipient: string;
  message: string;
  orderNumber?: string;
  status?: string;
}): { ok: true; request: BuiltDispatchRequest; resolvedProvider: string } | { ok: false; reason: 'unconfigured' | 'invalid_url'; error?: string } {
  const provider = String(params.provider || 'meta_cloud').trim().toLowerCase();
  const apiToken = String(params.apiToken || '').trim();
  const phoneId = String(params.phoneNumberId || '').trim();
  const accountSid = String(params.accountSid || '').trim();
  let targetUrl = String(params.apiUrl || '').trim();

  if (!targetUrl) {
    if (provider === 'meta_cloud' && phoneId) {
      targetUrl = `https://graph.facebook.com/v19.0/${encodeURIComponent(phoneId)}/messages`;
    } else if (provider === 'ultramsg' && phoneId) {
      targetUrl = `https://api.ultramsg.com/${encodeURIComponent(phoneId)}/messages/chat`;
    } else if (provider === 'twilio' && accountSid) {
      targetUrl = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(accountSid)}/Messages.json`;
    }
  }

  if (!targetUrl) {
    return { ok: false, reason: 'unconfigured' };
  }

  const parsedUrl = validatePublicWebhookUrl(targetUrl);
  if (!parsedUrl) {
    return { ok: false, reason: 'invalid_url', error: 'Invalid or restricted WhatsApp API URL' };
  }

  if (provider === 'ultramsg') {
    const form = new URLSearchParams();
    if (apiToken) form.set('token', apiToken);
    form.set('to', params.recipient);
    form.set('body', params.message);
    return {
      ok: true,
      resolvedProvider: 'ultramsg-whatsapp',
      request: {
        url: parsedUrl.toString(),
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: form.toString(),
      },
    };
  }

  if (provider === 'twilio') {
    const credentials = Buffer.from(`${accountSid}:${apiToken}`).toString('base64');
    const toWa = params.recipient.startsWith('whatsapp:')
      ? params.recipient
      : `whatsapp:${params.recipient.startsWith('+') ? params.recipient : `+${params.recipient}`}`;
    const fromWa = phoneId.startsWith('whatsapp:')
      ? phoneId
      : `whatsapp:${phoneId.startsWith('+') ? phoneId : `+${phoneId}`}`;
    const form = new URLSearchParams();
    form.set('To', toWa);
    form.set('From', fromWa);
    form.set('Body', params.message);
    return {
      ok: true,
      resolvedProvider: 'twilio-whatsapp',
      request: {
        url: parsedUrl.toString(),
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          ...(accountSid && apiToken ? { Authorization: `Basic ${credentials}` } : {}),
        },
        body: form.toString(),
      },
    };
  }

  // Meta Cloud API or Custom JSON Webhook
  return {
    ok: true,
    resolvedProvider: provider === 'meta_cloud' ? 'whatsapp-cloud-api' : 'whatsapp-custom-webhook',
    request: {
      url: parsedUrl.toString(),
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(apiToken ? { Authorization: `Bearer ${apiToken}` } : {}),
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: params.recipient,
        type: 'text',
        text: { preview_url: false, body: params.message },
        ...(provider !== 'meta_cloud'
          ? {
              message: params.message,
              phoneNumberId: phoneId || undefined,
              orderNumber: params.orderNumber,
              status: params.status,
            }
          : {}),
      }),
    },
  };
}

/**
 * Resolves Nodemailer SMTP transport configuration using Admin-configured encryption & port.
 */
export function resolveSmtpTransportConfig(params: {
  host: string;
  port?: number | string | null;
  encryption?: string | null;
  user: string;
  pass: string;
}) {
  const numericPort = Number(params.port);
  const port = Number.isFinite(numericPort) && numericPort >= 1 && numericPort <= 65535 ? Math.round(numericPort) : 587;
  const enc = String(params.encryption || '').trim().toLowerCase();

  let secure = port === 465;
  let requireTLS = false;
  let ignoreTLS = false;

  if (enc === 'ssl') {
    secure = true;
  } else if (enc === 'tls') {
    secure = false;
    requireTLS = true;
  } else if (enc === 'none') {
    secure = false;
    ignoreTLS = true;
  }

  return {
    host: params.host.trim(),
    port,
    secure,
    requireTLS,
    ignoreTLS,
    auth: { user: params.user.trim(), pass: params.pass },
    connectionTimeout: 8000,
    greetingTimeout: 8000,
  };
}
