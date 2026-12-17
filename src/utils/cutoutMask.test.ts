import assert from 'node:assert/strict';
import test from 'node:test';
import {
  IMGLY_DEVICE,
  IMGLY_MODEL_ID,
  IMGLY_PUBLIC_PATH,
  TRANSFORMERS_WASM_PATHS,
  aggregateFileDownloadProgress,
  applyAlphaMaskToRgba,
  extractAlphaFromModelData,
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
