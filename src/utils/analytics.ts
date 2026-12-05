import { Order, Product, StoreSettings } from '../types/ecommerce';

export type AnalyticsSettingsLike = Pick<
  StoreSettings,
  'googleAnalyticsId' | 'isGoogleAnalyticsEnabled' | 'facebookPixelId' | 'isFacebookPixelEnabled'
>;

export function normalizeTrackingId(value?: string | null): string {
  return String(value || '').trim();
}

export function isGoogleAnalyticsActive(settings?: AnalyticsSettingsLike | null): boolean {
  return Boolean(settings?.isGoogleAnalyticsEnabled) && normalizeTrackingId(settings?.googleAnalyticsId).length > 0;
}

export function isFacebookPixelActive(settings?: AnalyticsSettingsLike | null): boolean {
  return Boolean(settings?.isFacebookPixelEnabled) && normalizeTrackingId(settings?.facebookPixelId).length > 0;
}

const GA_SCRIPT_ID = 'amardokan-ga4-script';
const GA_INIT_ID = 'amardokan-ga4-init';
const FB_PIXEL_SCRIPT_ID = 'amardokan-fb-pixel-script';

declare global {
  interface Window {
    dataLayer?: any[];
    gtag?: (...args: any[]) => void;
    fbq?: ((...args: any[]) => void) & {
      callMethod?: (...args: any[]) => void;
      queue?: any[];
      push?: (...args: any[]) => void;
      loaded?: boolean;
      version?: string;
    };
    _fbq?: any;
    __amardokanActiveGaId?: string | null;
    __amardokanActiveFbPixelId?: string | null;
  }
}

/**
 * Dynamically mounts or unmounts Google Analytics (GA4) and Facebook Pixel tags
 * based on the Admin ON/OFF switches and configured IDs.
 */
export function syncAnalyticsScripts(settings?: AnalyticsSettingsLike | null): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  // --- 1. Google Analytics (GA4) ---
  const gaActive = isGoogleAnalyticsActive(settings);
  const gaId = normalizeTrackingId(settings?.googleAnalyticsId);

  if (gaActive) {
    (window as any)[`ga-disable-${gaId}`] = false;
    window.dataLayer = window.dataLayer || [];
    if (typeof window.gtag !== 'function') {
      window.gtag = function gtag() {
        // eslint-disable-next-line prefer-rest-params
        window.dataLayer!.push(arguments);
      };
    }

    let gaScript = document.getElementById(GA_SCRIPT_ID) as HTMLScriptElement | null;
    const expectedSrc = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`;
    if (!gaScript || gaScript.src !== expectedSrc) {
      if (gaScript) gaScript.remove();
      gaScript = document.createElement('script');
      gaScript.id = GA_SCRIPT_ID;
      gaScript.async = true;
      gaScript.src = expectedSrc;
      document.head.appendChild(gaScript);
    }

    if (window.__amardokanActiveGaId !== gaId) {
      window.gtag('js', new Date());
      window.gtag('config', gaId, { send_page_view: true });
      window.__amardokanActiveGaId = gaId;
    }

    if (!document.getElementById(GA_INIT_ID)) {
      const marker = document.createElement('meta');
      marker.id = GA_INIT_ID;
      marker.name = 'google-analytics-id';
      marker.content = gaId;
      document.head.appendChild(marker);
    } else {
      (document.getElementById(GA_INIT_ID) as HTMLMetaElement).content = gaId;
    }
  } else {
    if (window.__amardokanActiveGaId) {
      (window as any)[`ga-disable-${window.__amardokanActiveGaId}`] = true;
    }
    if (gaId) {
      (window as any)[`ga-disable-${gaId}`] = true;
    }
    window.__amardokanActiveGaId = null;
    document.getElementById(GA_SCRIPT_ID)?.remove();
    document.getElementById(GA_INIT_ID)?.remove();
  }

  // --- 2. Facebook Pixel (Meta Pixel) ---
  const fbActive = isFacebookPixelActive(settings);
  const fbId = normalizeTrackingId(settings?.facebookPixelId);

  if (fbActive) {
    if (typeof window.fbq !== 'function') {
      const n: any = function () {
        // eslint-disable-next-line prefer-rest-params
        n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
      };
      if (!window._fbq) window._fbq = n;
      n.push = n;
      n.loaded = true;
      n.version = '2.0';
      n.queue = [];
      window.fbq = n;
    }

    let fbScript = document.getElementById(FB_PIXEL_SCRIPT_ID) as HTMLScriptElement | null;
    if (!fbScript) {
      fbScript = document.createElement('script');
      fbScript.id = FB_PIXEL_SCRIPT_ID;
      fbScript.async = true;
      fbScript.src = 'https://connect.facebook.net/en_US/fbevents.js';
      document.head.appendChild(fbScript);
    }

    if (window.__amardokanActiveFbPixelId !== fbId) {
      window.fbq?.('init', fbId);
      window.fbq?.('track', 'PageView');
      window.__amardokanActiveFbPixelId = fbId;
    }
  } else {
    window.__amardokanActiveFbPixelId = null;
    document.getElementById(FB_PIXEL_SCRIPT_ID)?.remove();
  }
}

export function trackAnalyticsPageView(settings: AnalyticsSettingsLike | null, pagePath: string, pageTitle?: string): void {
  if (typeof window === 'undefined') return;
  if (isGoogleAnalyticsActive(settings) && typeof window.gtag === 'function') {
    window.gtag('event', 'page_view', {
      page_path: pagePath,
      page_title: pageTitle || document.title,
    });
  }
  if (isFacebookPixelActive(settings) && typeof window.fbq === 'function') {
    window.fbq('track', 'PageView');
  }
}

export function trackViewProductEvent(settings: AnalyticsSettingsLike | null, product: Product): void {
  if (typeof window === 'undefined') return;
  if (isGoogleAnalyticsActive(settings) && typeof window.gtag === 'function') {
    window.gtag('event', 'view_item', {
      currency: 'BDT',
      value: product.price,
      items: [
        {
          item_id: product.id,
          item_name: product.name.en,
          item_category: product.categoryName?.en || product.category,
          price: product.price,
        },
      ],
    });
  }
  if (isFacebookPixelActive(settings) && typeof window.fbq === 'function') {
    window.fbq('track', 'ViewContent', {
      content_ids: [product.id],
      content_name: product.name.en,
      content_type: 'product',
      value: product.price,
      currency: 'BDT',
    });
  }
}

export function trackAddToCartEvent(
  settings: AnalyticsSettingsLike | null,
  product: Product,
  quantity: number,
  unitPrice: number
): void {
  if (typeof window === 'undefined') return;
  const value = unitPrice * quantity;
  if (isGoogleAnalyticsActive(settings) && typeof window.gtag === 'function') {
    window.gtag('event', 'add_to_cart', {
      currency: 'BDT',
      value,
      items: [
        {
          item_id: product.id,
          item_name: product.name.en,
          price: unitPrice,
          quantity,
        },
      ],
    });
  }
  if (isFacebookPixelActive(settings) && typeof window.fbq === 'function') {
    window.fbq('track', 'AddToCart', {
      content_ids: [product.id],
      content_name: product.name.en,
      content_type: 'product',
      value,
      currency: 'BDT',
    });
  }
}

export function trackPurchaseEvent(settings: AnalyticsSettingsLike | null, order: Order): void {
  if (typeof window === 'undefined') return;
  if (isGoogleAnalyticsActive(settings) && typeof window.gtag === 'function') {
    window.gtag('event', 'purchase', {
      transaction_id: order.orderNumber,
      value: order.total,
      shipping: order.shippingFee,
      currency: 'BDT',
      items: (order.items || []).map(item => ({
        item_id: item.product.id,
        item_name: item.product.name?.en || '',
        price: item.unitPrice,
        quantity: item.quantity,
      })),
    });
  }
  if (isFacebookPixelActive(settings) && typeof window.fbq === 'function') {
    window.fbq('track', 'Purchase', {
      content_ids: (order.items || []).map(item => item.product.id),
      content_type: 'product',
      value: order.total,
      currency: 'BDT',
    });
  }
}
