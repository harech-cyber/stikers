export const TRANSFORMERS_CDN_URL =
  'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.3.3';
export const TRANSFORMERS_WASM_PATHS =
  'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.3.3/dist/';
export const TRANSFORMERS_MODEL_ID = 'briaai/RMBG-1.4';

export const IMGLY_CDN_URL = 'https://esm.sh/@imgly/background-removal@1.5.5';
export const IMGLY_PUBLIC_PATH =
  'https://staticimgly.com/@imgly/background-removal-data/1.5.5/dist/';
export const IMGLY_MODEL_ID = 'isnet_fp16' as const;
export const IMGLY_DEVICE = 'cpu' as const;

export interface CutoutWorkerConfig {
  readonly allowLocalModels: false;
  readonly useBrowserCache: true;
  readonly wasmPaths: string;
  readonly numThreads: number;
  readonly device: 'webgpu' | 'wasm';
  readonly dtype?: 'q8';
}

export function resolveCutoutWorkerConfig(opts: {
  readonly crossOriginIsolated: boolean;
  readonly hardwareConcurrency?: number;
  readonly isPhone: boolean;
  readonly webGpuVerified: boolean;
}): CutoutWorkerConfig {
  const threads = opts.crossOriginIsolated
    ? Math.max(1, Math.floor(opts.hardwareConcurrency || 4))
    : 1;

  return {
    allowLocalModels: false,
    useBrowserCache: true,
    wasmPaths: TRANSFORMERS_WASM_PATHS,
    numThreads: threads,
    device: opts.webGpuVerified ? 'webgpu' : 'wasm',
    ...(opts.isPhone ? { dtype: 'q8' as const } : {}),
  };
}

export function detectIsPhoneClient(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const mobileUa = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua);
  const narrowScreen =
    typeof window !== 'undefined' && typeof window.innerWidth === 'number'
      ? window.innerWidth < 768
      : false;
  return mobileUa || narrowScreen;
}

/**
 * Smoothly upscales (or resizes) a single-channel 0..255 alpha mask
 * from (srcW, srcH) to exact target resolution (dstW, dstH) via bilinear sampling.
 */
export function upscaleAlphaMaskBilinear(
  alpha: Uint8Array,
  srcW: number,
  srcH: number,
  dstW: number,
  dstH: number,
): Uint8Array {
  if (srcW <= 0 || srcH <= 0 || dstW <= 0 || dstH <= 0) {
    throw new Error('Mask dimensions must be positive');
  }
  if (alpha.length < srcW * srcH) {
    throw new Error('Source alpha buffer is smaller than srcW * srcH');
  }

  if (srcW === dstW && srcH === dstH) {
    return new Uint8Array(alpha.subarray(0, dstW * dstH));
  }

  const out = new Uint8Array(dstW * dstH);
  const scaleX = srcW / dstW;
  const scaleY = srcH / dstH;

  for (let y = 0; y < dstH; y += 1) {
    const sy = Math.max(0, Math.min(srcH - 1, (y + 0.5) * scaleY - 0.5));
    const y0 = Math.floor(sy);
    const y1 = Math.min(srcH - 1, y0 + 1);
    const fy = sy - y0;
    const row0 = y0 * srcW;
    const row1 = y1 * srcW;
    const dstRow = y * dstW;

    for (let x = 0; x < dstW; x += 1) {
      const sx = Math.max(0, Math.min(srcW - 1, (x + 0.5) * scaleX - 0.5));
      const x0 = Math.floor(sx);
      const x1 = Math.min(srcW - 1, x0 + 1);
      const fx = sx - x0;

      const v00 = alpha[row0 + x0];
      const v10 = alpha[row0 + x1];
      const v01 = alpha[row1 + x0];
      const v11 = alpha[row1 + x1];

      const top = v00 + (v10 - v00) * fx;
      const bottom = v01 + (v11 - v01) * fx;
      out[dstRow + x] = Math.max(0, Math.min(255, Math.round(top + (bottom - top) * fy)));
    }
  }

  return out;
}

/**
 * Applies a full-resolution 0..255 alpha mask onto an original RGBA buffer
 * without altering RGB pixel values or mirroring coordinates.
 */
export function applyAlphaMaskToRgba(
  origRgba: Uint8ClampedArray,
  alphaMask: Uint8Array,
): Uint8ClampedArray {
  const pixelCount = alphaMask.length;
  if (origRgba.length < pixelCount * 4) {
    throw new Error('RGBA buffer length does not match alpha mask length');
  }

  const out = new Uint8ClampedArray(pixelCount * 4);
  for (let i = 0; i < pixelCount; i += 1) {
    const offset = i * 4;
    out[offset] = origRgba[offset];
    out[offset + 1] = origRgba[offset + 1];
    out[offset + 2] = origRgba[offset + 2];
    const origAlpha = origRgba[offset + 3];
    out[offset + 3] = origAlpha === 255 ? alphaMask[i] : Math.round((origAlpha * alphaMask[i]) / 255);
  }
  return out;
}

/**
 * Extracts single-channel 0..255 alpha values from a 1-, 3-, or 4-channel output buffer.
 */
export function extractAlphaFromModelData(
  data: Float32Array | Uint8Array | Uint8ClampedArray,
  width: number,
  height: number,
  channels: number,
): Uint8Array {
  const totalPixels = width * height;
  if (totalPixels <= 0 || channels <= 0 || data.length < totalPixels * channels) {
    throw new Error('Invalid model output buffer shape');
  }

  const isFloat = data instanceof Float32Array;
  const out = new Uint8Array(totalPixels);

  let minVal = Infinity;
  let maxVal = -Infinity;
  const channelIndex = channels >= 4 ? 3 : 0;

  if (isFloat) {
    for (let i = 0; i < totalPixels; i += 1) {
      const v = data[i * channels + channelIndex];
      if (v < minVal) minVal = v;
      if (v > maxVal) maxVal = v;
    }
  }

  const needsMinMax = isFloat && (minVal < -0.01 || maxVal > 1.01);
  const span = Math.max(1e-6, maxVal - minVal);

  for (let i = 0; i < totalPixels; i += 1) {
    const raw = data[i * channels + channelIndex];
    if (isFloat) {
      const norm = needsMinMax ? (raw - minVal) / span : raw;
      out[i] = Math.max(0, Math.min(255, Math.round(norm * 255)));
    } else {
      out[i] = Math.max(0, Math.min(255, Math.round(raw)));
    }
  }

  return out;
}

export interface FileProgressEntry {
  readonly loaded: number;
  readonly total: number;
}

/**
 * Aggregates multi-file model download byte counters into a smooth 0..100 percentage.
 */
export function aggregateFileDownloadProgress(
  entries: Record<string, FileProgressEntry>,
): number {
  let loadedSum = 0;
  let totalSum = 0;

  for (const key of Object.keys(entries)) {
    const entry = entries[key];
    if (!entry || entry.total <= 0) continue;
    loadedSum += Math.min(entry.loaded, entry.total);
    totalSum += entry.total;
  }

  if (totalSum <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((loadedSum / totalSum) * 100)));
}
