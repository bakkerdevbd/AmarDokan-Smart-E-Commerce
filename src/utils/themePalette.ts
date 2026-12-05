import {
  BreakpointTypography,
  ResponsiveTypographyConfig,
  ThemeConfig,
  ThemeElementColors,
} from '../types/ecommerce';

export const DEFAULT_PRIMARY_COLOR = '#059669';
export const DEFAULT_ACCENT_COLOR = '#d97706';

export const DEFAULT_TYPOGRAPHY: ResponsiveTypographyConfig = {
  desktop: { h1: 24, h2: 20, h3: 16, h4: 15, p: 14 }, // >= 1200px
  tablet: { h1: 22, h2: 18, h3: 15, h4: 14, p: 13 },  // >= 575px
  mobile: { h1: 20, h2: 17, h3: 14, h4: 13, p: 12 },  // < 575px
};

export const DEFAULT_ELEMENT_COLORS: ThemeElementColors = {
  headerHeadingColor: '#0f172a',
  heroHeadingColor: '#ffffff',
  buttonBgColor: '#059669',
  buttonTextColor: '#ffffff',
  productTagBgColor: '#059669',
  productTagTextColor: '#ffffff',
  footerHeadingColor: '#ffffff',
  footerTextColor: '#94a3b8',
};

export const THEME_SHADE_STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950] as const;
export type ThemeShadeStep = (typeof THEME_SHADE_STEPS)[number];

export function normalizeHexColor(input: string, fallback: string): string {
  if (!input || typeof input !== 'string') return fallback;
  const trimmed = input.trim();
  const withHash = trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
  if (/^#[0-9a-fA-F]{6}$/.test(withHash)) {
    return withHash.toLowerCase();
  }
  if (/^#[0-9a-fA-F]{3}$/.test(withHash)) {
    const r = withHash[1];
    const g = withHash[2];
    const b = withHash[3];
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  return fallback;
}

function clampFontSize(val: unknown, fallback: number): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(10, Math.min(72, Math.round(num)));
}

function mergeBreakpoint(
  partial: Partial<BreakpointTypography> | undefined,
  defaults: BreakpointTypography
): BreakpointTypography {
  return {
    h1: clampFontSize(partial?.h1, defaults.h1),
    h2: clampFontSize(partial?.h2, defaults.h2),
    h3: clampFontSize(partial?.h3, defaults.h3),
    h4: clampFontSize(partial?.h4, defaults.h4),
    p: clampFontSize(partial?.p, defaults.p),
  };
}

export function mergeThemeTypography(
  partial?: Partial<ResponsiveTypographyConfig> | null
): ResponsiveTypographyConfig {
  return {
    desktop: mergeBreakpoint(partial?.desktop, DEFAULT_TYPOGRAPHY.desktop),
    tablet: mergeBreakpoint(partial?.tablet, DEFAULT_TYPOGRAPHY.tablet),
    mobile: mergeBreakpoint(partial?.mobile, DEFAULT_TYPOGRAPHY.mobile),
  };
}

export function mergeThemeElementColors(
  partial?: Partial<ThemeElementColors> | null
): ThemeElementColors {
  return {
    headerHeadingColor: normalizeHexColor(
      partial?.headerHeadingColor || '',
      DEFAULT_ELEMENT_COLORS.headerHeadingColor
    ),
    heroHeadingColor: normalizeHexColor(
      partial?.heroHeadingColor || '',
      DEFAULT_ELEMENT_COLORS.heroHeadingColor
    ),
    buttonBgColor: normalizeHexColor(
      partial?.buttonBgColor || '',
      DEFAULT_ELEMENT_COLORS.buttonBgColor
    ),
    buttonTextColor: normalizeHexColor(
      partial?.buttonTextColor || '',
      DEFAULT_ELEMENT_COLORS.buttonTextColor
    ),
    productTagBgColor: normalizeHexColor(
      partial?.productTagBgColor || '',
      DEFAULT_ELEMENT_COLORS.productTagBgColor
    ),
    productTagTextColor: normalizeHexColor(
      partial?.productTagTextColor || '',
      DEFAULT_ELEMENT_COLORS.productTagTextColor
    ),
    footerHeadingColor: normalizeHexColor(
      partial?.footerHeadingColor || '',
      DEFAULT_ELEMENT_COLORS.footerHeadingColor
    ),
    footerTextColor: normalizeHexColor(
      partial?.footerTextColor || '',
      DEFAULT_ELEMENT_COLORS.footerTextColor
    ),
  };
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map(v => v.toString(16).padStart(2, '0'))
      .join('')
  );
}

export function mixHexColors(baseHex: string, targetHex: string, weight: number): string {
  const [r1, g1, b1] = hexToRgb(baseHex);
  const [r2, g2, b2] = hexToRgb(targetHex);
  const w = Math.max(0, Math.min(1, weight));
  return rgbToHex(r1 + (r2 - r1) * w, g1 + (g2 - g1) * w, b1 + (b2 - b1) * w);
}

export function buildThemeColorScale(
  hexInput: string,
  fallback = DEFAULT_PRIMARY_COLOR
): Record<ThemeShadeStep, string> {
  const base = normalizeHexColor(hexInput, fallback);
  return {
    50: mixHexColors(base, '#ffffff', 0.94),
    100: mixHexColors(base, '#ffffff', 0.87),
    200: mixHexColors(base, '#ffffff', 0.74),
    300: mixHexColors(base, '#ffffff', 0.56),
    400: mixHexColors(base, '#ffffff', 0.34),
    500: mixHexColors(base, '#ffffff', 0.14),
    600: base,
    700: mixHexColors(base, '#09090b', 0.18),
    800: mixHexColors(base, '#09090b', 0.36),
    900: mixHexColors(base, '#09090b', 0.54),
    950: mixHexColors(base, '#09090b', 0.72),
  };
}

/**
 * Generates responsive breakpoint CSS (<575px, >=575px, >=1200px) for h1..h4 & p
 * plus element-level color tokens scoped strictly to `.storefront-themed`.
 */
export function buildDynamicThemeCss(config: {
  typography?: Partial<ResponsiveTypographyConfig> | null;
  elementColors?: Partial<ThemeElementColors> | null;
  mode?: ThemeConfig['mode'];
}): string {
  const typo = mergeThemeTypography(config.typography);
  const colors = mergeThemeElementColors(config.elementColors);
  const isDark = config.mode === 'dark';

  // Ensure default dark header text automatically flips to white in dark mode unless admin picked a custom color
  const effectiveHeaderHeading =
    isDark && colors.headerHeadingColor === DEFAULT_ELEMENT_COLORS.headerHeadingColor
      ? '#ffffff'
      : colors.headerHeadingColor;

  const btnHoverBg = mixHexColors(colors.buttonBgColor, '#09090b', 0.16);

  return `
/* Mobile (< 575px) */
.storefront-themed h1 { font-size: ${typo.mobile.h1}px; }
.storefront-themed h2 { font-size: ${typo.mobile.h2}px; }
.storefront-themed h3 { font-size: ${typo.mobile.h3}px; }
.storefront-themed h4 { font-size: ${typo.mobile.h4}px; }
.storefront-themed p { font-size: ${typo.mobile.p}px; }
.storefront-themed h1.storefront-hero-heading { width: 100%; font-size: 24px; line-height: 1.24; }

/* Tablet & Small Desktop (>= 575px) */
@media (min-width: 575px) {
  .storefront-themed h1 { font-size: ${typo.tablet.h1}px; }
  .storefront-themed h2 { font-size: ${typo.tablet.h2}px; }
  .storefront-themed h3 { font-size: ${typo.tablet.h3}px; }
  .storefront-themed h4 { font-size: ${typo.tablet.h4}px; }
  .storefront-themed p { font-size: ${typo.tablet.p}px; }
  .storefront-themed h1.storefront-hero-heading { font-size: 32px; line-height: 1.2; }
}

/* Desktop (>= 1200px) */
@media (min-width: 1200px) {
  .storefront-themed h1 { font-size: ${typo.desktop.h1}px; }
  .storefront-themed h2 { font-size: ${typo.desktop.h2}px; }
  .storefront-themed h3 { font-size: ${typo.desktop.h3}px; }
  .storefront-themed h4 { font-size: ${typo.desktop.h4}px; }
  .storefront-themed p { font-size: ${typo.desktop.p}px; }
  .storefront-themed h1.storefront-hero-heading { width: 650px; max-width: 100%; font-size: 42px; line-height: 1.16; }
}

/* Granular Element & Text Colors */
.storefront-themed .storefront-header-heading { color: ${effectiveHeaderHeading}; }
.storefront-themed .storefront-hero-heading { color: ${colors.heroHeadingColor}; }
.storefront-themed .storefront-btn-primary {
  background-color: ${colors.buttonBgColor};
  color: ${colors.buttonTextColor};
}
.storefront-themed .storefront-btn-primary:hover:not(:disabled) {
  background-color: ${btnHoverBg};
}
.storefront-themed .storefront-product-tag {
  background-color: ${colors.productTagBgColor};
  color: ${colors.productTagTextColor};
}
.storefront-themed footer h4,
.storefront-themed .storefront-footer-heading {
  color: ${colors.footerHeadingColor};
}
.storefront-themed footer p,
.storefront-themed .storefront-footer-text {
  color: ${colors.footerTextColor};
}
`.trim();
}

export function applyThemePaletteToRoot(
  primaryColor: string,
  accentColor: string,
  theme?: Partial<ThemeConfig>
): void {
  if (typeof document === 'undefined') return;
  const rootStyle = document.documentElement.style;

  const normalizedPrimary = normalizeHexColor(primaryColor, DEFAULT_PRIMARY_COLOR);
  const normalizedAccent = normalizeHexColor(accentColor, DEFAULT_ACCENT_COLOR);

  if (normalizedPrimary === DEFAULT_PRIMARY_COLOR) {
    for (const step of THEME_SHADE_STEPS) {
      rootStyle.removeProperty(`--color-emerald-${step}`);
    }
  } else {
    const scale = buildThemeColorScale(normalizedPrimary, DEFAULT_PRIMARY_COLOR);
    for (const step of THEME_SHADE_STEPS) {
      rootStyle.setProperty(`--color-emerald-${step}`, scale[step]);
    }
  }

  if (normalizedAccent === DEFAULT_ACCENT_COLOR) {
    for (const step of THEME_SHADE_STEPS) {
      rootStyle.removeProperty(`--color-amber-${step}`);
    }
  } else {
    const scale = buildThemeColorScale(normalizedAccent, DEFAULT_ACCENT_COLOR);
    for (const step of THEME_SHADE_STEPS) {
      rootStyle.setProperty(`--color-amber-${step}`, scale[step]);
    }
  }

  // Inject dynamic typography & element colors CSS
  const styleId = 'amardokan-dynamic-theme-styles';
  let styleEl = document.getElementById(styleId) as HTMLStyleElement | null;
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = styleId;
    document.head.appendChild(styleEl);
  }
  styleEl.textContent = buildDynamicThemeCss({
    typography: theme?.typography,
    elementColors: theme?.elementColors,
    mode: theme?.mode,
  });
}
