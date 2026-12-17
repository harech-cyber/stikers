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

  const needsSigmoid = isFloat && (minVal < -0.15 || maxVal > 1.15);
  const needsMinMax = isFloat && !needsSigmoid && (minVal < -0.01 || maxVal > 1.01);
  const span = Math.max(1e-6, maxVal - minVal);

  for (let i = 0; i < totalPixels; i += 1) {
    const raw = data[i * channels + channelIndex];
    if (isFloat) {
      let norm: number;
      if (needsSigmoid) {
        norm = 1 / (1 + Math.exp(-Math.max(-20, Math.min(20, raw))));
      } else if (needsMinMax) {
        norm = (raw - minVal) / span;
      } else {
        norm = raw;
      }
      out[i] = Math.max(0, Math.min(255, Math.round(norm * 255)));
    } else {
      out[i] = Math.max(0, Math.min(255, Math.round(raw)));
    }
  }

  return out;
}

/**
 * Checks whether an RGBA image already carries meaningful transparency
 * (e.g. an already-cutout PNG sticker).
 */
export function detectHasTransparency(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
): boolean {
  const total = width * height;
  if (total <= 0 || rgba.length < total * 4) return false;
  const step = Math.max(1, Math.floor(total / 8000));
  let sampled = 0;
  let transparent = 0;
  let edgeSampled = 0;
  let edgeTransparent = 0;

  for (let i = 0; i < total; i += step) {
    const a = rgba[i * 4 + 3];
    sampled += 1;
    if (a < 32) transparent += 1;
  }

  for (let x = 0; x < width; x += Math.max(1, Math.floor(width / 80))) {
    edgeSampled += 2;
    if (rgba[x * 4 + 3] < 32) edgeTransparent += 1;
    if (rgba[((height - 1) * width + x) * 4 + 3] < 32) edgeTransparent += 1;
  }

  const transparentRatio = transparent / Math.max(1, sampled);
  const edgeRatio = edgeTransparent / Math.max(1, edgeSampled);
  return transparentRatio >= 0.04 && edgeRatio >= 0.25;
}

/**
 * Post-processes an AI cutout alpha mask for crisp sticker printing:
 * 1) Suppresses faint cloudy background haze (<= 22 -> 0) and solidifies interior (>= 226 -> 255)
 * 2) Removes small disconnected floating background dust speckles
 * 3) Decontaminates semi-transparent edge RGB pixels against background halo color bleed
 */
export function polishStickerAlphaMask(
  alpha: Uint8Array,
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
): { readonly alpha: Uint8Array; readonly rgba: Uint8ClampedArray } {
  const total = width * height;
  if (total <= 0 || alpha.length < total || rgba.length < total * 4) {
    return { alpha, rgba };
  }

  const cleaned = new Uint8Array(total);
  for (let i = 0; i < total; i += 1) {
    const a = alpha[i];
    if (a <= 22) {
      cleaned[i] = 0;
    } else if (a >= 226) {
      cleaned[i] = 255;
    } else {
      // Smooth contrast boost between 23..225
      const t = (a - 22) / (226 - 22);
      const s = t * t * (3 - 2 * t);
      cleaned[i] = Math.round(s * 255);
    }
  }

  // Fast connected-component despeckle to eliminate tiny isolated islands that spoil die-cut borders
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  const components: Array<{ pixels: Int32Array; size: number }> = [];
  let maxCompSize = 0;

  for (let i = 0; i < total; i += 1) {
    if (visited[i] || cleaned[i] < 48) continue;
    let head = 0;
    let tail = 0;
    queue[tail++] = i;
    visited[i] = 1;

    while (head < tail) {
      const idx = queue[head++];
      const x = idx % width;
      const y = (idx - x) / width;

      if (x > 0) {
        const n = idx - 1;
        if (!visited[n] && cleaned[n] >= 48) {
          visited[n] = 1;
          queue[tail++] = n;
        }
      }
      if (x + 1 < width) {
        const n = idx + 1;
        if (!visited[n] && cleaned[n] >= 48) {
          visited[n] = 1;
          queue[tail++] = n;
        }
      }
      if (y > 0) {
        const n = idx - width;
        if (!visited[n] && cleaned[n] >= 48) {
          visited[n] = 1;
          queue[tail++] = n;
        }
      }
      if (y + 1 < height) {
        const n = idx + width;
        if (!visited[n] && cleaned[n] >= 48) {
          visited[n] = 1;
          queue[tail++] = n;
        }
      }
    }

    if (tail > maxCompSize) maxCompSize = tail;
    components.push({ pixels: queue.slice(0, tail), size: tail });
  }

  const minKeepSize = Math.max(16, Math.min(maxCompSize * 0.015, total * 0.0012));
  for (const comp of components) {
    if (comp.size < minKeepSize && comp.size < maxCompSize * 0.15) {
      for (let k = 0; k < comp.size; k += 1) {
        cleaned[comp.pixels[k]] = 0;
      }
    }
  }

  // Apply cleaned alpha + light 2px ring defringe on semi-transparent boundary pixels
  const outRgba = applyAlphaMaskToRgba(rgba, cleaned);
  for (let y = 0; y < height; y += 1) {
    const rowOff = y * width;
    for (let x = 0; x < width; x += 1) {
      const idx = rowOff + x;
      const a = outRgba[idx * 4 + 3];
      if (a <= 4 || a >= 232) continue;

      let sumR = 0;
      let sumG = 0;
      let sumB = 0;
      let wSum = 0;
      const y0 = Math.max(0, y - 2);
      const y1 = Math.min(height - 1, y + 2);
      const x0 = Math.max(0, x - 2);
      const x1 = Math.min(width - 1, x + 2);

      for (let ky = y0; ky <= y1; ky += 1) {
        const kRow = ky * width;
        for (let kx = x0; kx <= x1; kx += 1) {
          const kIdx = kRow + kx;
          if (cleaned[kIdx] < 236) continue;
          const p4 = kIdx * 4;
          const w = 1 / Math.max(1, Math.hypot(kx - x, ky - y));
          sumR += rgba[p4] * w;
          sumG += rgba[p4 + 1] * w;
          sumB += rgba[p4 + 2] * w;
          wSum += w;
        }
      }

      if (wSum > 0) {
        const p4 = idx * 4;
        const blend = 0.72;
        outRgba[p4] = Math.round(outRgba[p4] * (1 - blend) + (sumR / wSum) * blend);
        outRgba[p4 + 1] = Math.round(outRgba[p4 + 1] * (1 - blend) + (sumG / wSum) * blend);
        outRgba[p4 + 2] = Math.round(outRgba[p4 + 2] * (1 - blend) + (sumB / wSum) * blend);
      }
    }
  }

  return { alpha: cleaned, rgba: outRgba };
}

/**
 * Fast border-connected solid/uniform background remover (< 60ms) for drawings, logos,
 * product shots on paper/white, and digital illustrations.
 * When `requireCleanBorder` is true, returns null if the image border has textured/photo scenery.
 */
export function removeUniformBackgroundFast(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  options?: {
    readonly requireCleanBorder?: boolean;
    readonly tolerance?: number;
  },
): { readonly alpha: Uint8Array; readonly rgba: Uint8ClampedArray } | null {
  const total = width * height;
  if (total <= 4 || rgba.length < total * 4) return null;

  const borderR: number[] = [];
  const borderG: number[] = [];
  const borderB: number[] = [];
  const stepX = Math.max(1, Math.floor(width / 64));
  const stepY = Math.max(1, Math.floor(height / 64));

  const pushSample = (x: number, y: number) => {
    const p4 = (y * width + x) * 4;
    if (rgba[p4 + 3] < 200) return;
    borderR.push(rgba[p4]);
    borderG.push(rgba[p4 + 1]);
    borderB.push(rgba[p4 + 2]);
  };

  for (let x = 0; x < width; x += stepX) {
    pushSample(x, 0);
    pushSample(x, height - 1);
  }
  for (let y = 0; y < height; y += stepY) {
    pushSample(0, y);
    pushSample(width - 1, y);
  }

  if (borderR.length < 16) return null;

  const medianOf = (arr: number[]) => {
    const sorted = [...arr].sort((a, b) => a - b);
    return sorted[Math.floor(sorted.length / 2)];
  };
  const bgR = medianOf(borderR);
  const bgG = medianOf(borderG);
  const bgB = medianOf(borderB);

  let matchBorder = 0;
  for (let i = 0; i < borderR.length; i += 1) {
    const d = Math.hypot(borderR[i] - bgR, borderG[i] - bgG, borderB[i] - bgB);
    if (d <= 26) matchBorder += 1;
  }
  const borderUniformity = matchBorder / borderR.length;
  if (options?.requireCleanBorder && borderUniformity < 0.92) {
    return null;
  }

  const hardTol = options?.tolerance ?? (options?.requireCleanBorder ? 32 : 44);
  const softTol = hardTol + 24;

  const alpha = new Uint8Array(total).fill(255);
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const trySeed = (idx: number) => {
    if (visited[idx]) return;
    visited[idx] = 1;
    const p4 = idx * 4;
    if (rgba[p4 + 3] < 24) {
      alpha[idx] = 0;
      queue[tail++] = idx;
      return;
    }
    const d = Math.hypot(rgba[p4] - bgR, rgba[p4 + 1] - bgG, rgba[p4 + 2] - bgB);
    if (d <= hardTol) {
      alpha[idx] = 0;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < width; x += 1) {
    trySeed(x);
    trySeed((height - 1) * width + x);
  }
  for (let y = 1; y < height - 1; y += 1) {
    trySeed(y * width);
    trySeed(y * width + (width - 1));
  }

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % width;
    const y = (idx - x) / width;

    const neighbors = [
      x > 0 ? idx - 1 : -1,
      x + 1 < width ? idx + 1 : -1,
      y > 0 ? idx - width : -1,
      y + 1 < height ? idx + width : -1,
    ];

    for (const n of neighbors) {
      if (n < 0 || visited[n]) continue;
      visited[n] = 1;
      const p4 = n * 4;
      if (rgba[p4 + 3] < 24) {
        alpha[n] = 0;
        queue[tail++] = n;
        continue;
      }
      const d = Math.hypot(rgba[p4] - bgR, rgba[p4 + 1] - bgG, rgba[p4 + 2] - bgB);
      if (d <= hardTol) {
        alpha[n] = 0;
        queue[tail++] = n;
      } else if (d < softTol) {
        const ramp = (d - hardTol) / (softTol - hardTol);
        alpha[n] = Math.max(0, Math.min(255, Math.round(ramp * ramp * 255)));
      }
    }
  }

  // Require meaningful foreground remaining (>= 4% and <= 96% opaque)
  let fgCount = 0;
  for (let i = 0; i < total; i += 1) {
    if (alpha[i] >= 128) fgCount += 1;
  }
  const fgRatio = fgCount / total;
  if (fgRatio < 0.03 || fgRatio > 0.97) {
    return null;
  }

  const polished = polishStickerAlphaMask(alpha, rgba, width, height);
  return polished;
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
