import type { InboxRecord, StickerRecord } from '../db/models';
import type { ContourMaskInput } from './contourPacker';
import type { Point2D } from './sheetGeometry';
import {
  buildCompactContourGrid,
  computeBorderMapping,
  renderWhiteBorderRgba,
} from './stickerContour';

export const DEFAULT_CUTOUT_WHITE_BORDER_MM = 2;

const maskCache = new WeakMap<Blob, Promise<ContourMaskInput>>();
const maskResolvedCache = new WeakMap<Blob, ContourMaskInput>();
const borderedCanvasCache = new Map<string, { blob: Blob; canvas: HTMLCanvasElement }>();
const contourPolyCache = new Map<string, readonly (readonly Point2D[])[]>();

export function resolveStickerSourceBlob(
  inbox: InboxRecord | undefined,
  sticker: StickerRecord | undefined,
): Blob | null {
  if (sticker?.cutoutBlob) return sticker.cutoutBlob;
  if (inbox?.orientedBlob) return inbox.orientedBlob;
  if (inbox?.thumbnailBlob) return inbox.thumbnailBlob;
  if (inbox?.originalBlob) return inbox.originalBlob;
  return null;
}

export function resolveDefaultWhiteBorderMm(
  inbox: InboxRecord | undefined,
  sticker: StickerRecord | undefined,
): number {
  if (sticker?.whiteBorderMm !== undefined) return sticker.whiteBorderMm;
  if (inbox?.whiteBorderMm !== undefined) return inbox.whiteBorderMm;
  if (sticker?.cutoutBlob || inbox?.state === 'cutout_done') {
    return DEFAULT_CUTOUT_WHITE_BORDER_MM;
  }
  return 0;
}

export function getCachedContourMaskSync(blob: Blob | null | undefined): ContourMaskInput | undefined {
  if (!blob) return undefined;
  return maskResolvedCache.get(blob);
}

export async function extractContourMaskFromBlob(
  blob: Blob,
  maxEdge: number = 140,
): Promise<ContourMaskInput> {
  const cachedSync = maskResolvedCache.get(blob);
  if (cachedSync) return cachedSync;

  const existing = maskCache.get(blob);
  if (existing) return existing;

  const promise = (async (): Promise<ContourMaskInput> => {
    if (typeof createImageBitmap === 'undefined') {
      return { width: 1, height: 1, alpha: new Uint8Array([255]), isTransparent: false };
    }
    const bitmap = await createImageBitmap(blob, { imageOrientation: 'from-image' });
    try {
      const scale = Math.min(1, maxEdge / Math.max(1, bitmap.width, bitmap.height));
      const w = Math.max(8, Math.round(bitmap.width * scale));
      const h = Math.max(8, Math.round(bitmap.height * scale));

      let ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null = null;
      if (typeof OffscreenCanvas !== 'undefined') {
        const oc = new OffscreenCanvas(w, h);
        ctx = oc.getContext('2d');
      } else if (typeof document !== 'undefined') {
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        ctx = canvas.getContext('2d');
      }
      if (!ctx) {
        return { width: 1, height: 1, alpha: new Uint8Array([255]), isTransparent: false };
      }

      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(bitmap, 0, 0, w, h);
      const imageData = ctx.getImageData(0, 0, w, h);
      const rgba = imageData.data;
      const alpha = new Uint8Array(w * h);
      let opaqueCount = 0;
      for (let i = 0; i < w * h; i += 1) {
        const a = rgba[i * 4 + 3];
        alpha[i] = a;
        if (a >= 96) opaqueCount += 1;
      }
      const result: ContourMaskInput = {
        width: w,
        height: h,
        alpha,
        isTransparent: opaqueCount < w * h * 0.94,
      };
      maskResolvedCache.set(blob, result);
      return result;
    } finally {
      bitmap.close();
    }
  })();

  maskCache.set(blob, promise);
  return promise;
}

/**
 * Returns normalized [0..1] outer contour polygons for scissor-friendly cut guides,
 * accounting for whiteBorderMm padding around the artwork.
 */
export function getContourPolygonsCached(
  keyId: string,
  contourMask: ContourMaskInput | undefined,
  widthMm: number,
  heightMm: number,
  whiteBorderMm: number,
): readonly (readonly Point2D[])[] {
  const key = `${keyId}:${widthMm.toFixed(1)}x${heightMm.toFixed(1)}:b${whiteBorderMm.toFixed(1)}:${contourMask?.width ?? 0}x${contourMask?.height ?? 0}:${contourMask?.isTransparent ? 1 : 0}`;
  const cached = contourPolyCache.get(key);
  if (cached) return cached;

  if (!contourMask || contourMask.isTransparent === false) {
    const rectPoly: readonly Point2D[] = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 1, y: 1 },
      { x: 0, y: 1 },
    ];
    const res = [rectPoly];
    contourPolyCache.set(key, res);
    return res;
  }

  const targetW = Math.min(96, Math.max(24, Math.round(widthMm * 1.5)));
  const targetH = Math.min(96, Math.max(24, Math.round(heightMm * 1.5)));
  const mapping = computeBorderMapping(widthMm, heightMm, whiteBorderMm, targetW, targetH);
  const gridBorderPx =
    mapping.whiteBorderMm > 0.05
      ? (mapping.whiteBorderMm / Math.max(1, widthMm)) * targetW
      : 0;

  const built = buildCompactContourGrid(
    contourMask.alpha,
    contourMask.width,
    contourMask.height,
    targetW,
    targetH,
    gridBorderPx,
  );

  if (contourPolyCache.size > 300) {
    contourPolyCache.clear();
  }
  contourPolyCache.set(key, built.polygons);
  return built.polygons;
}

/**
 * Builds & caches an HTMLCanvasElement with smooth distance-transform white border
 * for fast main-thread SheetCanvas & Cutout preview drawing.
 */
export function getBorderedStickerCanvas(
  cacheKey: string,
  blob: Blob,
  img: HTMLImageElement,
  widthMm: number,
  heightMm: number,
  whiteBorderMm: number,
): HTMLCanvasElement | null {
  if (whiteBorderMm <= 0.05 || typeof document === 'undefined') {
    return null;
  }
  if (!img.complete || img.naturalWidth <= 0 || img.naturalHeight <= 0) {
    return null;
  }

  const fullKey = `${cacheKey}:b${whiteBorderMm.toFixed(1)}:${widthMm.toFixed(0)}x${heightMm.toFixed(0)}`;
  const existing = borderedCanvasCache.get(fullKey);
  if (existing && existing.blob === blob) {
    return existing.canvas;
  }

  // Cap preview rasterization edge to 420px for smooth responsiveness
  const maxSrcEdge = 360;
  const scale = Math.min(1, maxSrcEdge / Math.max(img.naturalWidth, img.naturalHeight));
  const srcW = Math.max(8, Math.round(img.naturalWidth * scale));
  const srcH = Math.max(8, Math.round(img.naturalHeight * scale));

  const tmp = document.createElement('canvas');
  tmp.width = srcW;
  tmp.height = srcH;
  const tmpCtx = tmp.getContext('2d');
  if (!tmpCtx) return null;
  tmpCtx.clearRect(0, 0, srcW, srcH);
  tmpCtx.drawImage(img, 0, 0, srcW, srcH);
  const srcData = tmpCtx.getImageData(0, 0, srcW, srcH);

  const mapping = computeBorderMapping(widthMm, heightMm, whiteBorderMm, srcW, srcH);
  const bordered = renderWhiteBorderRgba(srcData.data, srcW, srcH, mapping.borderPx);

  const outCanvas = document.createElement('canvas');
  outCanvas.width = bordered.width;
  outCanvas.height = bordered.height;
  const outCtx = outCanvas.getContext('2d');
  if (!outCtx) return null;
  const outImgData = new ImageData(
    new Uint8ClampedArray(bordered.rgba),
    bordered.width,
    bordered.height,
  );
  outCtx.putImageData(outImgData, 0, 0);

  if (borderedCanvasCache.size > 160) {
    borderedCanvasCache.clear();
  }
  borderedCanvasCache.set(fullKey, { blob, canvas: outCanvas });
  return outCanvas;
}

export function invalidateStickerRenderCaches(): void {
  borderedCanvasCache.clear();
  contourPolyCache.clear();
}

