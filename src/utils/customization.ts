import {
  CartItemCustomization,
  Language,
  ProductCustomizationConfig,
} from '../types/ecommerce';

export const DEFAULT_CUSTOMIZATION_CONFIG: ProductCustomizationConfig = {
  enabled: false,
  sectionTitleBn: 'আপনার পণ্য কাস্টমাইজ করুন',
  sectionTitleEn: 'Customize Your Product',
  allowMainImage: true,
  mainImageRequired: false,
  mainImageLabelBn: 'প্রধান ছবি আপলোড করুন',
  mainImageLabelEn: 'Upload Main Image',
  allowExtraImages: true,
  extraImagesRequired: false,
  maxExtraImages: 4,
  extraImagesLabelBn: 'আরও ৪টি ছবি আপলোড করুন',
  extraImagesLabelEn: 'Upload Another 4 Images',
  allowTextNote: true,
  textNoteRequired: false,
  textNoteLabelBn: 'আপনার পছন্দের টেক্সট বা নোট লিখুন',
  textNoteLabelEn: 'Please submit any text you want to add',
  textNotePlaceholderBn: 'নাম, তারিখ বা বিশেষ বার্তা লিখুন...',
  textNotePlaceholderEn: 'Write any custom text, name, or instructions...',
};

export function sanitizeCustomizationConfig(raw: any): ProductCustomizationConfig | null {
  if (!raw || typeof raw !== 'object') return null;

  const cleanStr = (v: unknown, fallback: string, maxLen = 180): string => {
    if (typeof v !== 'string') return fallback;
    const trimmed = v.trim();
    return trimmed ? trimmed.slice(0, maxLen) : fallback;
  };

  const parsedMax = Number(raw.maxExtraImages);
  const maxExtraImages = Number.isFinite(parsedMax)
    ? Math.min(10, Math.max(1, Math.round(parsedMax)))
    : DEFAULT_CUSTOMIZATION_CONFIG.maxExtraImages;

  return {
    enabled: Boolean(raw.enabled),
    sectionTitleBn: cleanStr(raw.sectionTitleBn, DEFAULT_CUSTOMIZATION_CONFIG.sectionTitleBn || ''),
    sectionTitleEn: cleanStr(raw.sectionTitleEn, DEFAULT_CUSTOMIZATION_CONFIG.sectionTitleEn || ''),
    allowMainImage: raw.allowMainImage !== false,
    mainImageRequired: Boolean(raw.mainImageRequired),
    mainImageLabelBn: cleanStr(raw.mainImageLabelBn, DEFAULT_CUSTOMIZATION_CONFIG.mainImageLabelBn || ''),
    mainImageLabelEn: cleanStr(raw.mainImageLabelEn, DEFAULT_CUSTOMIZATION_CONFIG.mainImageLabelEn || ''),
    allowExtraImages: raw.allowExtraImages !== false,
    extraImagesRequired: Boolean(raw.extraImagesRequired),
    maxExtraImages,
    extraImagesLabelBn: cleanStr(raw.extraImagesLabelBn, DEFAULT_CUSTOMIZATION_CONFIG.extraImagesLabelBn || ''),
    extraImagesLabelEn: cleanStr(raw.extraImagesLabelEn, DEFAULT_CUSTOMIZATION_CONFIG.extraImagesLabelEn || ''),
    allowTextNote: raw.allowTextNote !== false,
    textNoteRequired: Boolean(raw.textNoteRequired),
    textNoteLabelBn: cleanStr(raw.textNoteLabelBn, DEFAULT_CUSTOMIZATION_CONFIG.textNoteLabelBn || ''),
    textNoteLabelEn: cleanStr(raw.textNoteLabelEn, DEFAULT_CUSTOMIZATION_CONFIG.textNoteLabelEn || ''),
    textNotePlaceholderBn: cleanStr(raw.textNotePlaceholderBn, DEFAULT_CUSTOMIZATION_CONFIG.textNotePlaceholderBn || '', 240),
    textNotePlaceholderEn: cleanStr(raw.textNotePlaceholderEn, DEFAULT_CUSTOMIZATION_CONFIG.textNotePlaceholderEn || '', 240),
  };
}

export function isValidCustomImageUrl(raw: unknown): boolean {
  const val = String(raw || '').trim();
  if (!val) return false;
  const lower = val.toLowerCase();
  if (lower.startsWith('javascript:') || lower.startsWith('vbscript:')) return false;
  if (val.startsWith('/')) return true;
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[a-z0-9+/=\s]+$/i.test(val)) return true;
  try {
    const parsed = new URL(val);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function sanitizeCartItemCustomization(
  raw: any,
  maxExtraImages = 10
): CartItemCustomization | undefined {
  if (!raw || typeof raw !== 'object') return undefined;

  const limit = Math.min(10, Math.max(1, Math.round(Number(maxExtraImages) || 4)));
  const mainImageRaw = typeof raw.mainImage === 'string' ? raw.mainImage.trim() : '';
  const mainImage = mainImageRaw && isValidCustomImageUrl(mainImageRaw) ? mainImageRaw : undefined;

  const rawExtras = Array.isArray(raw.extraImages) ? raw.extraImages : [];
  const seen = new Set<string>();
  const extraImages: string[] = [];
  for (const img of rawExtras) {
    const clean = typeof img === 'string' ? img.trim() : '';
    if (!clean || !isValidCustomImageUrl(clean) || seen.has(clean)) continue;
    seen.add(clean);
    extraImages.push(clean);
    if (extraImages.length >= limit) break;
  }

  const noteTextRaw = typeof raw.noteText === 'string' ? raw.noteText.trim() : '';
  const noteText = noteTextRaw ? noteTextRaw.slice(0, 1000) : undefined;

  if (!mainImage && extraImages.length === 0 && !noteText) {
    return undefined;
  }

  return {
    ...(mainImage ? { mainImage } : {}),
    ...(extraImages.length > 0 ? { extraImages } : {}),
    ...(noteText ? { noteText } : {}),
  };
}

export function isProductCustomizationActive(
  config: ProductCustomizationConfig | null | undefined,
  isCustomizationSystemEnabled = true
): boolean {
  if (!isCustomizationSystemEnabled) return false;
  if (!config || !config.enabled) return false;
  return Boolean(config.allowMainImage || config.allowExtraImages || config.allowTextNote);
}

export function validateRequiredCustomization(params: {
  config?: ProductCustomizationConfig | null;
  customization?: CartItemCustomization;
  isCustomizationSystemEnabled?: boolean;
  lang: Language;
}): { ok: true } | { ok: false; error: string } {
  const { config, customization, isCustomizationSystemEnabled = true, lang } = params;
  if (!isProductCustomizationActive(config, isCustomizationSystemEnabled) || !config) {
    return { ok: true };
  }

  if (config.allowMainImage && config.mainImageRequired && !customization?.mainImage) {
    return {
      ok: false,
      error:
        lang === 'bn'
          ? 'অনুগ্রহ করে প্রধান ছবি আপলোড করুন।'
          : 'Please upload the main customization image.',
    };
  }

  if (
    config.allowExtraImages &&
    config.extraImagesRequired &&
    (!customization?.extraImages || customization.extraImages.length === 0)
  ) {
    return {
      ok: false,
      error:
        lang === 'bn'
          ? 'অনুগ্রহ করে অতিরিক্ত ছবি আপলোড করুন।'
          : 'Please upload at least one additional customization image.',
    };
  }

  if (config.allowTextNote && config.textNoteRequired && !customization?.noteText?.trim()) {
    return {
      ok: false,
      error:
        lang === 'bn'
          ? 'অনুগ্রহ করে আপনার পছন্দের টেক্সট বা নোট লিখুন।'
          : 'Please enter your custom text note.',
    };
  }

  return { ok: true };
}

export function getCustomizationSignature(customization?: CartItemCustomization): string {
  if (!customization) return '';
  const main = customization.mainImage ? customization.mainImage.slice(0, 64) + ':' + customization.mainImage.length : '';
  const extras = Array.isArray(customization.extraImages)
    ? customization.extraImages.map(img => img.slice(0, 32) + ':' + img.length).join(',')
    : '';
  const note = customization.noteText ? customization.noteText.trim() : '';
  if (!main && !extras && !note) return '';
  return `${main}|${extras}|${note}`;
}

export async function compressCustomImageFile(
  file: File,
  maxDimension = 960,
  quality = 0.78
): Promise<string> {
  const readAsDataUrl = (): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
      reader.onerror = () => reject(new Error('Failed to read image file'));
      reader.readAsDataURL(file);
    });

  const dataUrl = await readAsDataUrl();
  if (!dataUrl || typeof document === 'undefined') return dataUrl;

  // Keep small files (< 160KB) or GIFs untouched; compress large raster uploads cleanly
  if (file.type === 'image/gif' || dataUrl.length < 220_000) {
    return dataUrl;
  }

  return new Promise(resolve => {
    let settled = false;
    const objectUrl = typeof URL !== 'undefined' && URL.createObjectURL ? URL.createObjectURL(file) : '';
    const finish = (result: string) => {
      if (settled) return;
      settled = true;
      if (objectUrl && typeof URL !== 'undefined' && URL.revokeObjectURL) {
        URL.revokeObjectURL(objectUrl);
      }
      resolve(result);
    };

    const timer = setTimeout(() => finish(dataUrl), 4000);
    const img = new Image();
    img.onload = () => {
      clearTimeout(timer);
      try {
        let { width, height } = img;
        if (width <= 0 || height <= 0) {
          finish(dataUrl);
          return;
        }
        if (width > maxDimension || height > maxDimension) {
          const ratio = Math.min(maxDimension / width, maxDimension / height);
          width = Math.max(1, Math.round(width * ratio));
          height = Math.max(1, Math.round(height * ratio));
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          finish(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const compressed = canvas.toDataURL('image/jpeg', quality);
        finish(compressed && compressed.length < dataUrl.length ? compressed : dataUrl);
      } catch {
        finish(dataUrl);
      }
    };
    img.onerror = () => {
      clearTimeout(timer);
      finish(dataUrl);
    };
    img.src = objectUrl || dataUrl;
  });
}
