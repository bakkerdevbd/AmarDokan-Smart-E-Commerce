import { Banner } from '../types/ecommerce';

export type BannerLinkAction =
  | { kind: 'hash'; hashId: string }
  | { kind: 'category'; categoryId: string }
  | { kind: 'external'; url: string }
  | { kind: 'internal'; path: string };

/**
 * Sorts banners ascending by `position` then `id`.
 */
export function sortBannersByPosition<T extends { position?: number | null; id?: number | null }>(
  list: T[]
): T[] {
  return [...list].sort((a, b) => {
    const posDiff = Number(a.position ?? 999) - Number(b.position ?? 999);
    if (posDiff !== 0) return posDiff;
    return Number(a.id ?? 0) - Number(b.id ?? 0);
  });
}

/**
 * Returns true when a banner should render as a pure image-only slide
 * (explicit `imageOnly` flag OR an image banner with all text fields blank).
 */
export function isImageOnlyBanner(
  banner?: Partial<Banner> | null
): boolean {
  if (!banner) return false;
  if (banner.imageOnly === true) return true;

  const hasImage = Boolean(String(banner.imageUrl || '').trim());
  if (!hasImage) return false;

  const hasText = [
    banner.titleBn,
    banner.titleEn,
    banner.subtitleBn,
    banner.subtitleEn,
    banner.badgeBn,
    banner.badgeEn,
  ].some(val => String(val || '').trim().length > 0);

  return !hasText;
}

/**
 * Validates banner image URLs (allows http(s), relative `/...`, or `data:image/...`).
 */
export function isValidBannerImageUrl(rawUrl?: string | null): boolean {
  const value = String(rawUrl || '').trim();
  if (!value) return false;
  if (value.startsWith('/')) return true;
  if (/^data:image\/(png|jpeg|jpg|webp|gif|avif|svg\+xml);base64,/i.test(value)) {
    return value.length <= 8_000_000;
  }
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Resolves a banner click link safely, rejecting `javascript:` or unsafe schemes.
 */
export function resolveBannerLinkAction(rawLink?: string | null): BannerLinkAction | null {
  const value = String(rawLink || '').trim();
  if (!value) return null;

  if (value.startsWith('#')) {
    const hashId = value.slice(1).trim();
    return hashId ? { kind: 'hash', hashId } : null;
  }

  if (value.startsWith('category:')) {
    const categoryId = value.slice('category:'.length).trim();
    return categoryId ? { kind: 'category', categoryId } : null;
  }

  if (value.startsWith('/')) {
    return { kind: 'internal', path: value };
  }

  try {
    const parsed = new URL(value);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return { kind: 'external', url: parsed.toString() };
    }
  } catch {
    return null;
  }

  return null;
}

/**
 * Sanitizes create/update payloads for `/api/banners`.
 */
export function sanitizeBannerPayload(
  input: Record<string, any>,
  mode: 'create' | 'update'
): { ok: true; data: Record<string, any> } | { ok: false; error: string } {
  const data: Record<string, any> = {};

  const imageOnlyProvided = input.imageOnly !== undefined;
  const imageOnly = imageOnlyProvided ? Boolean(input.imageOnly) : undefined;

  if (mode === 'create' || input.imageUrl !== undefined) {
    const imageUrl = String(input.imageUrl || '').trim();
    if (!isValidBannerImageUrl(imageUrl)) {
      return {
        ok: false,
        error: 'Valid banner image URL (https://, /path, or uploaded image) is required.',
      };
    }
    data.imageUrl = imageUrl;
  }

  if (imageOnly !== undefined) {
    data.imageOnly = imageOnly;
  }

  if (mode === 'create' || input.titleBn !== undefined) {
    data.titleBn = String(input.titleBn ?? '').trim();
  }
  if (mode === 'create' || input.titleEn !== undefined) {
    data.titleEn = String(input.titleEn ?? '').trim();
  }

  if (mode === 'create') {
    const isImgOnly = Boolean(data.imageOnly);
    if (!isImgOnly && !data.titleBn && !data.titleEn) {
      return {
        ok: false,
        error: 'Banner title is required unless Image-Only mode is enabled.',
      };
    }
  }

  if (input.subtitleBn !== undefined) {
    data.subtitleBn = String(input.subtitleBn || '').trim() || null;
  }
  if (input.subtitleEn !== undefined) {
    data.subtitleEn = String(input.subtitleEn || '').trim() || null;
  }
  if (input.badgeBn !== undefined) {
    data.badgeBn = String(input.badgeBn || '').trim() || null;
  }
  if (input.badgeEn !== undefined) {
    data.badgeEn = String(input.badgeEn || '').trim() || null;
  }
  if (input.linkUrl !== undefined) {
    const rawLink = String(input.linkUrl || '').trim();
    if (!rawLink) {
      data.linkUrl = '';
    } else if (resolveBannerLinkAction(rawLink)) {
      data.linkUrl = rawLink;
    } else {
      return {
        ok: false,
        error: 'Invalid banner link URL.',
      };
    }
  }
  if (input.buttonTextBn !== undefined) {
    data.buttonTextBn = String(input.buttonTextBn || '').trim() || null;
  }
  if (input.buttonTextEn !== undefined) {
    data.buttonTextEn = String(input.buttonTextEn || '').trim() || null;
  }
  if (input.isActive !== undefined) {
    data.isActive = Boolean(input.isActive);
  }
  if (input.position !== undefined) {
    const parsedPos = Number(input.position);
    if (Number.isFinite(parsedPos)) {
      data.position = Math.max(0, Math.round(parsedPos));
    }
  }

  return { ok: true, data };
}
