import assert from 'node:assert/strict';
import test from 'node:test';
import {
  IMGLY_DEVICE,
  IMGLY_MODEL_ID,
  IMGLY_PUBLIC_PATH,
  TRANSFORMERS_WASM_PATHS,
  aggregateFileDownloadProgress,
  applyAlphaMaskToRgba,
  detectHasTransparency,
  extractAlphaFromModelData,
  extractForegroundSalientFast,
  polishStickerAlphaMask,
  removeUniformBackgroundFast,
  resolveCutoutWorkerConfig,
  upscaleAlphaMaskBilinear,
} from './cutoutMask';

test('upscaleAlphaMaskBilinear upscales mask to exact target dimensions without clipping', () => {
  const src = new Uint8Array([
    0, 255,
    255, 0,
  ]);
  const upscaled = upscaleAlphaMaskBilinear(src, 2, 2, 4, 4);
  assert.equal(upscaled.length, 16);
  // Top-left pixel stays near 0, top-right near 255, bottom-left near 255, bottom-right near 0
  assert.equal(upscaled[0], 0);
  assert.equal(upscaled[3], 255);
  assert.equal(upscaled[12], 255);
  assert.equal(upscaled[15], 0);
  // Middle interpolated values should be strictly between 0 and 255
  assert.ok(upscaled[5] > 0 && upscaled[5] < 255);
});

test('upscaleAlphaMaskBilinear returns exact copy when dimensions already match', () => {
  const src = new Uint8Array([10, 20, 30, 40]);
  const out = upscaleAlphaMaskBilinear(src, 2, 2, 2, 2);
  assert.deepEqual(Array.from(out), [10, 20, 30, 40]);
  out[0] = 99;
  assert.equal(src[0], 10);
});

test('applyAlphaMaskToRgba preserves original RGB pixels and applies mask alpha', () => {
  const orig = new Uint8ClampedArray([
    120, 40, 200, 255,
    10, 250, 30, 255,
  ]);
  const mask = new Uint8Array([0, 255]);
  const out = applyAlphaMaskToRgba(orig, mask);
  assert.deepEqual(Array.from(out), [
    120, 40, 200, 0,
    10, 250, 30, 255,
  ]);
});

test('extractAlphaFromModelData handles 1-channel float and 4-channel RGBA masks', () => {
  const floatMask = new Float32Array([0, 0.5, 1, 0.25]);
  const alphaFromFloat = extractAlphaFromModelData(floatMask, 2, 2, 1);
  assert.deepEqual(Array.from(alphaFromFloat), [0, 128, 255, 64]);

  const rgbaMask = new Uint8ClampedArray([
    255, 0, 0, 12,
    0, 255, 0, 240,
  ]);
  const alphaFromRgba = extractAlphaFromModelData(rgbaMask, 2, 1, 4);
  assert.deepEqual(Array.from(alphaFromRgba), [12, 240]);
});

test('resolveCutoutWorkerConfig enforces CDN wasmPaths, crossOriginIsolated threads, and q8 on phones', () => {
  const phoneNoCoi = resolveCutoutWorkerConfig({
    crossOriginIsolated: false,
    hardwareConcurrency: 8,
    isPhone: true,
    webGpuVerified: false,
  });
  assert.equal(phoneNoCoi.allowLocalModels, false);
  assert.equal(phoneNoCoi.useBrowserCache, true);
  assert.equal(phoneNoCoi.wasmPaths, TRANSFORMERS_WASM_PATHS);
  assert.equal(phoneNoCoi.numThreads, 1);
  assert.equal(phoneNoCoi.device, 'wasm');
  assert.equal(phoneNoCoi.dtype, 'q8');

  const desktopWithCoiAndGpu = resolveCutoutWorkerConfig({
    crossOriginIsolated: true,
    hardwareConcurrency: 6,
    isPhone: false,
    webGpuVerified: true,
  });
  assert.equal(desktopWithCoiAndGpu.numThreads, 6);
  assert.equal(desktopWithCoiAndGpu.device, 'webgpu');
  assert.equal(desktopWithCoiAndGpu.dtype, undefined);

  assert.equal(
    IMGLY_PUBLIC_PATH,
    'https://staticimgly.com/@imgly/background-removal-data/1.5.5/dist/',
  );
  assert.equal(IMGLY_DEVICE, 'cpu');
  assert.equal(IMGLY_MODEL_ID, 'isnet_fp16');
});

test('aggregateFileDownloadProgress sums loaded and total bytes cleanly', () => {
  const pct = aggregateFileDownloadProgress({
    'model.onnx': { loaded: 500, total: 1000 },
    'config.json': { loaded: 250, total: 500 },
  });
  assert.equal(pct, 50);
  assert.equal(aggregateFileDownloadProgress({}), 0);
});

test('extractAlphaFromModelData applies sigmoid cleanly for raw neural logits', () => {
  const logits = new Float32Array([-6, 0, 6, -2]);
  const alpha = extractAlphaFromModelData(logits, 2, 2, 1);
  assert.ok(alpha[0] <= 2);
  assert.ok(alpha[1] >= 126 && alpha[1] <= 129);
  assert.ok(alpha[2] >= 253);
  assert.ok(alpha[3] >= 25 && alpha[3] <= 36);
});

test('removeUniformBackgroundFast isolates central subject cleanly on white background', () => {
  const w = 16;
  const h = 16;
  const rgba = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const p4 = (y * w + x) * 4;
      const inSubject = x >= 5 && x <= 10 && y >= 5 && y <= 10;
      rgba[p4] = inSubject ? 220 : 255;
      rgba[p4 + 1] = inSubject ? 40 : 255;
      rgba[p4 + 2] = inSubject ? 40 : 255;
      rgba[p4 + 3] = 255;
    }
  }
  const res = removeUniformBackgroundFast(rgba, w, h, { requireCleanBorder: true });
  assert.ok(res !== null);
  assert.equal(res.rgba[3], 0);
  assert.equal(res.rgba[(7 * w + 7) * 4 + 3], 255);
  assert.equal(detectHasTransparency(res.rgba, w, h), true);
});

test('removeUniformBackgroundFast handles real-world gradient lighting and shadow backdrop', () => {
  const w = 40;
  const h = 40;
  const rgba = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const p4 = (y * w + x) * 4;
      const inSubject = x >= 12 && x <= 27 && y >= 12 && y <= 27;
      if (inSubject) {
        rgba[p4] = 35;
        rgba[p4 + 1] = 110;
        rgba[p4 + 2] = 225;
      } else {
        // Diagonal lighting falloff from warm cream (252,246,238) to shaded paper (210,204,196)
        const t = (x + y) / (w + h - 2);
        rgba[p4] = Math.round(252 - t * 42);
        rgba[p4 + 1] = Math.round(246 - t * 42);
        rgba[p4 + 2] = Math.round(238 - t * 42);
      }
      rgba[p4 + 3] = 255;
    }
  }
  const res = removeUniformBackgroundFast(rgba, w, h, { requireCleanBorder: true });
  assert.ok(res !== null);
  assert.equal(res.rgba[3], 0);
  assert.equal(res.rgba[((h - 1) * w + (w - 1)) * 4 + 3], 0);
  assert.equal(res.rgba[(20 * w + 20) * 4 + 3], 255);
});

test('extractForegroundSalientFast isolates central colorful subject cleanly', () => {
  const w = 32;
  const h = 32;
  const rgba = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const p4 = (y * w + x) * 4;
      const inSubject = x >= 9 && x <= 22 && y >= 9 && y <= 22;
      rgba[p4] = inSubject ? 235 : 222;
      rgba[p4 + 1] = inSubject ? 55 : 224;
      rgba[p4 + 2] = inSubject ? 70 : 220;
      rgba[p4 + 3] = 255;
    }
  }
  const res = extractForegroundSalientFast(rgba, w, h);
  assert.ok(res !== null);
  assert.equal(res.rgba[3], 0);
  assert.equal(res.rgba[(15 * w + 15) * 4 + 3], 255);
});

test('polishStickerAlphaMask suppresses faint haze and removes isolated dust speckles', () => {
  const w = 24;
  const h = 24;
  const rgba = new Uint8ClampedArray(w * h * 4).fill(255);
  const alpha = new Uint8Array(w * h).fill(15); // faint background clouds <= 22

  // Main subject block (10x10)
  for (let y = 6; y < 16; y += 1) {
    for (let x = 6; x < 16; x += 1) {
      alpha[y * w + x] = 245;
    }
  }
  // Single stray dust pixel in top corner
  alpha[1 * w + 1] = 240;

  const polished = polishStickerAlphaMask(alpha, rgba, w, h);
  assert.equal(polished.alpha[0], 0);
  assert.equal(polished.alpha[1 * w + 1], 0);
  assert.equal(polished.alpha[10 * w + 10], 255);
});
