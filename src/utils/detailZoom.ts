import { StoreSettings } from '../types/ecommerce';

export interface RectLike {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface MagnifierCoordinates {
  pointerXPct: number;
  pointerYPct: number;
  lensLeftPct: number;
  lensTopPct: number;
  lensWidthPct: number;
  lensHeightPct: number;
  bgPosXPct: number;
  bgPosYPct: number;
  bgSizePct: number;
}

export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

/**
 * Calculates clamped reticle lens position and corresponding magnified background
 * position percentages for a product detail image hover magnifier.
 */
export function calculateMagnifierPosition(params: {
  clientX: number;
  clientY: number;
  rect: RectLike;
  zoomFactor?: number;
}): MagnifierCoordinates {
  const zoomFactor = clampNumber(params.zoomFactor ?? 2.4, 1.5, 4);
  const width = Math.max(1, params.rect.width);
  const height = Math.max(1, params.rect.height);

  const relX = clampNumber((params.clientX - params.rect.left) / width, 0, 1);
  const relY = clampNumber((params.clientY - params.rect.top) / height, 0, 1);

  const lensRatio = clampNumber(1 / zoomFactor, 0.2, 0.65);
  const lensWidthPct = Number((lensRatio * 100).toFixed(2));
  const lensHeightPct = Number((lensRatio * 100).toFixed(2));
  const halfLens = lensRatio / 2;

  const centerRelX = clampNumber(relX, halfLens, 1 - halfLens);
  const centerRelY = clampNumber(relY, halfLens, 1 - halfLens);

  const lensLeftPct = Number(((centerRelX - halfLens) * 100).toFixed(2));
  const lensTopPct = Number(((centerRelY - halfLens) * 100).toFixed(2));

  // Normalize position across the movable lens span (0..100%) for exact edge-to-edge alignment
  const movableSpan = Math.max(0.0001, 1 - lensRatio);
  const bgPosXPct = Number((((centerRelX - halfLens) / movableSpan) * 100).toFixed(2));
  const bgPosYPct = Number((((centerRelY - halfLens) / movableSpan) * 100).toFixed(2));

  return {
    pointerXPct: Number((relX * 100).toFixed(2)),
    pointerYPct: Number((relY * 100).toFixed(2)),
    lensLeftPct,
    lensTopPct,
    lensWidthPct,
    lensHeightPct,
    bgPosXPct,
    bgPosYPct,
    bgSizePct: Number((zoomFactor * 100).toFixed(2)),
  };
}

export function clampPopupZoomScale(scale: number, min = 1, max = 3): number {
  const clamped = clampNumber(scale, min, max);
  return Number(clamped.toFixed(2));
}

export function stepPopupZoom(currentScale: number, delta: number, min = 1, max = 3): number {
  return clampPopupZoomScale(currentScale + delta, min, max);
}

export function clampPanOffset(params: {
  x: number;
  y: number;
  scale: number;
  containerWidth: number;
  containerHeight: number;
}): { x: number; y: number } {
  const scale = clampPopupZoomScale(params.scale);
  if (scale <= 1) {
    return { x: 0, y: 0 };
  }
  const maxOffsetX = Math.max(0, ((scale - 1) * Math.max(0, params.containerWidth)) / 2);
  const maxOffsetY = Math.max(0, ((scale - 1) * Math.max(0, params.containerHeight)) / 2);

  return {
    x: Number(clampNumber(params.x, -maxOffsetX, maxOffsetX).toFixed(1)),
    y: Number(clampNumber(params.y, -maxOffsetY, maxOffsetY).toFixed(1)),
  };
}

export function shouldEnableProductZoom(storeSettings: Pick<StoreSettings, 'isProductZoomEnabled'> | null | undefined): boolean {
  return storeSettings?.isProductZoomEnabled !== false;
}
