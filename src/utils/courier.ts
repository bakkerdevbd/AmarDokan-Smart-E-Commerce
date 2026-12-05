import { CourierAdapterType, CourierProviderConfig, Order, OrderStatusKey } from '../types/ecommerce';
import { validatePublicWebhookUrl } from './notifications';

export interface CourierPresetMetadata {
  code: string;
  adapterType: CourierAdapterType;
  nameBn: string;
  nameEn: string;
  defaultBaseUrl: string;
  supportsBalanceCheck: boolean;
  supportsLiveStatusSync: boolean;
  supportsBulkDispatch: boolean;
  descriptionBn: string;
  descriptionEn: string;
}

export const COURIER_ADAPTER_REGISTRY: Record<string, CourierPresetMetadata> = {
  steadfast: {
    code: 'steadfast',
    adapterType: 'steadfast',
    nameBn: 'স্টেডফাস্ট কুরিয়ার',
    nameEn: 'Steadfast Courier',
    defaultBaseUrl: 'https://portal.packzy.com/api/v1',
    supportsBalanceCheck: true,
    supportsLiveStatusSync: true,
    supportsBulkDispatch: true,
    descriptionBn: 'বাংলাদেশের দ্রুততম দেশব্যাপী হোম ডেলিভারি কুরিয়ার API (Packzy v1)',
    descriptionEn: 'Nationwide cash-on-delivery courier API via Packzy v1 (Api-Key & Secret-Key)',
  },
  pathao: {
    code: 'pathao',
    adapterType: 'pathao',
    nameBn: 'পাঠাও কুরিয়ার',
    nameEn: 'Pathao Courier',
    defaultBaseUrl: 'https://api-hermes.pathao.com/aladdin/api/v1',
    supportsBalanceCheck: false,
    supportsLiveStatusSync: true,
    supportsBulkDispatch: true,
    descriptionBn: 'পাঠাও মার্চেন্ট / কুরিয়ার ইন্টিগ্রেশন (Aladdin v1)',
    descriptionEn: 'Pathao Merchant Courier integration (Aladdin v1 Bearer Token & Store ID)',
  },
  redx: {
    code: 'redx',
    adapterType: 'redx',
    nameBn: 'রেডএক্স কুরিয়ার',
    nameEn: 'RedX Logistics',
    defaultBaseUrl: 'https://openapi.redx.com.bd/v1.0.0-beta',
    supportsBalanceCheck: false,
    supportsLiveStatusSync: true,
    supportsBulkDispatch: true,
    descriptionBn: 'রেডএক্স ওপেন API পার্সেল ডেলিভারি (API-ACCESS-TOKEN)',
    descriptionEn: 'RedX Open API parcel logistics (API-ACCESS-TOKEN)',
  },
  paperfly: {
    code: 'paperfly',
    adapterType: 'paperfly',
    nameBn: 'পেপারফ্লাই',
    nameEn: 'Paperfly Delivery',
    defaultBaseUrl: 'https://api.paperfly.com.bd/OrderPlacement',
    supportsBalanceCheck: false,
    supportsLiveStatusSync: true,
    supportsBulkDispatch: false,
    descriptionBn: 'পেপারফ্লাই দেশব্যাপী ডোরস্টেপ ডেলিভারি ও ক্যাশ-অন-ডেলিভারি',
    descriptionEn: 'Paperfly doorstep delivery & COD merchant API',
  },
  custom_webhook: {
    code: 'custom',
    adapterType: 'custom_webhook',
    nameBn: 'কাস্টম কুরিয়ার / ওয়েবহুক',
    nameEn: 'Custom Courier / Webhook',
    defaultBaseUrl: 'https://example.com/api/courier',
    supportsBalanceCheck: false,
    supportsLiveStatusSync: true,
    supportsBulkDispatch: true,
    descriptionBn: 'যেকোনো নতুন কুরিয়ার REST API বা ওয়েবহুকের জন্য কাস্টম অ্যাডাপ্টার',
    descriptionEn: 'Generic REST/Webhook adapter for plugging in any custom courier partner',
  },
};

export interface BuiltInCourierSeed {
  code: string;
  adapterType: CourierAdapterType;
  nameBn: string;
  nameEn: string;
  baseUrl: string;
  isActive: boolean;
  isDefault: boolean;
  position: number;
}

export const BUILTIN_COURIER_CODES = new Set(['steadfast', 'pathao', 'redx', 'paperfly', 'custom']);

export const DEFAULT_COURIER_PARTNER_SEEDS: BuiltInCourierSeed[] = [
  {
    code: 'steadfast',
    adapterType: 'steadfast',
    nameBn: 'স্টেডফাস্ট কুরিয়ার',
    nameEn: 'Steadfast Courier',
    baseUrl: 'https://portal.packzy.com/api/v1',
    isActive: true,
    isDefault: true,
    position: 1,
  },
  {
    code: 'pathao',
    adapterType: 'pathao',
    nameBn: 'পাঠাও কুরিয়ার',
    nameEn: 'Pathao Courier',
    baseUrl: 'https://api-hermes.pathao.com/aladdin/api/v1',
    isActive: false,
    isDefault: false,
    position: 2,
  },
  {
    code: 'redx',
    adapterType: 'redx',
    nameBn: 'রেডএক্স কুরিয়ার',
    nameEn: 'RedX Logistics',
    baseUrl: 'https://openapi.redx.com.bd/v1.0.0-beta',
    isActive: false,
    isDefault: false,
    position: 3,
  },
  {
    code: 'paperfly',
    adapterType: 'paperfly',
    nameBn: 'পেপারফ্লাই',
    nameEn: 'Paperfly Delivery',
    baseUrl: 'https://api.paperfly.com.bd/OrderPlacement',
    isActive: false,
    isDefault: false,
    position: 4,
  },
  {
    code: 'custom',
    adapterType: 'custom_webhook',
    nameBn: 'কাস্টম কুরিয়ার / ওয়েবহুক',
    nameEn: 'Custom Webhook',
    baseUrl: 'https://example.com/api/courier',
    isActive: false,
    isDefault: false,
    position: 5,
  },
];

export function sortCourierProvidersByPosition<
  T extends { position?: number | null; id?: number | null }
>(couriers: T[]): T[] {
  return [...couriers].sort((a, b) => {
    const posDiff = Number(a.position ?? 999) - Number(b.position ?? 999);
    if (posDiff !== 0) return posDiff;
    return Number(a.id ?? 0) - Number(b.id ?? 0);
  });
}

export function filterActiveCourierProviders<
  T extends { isActive?: boolean | null; isDefault?: boolean | null; position?: number | null; id?: number | null }
>(couriers: T[]): T[] {
  return sortCourierProvidersByPosition(couriers.filter(c => c.isActive === true));
}

export function resolveDefaultActiveCourier<
  T extends { isActive?: boolean | null; isDefault?: boolean | null; position?: number | null; id?: number | null }
>(couriers: T[]): T | null {
  const active = filterActiveCourierProviders(couriers);
  if (active.length === 0) return null;
  return active.find(c => Boolean(c.isDefault)) || active[0];
}

/**
 * Strips server-side private secrets (apiKey, apiSecret) from courier provider records
 * before sending responses to any client/browser.
 */
export function sanitizeCourierProviderForClient<T extends Record<string, any>>(
  provider: T,
  envFallbackConfigured = false
): CourierProviderConfig {
  const {
    apiKey,
    apiSecret,
    extraConfig,
    ...rest
  } = provider;

  let safeExtraConfig: Record<string, any> | null = null;
  if (extraConfig && typeof extraConfig === 'object') {
    const cloned = { ...extraConfig };
    delete cloned.apiKey;
    delete cloned.apiSecret;
    delete cloned.secret;
    delete cloned.token;
    delete cloned.password;
    safeExtraConfig = cloned;
  }

  return {
    id: Number(rest.id),
    code: String(rest.code || ''),
    adapterType: String(rest.adapterType || 'steadfast'),
    nameBn: String(rest.nameBn || rest.nameEn || ''),
    nameEn: String(rest.nameEn || rest.nameBn || ''),
    baseUrl: String(rest.baseUrl || ''),
    isActive: rest.isActive !== false,
    isDefault: Boolean(rest.isDefault),
    hasApiKey: Boolean(apiKey && String(apiKey).trim().length > 0),
    hasApiSecret: Boolean(apiSecret && String(apiSecret).trim().length > 0),
    hasEnvFallback: Boolean(envFallbackConfigured),
    merchantId: rest.merchantId ?? null,
    username: rest.username ?? null,
    extraConfig: safeExtraConfig,
    position: Number(rest.position ?? 1),
    createdAt: rest.createdAt ? String(rest.createdAt) : undefined,
    updatedAt: rest.updatedAt ? String(rest.updatedAt) : undefined,
  };
}

/**
 * Strips any accidental credential fields from persisted courier response payloads.
 */
export function sanitizeCourierPayloadForLog(payload: unknown): Record<string, any> | null {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return null;
  }
  const forbiddenKeys = new Set([
    'api_key',
    'apiKey',
    'secret_key',
    'apiSecret',
    'secret',
    'authorization',
    'token',
    'password',
  ]);
  const out: Record<string, any> = {};
  for (const [key, value] of Object.entries(payload as Record<string, any>)) {
    if (forbiddenKeys.has(key)) continue;
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      out[key] = sanitizeCourierPayloadForLog(value);
    } else {
      out[key] = value;
    }
  }
  return out;
}

/**
 * Normalizes Bangladeshi mobile numbers into local 11-digit `01XXXXXXXXX` format
 * required by Steadfast Courier's `recipient_phone` validation.
 */
export function normalizeCourierPhone(rawPhone?: string | null): string {
  const digits = String(rawPhone || '').replace(/[^0-9]/g, '');
  if (!digits) return '';
  if (digits.startsWith('880') && digits.length === 13) {
    return `0${digits.slice(3)}`;
  }
  if (digits.startsWith('01') && digits.length === 11) {
    return digits;
  }
  if (digits.length === 10 && digits.startsWith('1')) {
    return `0${digits}`;
  }
  if (digits.length > 11 && digits.includes('01')) {
    const idx = digits.lastIndexOf('01');
    const candidate = digits.slice(idx, idx + 11);
    if (candidate.length === 11) return candidate;
  }
  return digits.slice(0, 15);
}

/**
 * Computes Cash-on-Delivery collection amount:
 * 0 if order is already paid/verified, otherwise rounded order total.
 */
export function calculateCourierCodAmount(
  order: Pick<Order, 'total' | 'paymentStatus'> | { total?: number; paymentStatus?: string }
): number {
  const status = String(order?.paymentStatus || '').trim().toLowerCase();
  if (status === 'paid' || status === 'verified') {
    return 0;
  }
  const total = Number(order?.total ?? 0);
  if (!Number.isFinite(total) || total <= 0) return 0;
  return Math.round(total);
}

export interface SteadfastCreateOrderPayload {
  invoice: string;
  recipient_name: string;
  recipient_phone: string;
  recipient_address: string;
  cod_amount: number;
  note?: string;
}

/**
 * Formats an order into a valid Steadfast Courier `POST /create_order` payload.
 */
export function buildSteadfastOrderPayload(params: {
  order: {
    orderNumber: string;
    customerName: string;
    customerPhone: string;
    shippingAddress: string;
    district?: string;
    total: number;
    paymentStatus?: string;
  };
  codAmountOverride?: number | null;
  noteOverride?: string | null;
}): SteadfastCreateOrderPayload {
  const { order, codAmountOverride, noteOverride } = params;
  const cleanInvoice = String(order.orderNumber || `INV-${Date.now()}`)
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 50) || `INV-${Date.now()}`;

  const recipientName = String(order.customerName || 'Customer').trim().slice(0, 100) || 'Customer';
  const recipientPhone = normalizeCourierPhone(order.customerPhone);
  const fullAddress = [order.shippingAddress, order.district]
    .map(part => String(part || '').trim())
    .filter(Boolean)
    .join(', ')
    .slice(0, 250) || 'Dhaka, Bangladesh';

  const parsedOverride =
    codAmountOverride !== undefined && codAmountOverride !== null && Number.isFinite(Number(codAmountOverride))
      ? Math.max(0, Math.round(Number(codAmountOverride)))
      : null;

  const codAmount = parsedOverride !== null ? parsedOverride : calculateCourierCodAmount(order);
  const note = String(noteOverride || '').trim().slice(0, 250);

  return {
    invoice: cleanInvoice,
    recipient_name: recipientName,
    recipient_phone: recipientPhone,
    recipient_address: fullAddress,
    cod_amount: codAmount,
    ...(note ? { note } : {}),
  };
}

export type CourierApiOperation = 'create_order' | 'bulk_order' | 'check_status' | 'get_balance';

export interface BuiltCourierHttpRequest {
  url: string;
  method: 'GET' | 'POST';
  headers: Record<string, string>;
  body?: string;
}

/**
 * Provider-agnostic HTTP request builder for Steadfast, Pathao, RedX, Paperfly & Custom Webhooks.
 * Strictly validates public URLs via SSRF guard and attaches server-side auth headers.
 */
export function buildCourierApiRequest(params: {
  adapterType?: string | null;
  baseUrl?: string | null;
  apiKey?: string | null;
  apiSecret?: string | null;
  merchantId?: string | null;
  operation: CourierApiOperation;
  payload?: any;
  trackingCode?: string | null;
  consignmentId?: string | null;
  invoice?: string | null;
}):
  | { ok: true; request: BuiltCourierHttpRequest }
  | { ok: false; reason: 'invalid_url' | 'unconfigured' | 'unsupported'; error: string } {
  const adapter = String(params.adapterType || 'steadfast').trim().toLowerCase();
  const rawBaseUrl = String(
    params.baseUrl || (adapter === 'steadfast' ? COURIER_ADAPTER_REGISTRY.steadfast.defaultBaseUrl : '')
  )
    .trim()
    .replace(/\/+$/, '');

  const parsedBase = validatePublicWebhookUrl(rawBaseUrl);
  if (!parsedBase) {
    return {
      ok: false,
      reason: 'invalid_url',
      error: 'Invalid or restricted courier base URL. Only public http(s) endpoints are allowed.',
    };
  }

  const apiKey = String(params.apiKey || '').trim();
  const apiSecret = String(params.apiSecret || '').trim();
  const merchantId = String(params.merchantId || '').trim();
  const baseStr = parsedBase.toString().replace(/\/+$/, '');

  if (adapter === 'steadfast') {
    if (!apiKey || !apiSecret) {
      return {
        ok: false,
        reason: 'unconfigured',
        error: 'Steadfast API_KEY and API_SECRET are not configured on server.',
      };
    }

    const headers: Record<string, string> = {
      'Api-Key': apiKey,
      'Secret-Key': apiSecret,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    };

    if (params.operation === 'get_balance') {
      return {
        ok: true,
        request: {
          url: `${baseStr}/get_balance`,
          method: 'GET',
          headers,
        },
      };
    }

    if (params.operation === 'check_status') {
      const tracking = String(params.trackingCode || '').trim();
      const cid = String(params.consignmentId || '').trim();
      const inv = String(params.invoice || '').trim();
      let endpoint = '';
      if (tracking) {
        endpoint = `${baseStr}/status_by_trackingcode/${encodeURIComponent(tracking)}`;
      } else if (cid) {
        endpoint = `${baseStr}/status_by_cid/${encodeURIComponent(cid)}`;
      } else if (inv) {
        endpoint = `${baseStr}/status_by_invoice/${encodeURIComponent(inv)}`;
      } else {
        return {
          ok: false,
          reason: 'unsupported',
          error: 'Tracking code, consignment ID, or invoice is required to check status.',
        };
      }
      return {
        ok: true,
        request: {
          url: endpoint,
          method: 'GET',
          headers,
        },
      };
    }

    if (params.operation === 'bulk_order') {
      return {
        ok: true,
        request: {
          url: `${baseStr}/create_order/bulk-order`,
          method: 'POST',
          headers,
          body: JSON.stringify({ data: Array.isArray(params.payload) ? params.payload : [] }),
        },
      };
    }

    return {
      ok: true,
      request: {
        url: `${baseStr}/create_order`,
        method: 'POST',
        headers,
        body: JSON.stringify(params.payload || {}),
      },
    };
  }

  if (params.operation === 'get_balance') {
    return {
      ok: false,
      reason: 'unsupported',
      error: 'Balance inquiry is currently supported for Steadfast Courier.',
    };
  }

  if (!apiKey) {
    return {
      ok: false,
      reason: 'unconfigured',
      error: 'Courier API key / token is not configured on server.',
    };
  }

  if (adapter === 'pathao') {
    const pathaoHeaders: Record<string, string> = {
      Authorization: `Bearer ${apiKey}`,
      ...(apiSecret ? { 'X-Api-Secret': apiSecret } : {}),
      'Content-Type': 'application/json',
      Accept: 'application/json',
    };

    if (params.operation === 'check_status') {
      const idToken = encodeURIComponent(
        String(params.consignmentId || params.trackingCode || params.invoice || '').trim()
      );
      return {
        ok: true,
        request: {
          url: `${baseStr}/orders/${idToken}/info`,
          method: 'GET',
          headers: pathaoHeaders,
        },
      };
    }

    if (params.operation === 'bulk_order') {
      const items = Array.isArray(params.payload) ? params.payload : [];
      return {
        ok: true,
        request: {
          url: `${baseStr}/orders/bulk`,
          method: 'POST',
          headers: pathaoHeaders,
          body: JSON.stringify({
            orders: items.map((p: any) => ({
              store_id: merchantId || undefined,
              merchant_order_id: p.invoice,
              recipient_name: p.recipient_name,
              recipient_phone: p.recipient_phone,
              recipient_address: p.recipient_address,
              delivery_type: 48,
              item_type: 2,
              item_quantity: 1,
              item_weight: 0.5,
              amount_to_collect: p.cod_amount,
              special_instruction: p.note || '',
            })),
          }),
        },
      };
    }

    const single = params.payload || {};
    return {
      ok: true,
      request: {
        url: `${baseStr}/orders`,
        method: 'POST',
        headers: pathaoHeaders,
        body: JSON.stringify({
          store_id: merchantId || undefined,
          merchant_order_id: single.invoice,
          recipient_name: single.recipient_name,
          recipient_phone: single.recipient_phone,
          recipient_address: single.recipient_address,
          delivery_type: 48,
          item_type: 2,
          item_quantity: 1,
          item_weight: 0.5,
          amount_to_collect: single.cod_amount,
          special_instruction: single.note || '',
        }),
      },
    };
  }

  if (adapter === 'redx') {
    const redxHeaders: Record<string, string> = {
      'API-ACCESS-TOKEN': `Bearer ${apiKey}`,
      ...(apiSecret ? { 'X-Api-Secret': apiSecret } : {}),
      'Content-Type': 'application/json',
      Accept: 'application/json',
    };

    if (params.operation === 'check_status') {
      const idToken = encodeURIComponent(
        String(params.trackingCode || params.consignmentId || params.invoice || '').trim()
      );
      return {
        ok: true,
        request: {
          url: `${baseStr}/parcel/info/${idToken}`,
          method: 'GET',
          headers: redxHeaders,
        },
      };
    }

    const single = Array.isArray(params.payload) ? params.payload[0] || {} : params.payload || {};
    return {
      ok: true,
      request: {
        url: `${baseStr}/parcel`,
        method: 'POST',
        headers: redxHeaders,
        body: JSON.stringify({
          customer_name: single.recipient_name,
          customer_phone: single.recipient_phone,
          customer_address: single.recipient_address,
          merchant_invoice_id: single.invoice,
          cash_collection_amount: single.cod_amount,
          parcel_weight: 500,
          instruction: single.note || '',
          ...(merchantId ? { pickup_store_id: merchantId } : {}),
        }),
      },
    };
  }

  if (adapter === 'paperfly') {
    const paperflyHeaders: Record<string, string> = {
      Authorization: `Bearer ${apiKey}`,
      'paperflykey': apiSecret || apiKey,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    };

    if (params.operation === 'check_status') {
      const idToken = encodeURIComponent(
        String(params.trackingCode || params.consignmentId || params.invoice || '').trim()
      );
      return {
        ok: true,
        request: {
          url: `${baseStr}?order=${idToken}`,
          method: 'GET',
          headers: paperflyHeaders,
        },
      };
    }

    const single = Array.isArray(params.payload) ? params.payload[0] || {} : params.payload || {};
    return {
      ok: true,
      request: {
        url: baseStr,
        method: 'POST',
        headers: paperflyHeaders,
        body: JSON.stringify({
          merchantCode: merchantId || undefined,
          merOrderRef: single.invoice,
          custname: single.recipient_name,
          custaddress: single.recipient_address,
          custphone: single.recipient_phone,
          packagePrice: String(single.cod_amount ?? 0),
          deliveryOption: 'standard',
          productBrief: single.note || 'E-commerce parcel',
        }),
      },
    };
  }

  // Generic Custom REST / Webhook adapter
  const genericHeaders: Record<string, string> = {
    Authorization: `Bearer ${apiKey}`,
    'X-Api-Key': apiKey,
    ...(apiSecret ? { 'X-Api-Secret': apiSecret } : {}),
    ...(merchantId ? { 'X-Merchant-Id': merchantId } : {}),
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };

  if (params.operation === 'check_status') {
    const idToken = encodeURIComponent(
      String(params.trackingCode || params.consignmentId || params.invoice || '').trim()
    );
    return {
      ok: true,
      request: {
        url: `${baseStr}/status/${idToken}`,
        method: 'GET',
        headers: genericHeaders,
      },
    };
  }

  return {
    ok: true,
    request: {
      url: baseStr,
      method: 'POST',
      headers: genericHeaders,
      body: JSON.stringify(params.payload || {}),
    },
  };
}

/**
 * Maps courier delivery statuses (e.g., Steadfast `in_review`, `pending`, `delivered`, `cancelled`)
 * into the platform's normalized OrderStatusKey when syncing.
 */
export function mapCourierStatusToOrderStatus(courierStatus?: string | null): OrderStatusKey | null {
  const s = String(courierStatus || '').trim().toLowerCase();
  if (!s) return null;
  if (s === 'delivered' || s === 'delivered_approval_pending') {
    return 'delivered';
  }
  if (s === 'cancelled' || s === 'cancelled_approval_pending') {
    return 'cancelled';
  }
  if (
    s === 'pending' ||
    s === 'in_review' ||
    s === 'hold' ||
    s === 'partial_delivered' ||
    s === 'partial_delivered_approval_pending' ||
    s === 'unknown' ||
    s === 'unknown_approval_pending'
  ) {
    return 'shipped';
  }
  return null;
}

/**
 * Returns customer-facing public tracking URL when supported by the courier partner.
 */
export function buildCourierTrackingUrl(
  courierCode?: string | null,
  trackingCode?: string | null
): string | null {
  const code = String(courierCode || '').trim().toLowerCase();
  const tracking = String(trackingCode || '').trim();
  if (!tracking) return null;
  if (code === 'steadfast') {
    return `https://steadfast.com.bd/t/${encodeURIComponent(tracking)}`;
  }
  if (code === 'redx') {
    return `https://redx.com.bd/track-global-parcel/?trackingId=${encodeURIComponent(tracking)}`;
  }
  if (code === 'pathao') {
    return `https://merchant.pathao.com/tracking?consignment_id=${encodeURIComponent(tracking)}`;
  }
  if (code === 'paperfly') {
    return `https://paperfly.com.bd/track?order=${encodeURIComponent(tracking)}`;
  }
  return null;
}
