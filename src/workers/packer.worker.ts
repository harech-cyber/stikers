import {
  PackCancelledError,
  packStickersContourAsync,
  type ContourPackItemInput,
  type PackEffortLevel,
} from '../utils/contourPacker';
import {
  packStickersMultiStart,
  type PackConfig,
  type PackResult,
} from '../utils/packer';

export type PackerWorkerRequest =
  | {
      readonly type: 'pack';
      readonly requestId: string;
      readonly items: readonly ContourPackItemInput[];
      readonly config: PackConfig;
      readonly effort: PackEffortLevel;
      readonly priorityIds?: readonly string[];
    }
  | {
      readonly type: 'cancel';
      readonly requestId: string;
    };

export type PackerWorkerResponse =
  | {
      readonly requestId: string;
      readonly type: 'progress';
      readonly progress: number;
    }
  | {
      readonly requestId: string;
      readonly type: 'done';
      readonly ok: boolean;
      readonly cancelled?: boolean;
      readonly result?: PackResult;
      readonly error?: string;
    };

const cancelledIds = new Set<string>();

self.onmessage = async (event: MessageEvent<PackerWorkerRequest>) => {
  const req = event.data;
  if (req.type === 'cancel') {
    cancelledIds.add(req.requestId);
    return;
  }

  const { requestId, items, config, effort, priorityIds } = req;
  try {
    const result = await packStickersContourAsync(items, config, {
      effort,
      priorityIds,
      isCancelled: () => cancelledIds.has(requestId),
      onProgress: (progress) => {
        const progMsg: PackerWorkerResponse = {
          requestId,
          type: 'progress',
          progress,
        };
        self.postMessage(progMsg);
      },
    });
    cancelledIds.delete(requestId);
    const response: PackerWorkerResponse = {
      requestId,
      type: 'done',
      ok: true,
      result,
    };
    self.postMessage(response);
  } catch (err) {
    cancelledIds.delete(requestId);
    if (err instanceof PackCancelledError) {
      const response: PackerWorkerResponse = {
        requestId,
        type: 'done',
        ok: false,
        cancelled: true,
      };
      self.postMessage(response);
      return;
    }

    // Guaranteed rectangle packing fallback if contour worker throws unexpectedly
    try {
      const fallback = packStickersMultiStart(items, config);
      const response: PackerWorkerResponse = {
        requestId,
        type: 'done',
        ok: true,
        result: fallback,
      };
      self.postMessage(response);
    } catch (fallbackErr) {
      const response: PackerWorkerResponse = {
        requestId,
        type: 'done',
        ok: false,
        error: fallbackErr instanceof Error ? fallbackErr.message : 'Packing failed',
      };
      self.postMessage(response);
    }
  }
};
