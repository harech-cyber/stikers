import { detectIsPhoneClient } from './cutoutMask';
import type {
  BgRemoveWorkerRequest,
  BgRemoveWorkerResponse,
  CutoutEngineId,
} from '../workers/bgRemove.worker';

export interface BgRemoveProgressEvent {
  readonly stage: 'downloading' | 'processing';
  readonly engine: CutoutEngineId;
  readonly progress: number | null;
  readonly file?: string;
}

export interface BgRemoveSuccessResult {
  readonly engine: CutoutEngineId;
  readonly cutoutBlob: Blob;
  readonly thumbnailBlob: Blob;
  readonly width: number;
  readonly height: number;
}

let bgWorker: Worker | null = null;
let requestCounter = 0;

interface PendingJob {
  readonly onProgress?: (event: BgRemoveProgressEvent) => void;
  readonly resolve: (result: BgRemoveSuccessResult) => void;
  readonly reject: (err: Error) => void;
}

const pendingJobs = new Map<string, PendingJob>();

function getBgRemoveWorker(): Worker {
  if (!bgWorker) {
    bgWorker = new Worker(new URL('../workers/bgRemove.worker.ts', import.meta.url), {
      type: 'module',
    });

    bgWorker.addEventListener('message', (event: MessageEvent<BgRemoveWorkerResponse>) => {
      const data = event.data;
      const pending = pendingJobs.get(data.requestId);
      if (!pending) return;

      if (data.type === 'progress') {
        pending.onProgress?.({
          stage: data.stage,
          engine: data.engine,
          progress: data.progress,
          file: data.file,
        });
        return;
      }

      pendingJobs.delete(data.requestId);

      if (data.type === 'success') {
        pending.resolve({
          engine: data.engine,
          cutoutBlob: data.cutoutBlob,
          thumbnailBlob: data.thumbnailBlob,
          width: data.width,
          height: data.height,
        });
      } else {
        pending.reject(new Error(data.message));
      }
    });

    bgWorker.addEventListener('error', (err) => {
      const message = err.message || 'Background removal worker error';
      for (const [id, job] of pendingJobs.entries()) {
        pendingJobs.delete(id);
        job.reject(new Error(message));
      }
      bgWorker?.terminate();
      bgWorker = null;
    });
  }

  return bgWorker;
}

export function runBgRemovalInWorker(
  blob: Blob,
  options?: {
    readonly isPhone?: boolean;
    readonly onProgress?: (event: BgRemoveProgressEvent) => void;
  },
): Promise<BgRemoveSuccessResult> {
  if (typeof Worker === 'undefined') {
    return Promise.reject(new Error('Web Workers are unavailable in this browser'));
  }

  requestCounter += 1;
  const requestId = `bg-${Date.now()}-${requestCounter}`;
  const worker = getBgRemoveWorker();

  return new Promise<BgRemoveSuccessResult>((resolve, reject) => {
    pendingJobs.set(requestId, {
      onProgress: options?.onProgress,
      resolve,
      reject,
    });

    const payload: BgRemoveWorkerRequest = {
      requestId,
      blob,
      isPhone: options?.isPhone ?? detectIsPhoneClient(),
    };

    try {
      worker.postMessage(payload);
    } catch (err) {
      pendingJobs.delete(requestId);
      reject(err instanceof Error ? err : new Error('Failed to post job to worker'));
    }
  });
}
