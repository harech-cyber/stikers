import { Circle, Heart, Square, Star } from 'lucide-react';
import type { CutoutShapeMaskId, InboxRecord, StickerRecord } from '../db/models';
import { useI18n } from '../i18n/I18nContext';
import { useStudioStore, type CutoutJobState } from '../store/studioStore';
import { resolveDefaultWhiteBorderMm } from '../utils/stickerRenderCache';
import {
  Button,
  EmptyState,
  IconDownload,
  IconScissors,
  IconWand,
  ProgressBar,
  Slider,
} from './ui';

interface CutoutControlsPanelProps {
  readonly selectedItem: InboxRecord | null;
  readonly selectedSticker: StickerRecord | null;
  readonly cutoutJob: CutoutJobState | undefined;
  readonly hasMultipleItems: boolean;
  readonly onRemoveBackground: () => void;
  readonly onOpenCutoutLab: () => void;
  readonly onSendToSheet: () => void;
  readonly onSendAndNext: () => void;
  readonly onDownloadPng: () => void;
}

const BORDER_PRESETS_MM = [0, 2, 3, 5] as const;

export function CutoutControlsPanel({
  selectedItem,
  selectedSticker,
  cutoutJob,
  hasMultipleItems,
  onRemoveBackground,
  onOpenCutoutLab,
  onSendToSheet,
  onSendAndNext,
  onDownloadPng,
}: CutoutControlsPanelProps) {
  const { t } = useI18n();
  const setCutoutWhiteBorder = useStudioStore((s) => s.setCutoutWhiteBorder);
  const applyShapeMaskToInbox = useStudioStore((s) => s.applyShapeMaskToInbox);

  if (!selectedItem) {
    return (
      <EmptyState
        illustration="cutout"
        title={t.studio.stageCutoutTitle}
        description={t.studio.cutoutSummaryEmpty}
      />
    );
  }

  const isRunning = cutoutJob?.status === 'running';
  const canProcess =
    selectedItem.state !== 'processing' && selectedItem.state !== 'error' && !isRunning;
  const canSend =
    selectedItem.state === 'ready' || selectedItem.state === 'cutout_done';
  const progressValue =
    cutoutJob?.progress !== null && cutoutJob?.progress !== undefined
      ? Math.max(0, Math.min(100, cutoutJob.progress))
      : 45;

  const whiteBorderMm = resolveDefaultWhiteBorderMm(selectedItem, selectedSticker ?? undefined);
  const activeShapeMask: CutoutShapeMaskId =
    selectedSticker?.shapeMask ?? selectedItem.shapeMask ?? 'none';

  const shapeOptions: ReadonlyArray<{
    readonly id: CutoutShapeMaskId;
    readonly label: string;
    readonly Icon: typeof Circle;
  }> = [
    { id: 'none', label: t.studio.shapeMaskNone, Icon: Circle },
    { id: 'circle', label: t.studio.shapeMaskCircle, Icon: Circle },
    { id: 'rounded-square', label: t.studio.shapeMaskRoundedSquare, Icon: Square },
    { id: 'heart', label: t.studio.shapeMaskHeart, Icon: Heart },
    { id: 'star', label: t.studio.shapeMaskStar, Icon: Star },
  ];

  return (
    <div data-testid="cutout-controls-panel" className="flex flex-col gap-3.5">
      {/* Photo & Library Status Card */}
      <div className="rounded-[14px] border border-[var(--color-border)] bg-[var(--color-surface)] p-3.5 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-semibold text-[var(--color-text)] truncate">
            {selectedItem.name}
          </span>
          {selectedSticker && (
            <span
              data-testid="dock-saved-library-badge"
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[8px] bg-[var(--color-accent-soft)] text-[var(--color-primary)] text-[11px] font-semibold shrink-0"
            >
              {t.studio.savedToLibrary}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 text-xs text-[var(--color-text-muted)] tabular-nums">
          {selectedItem.width > 0 && selectedItem.height > 0 && (
            <span dir="ltr">
              {selectedItem.width} × {selectedItem.height} px
            </span>
          )}
          {selectedSticker && (
            <>
              <span aria-hidden="true">·</span>
              <span dir="ltr">
                {selectedSticker.widthMm} × {selectedSticker.heightMm} {t.studio.mmUnit}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Precision Cutout Lab Button */}
      <Button
        variant="secondary"
        fullWidth
        disabled={!canProcess}
        onClick={onOpenCutoutLab}
        icon={<IconWand size={17} className="text-[var(--color-primary)]" />}
        data-testid="open-cutout-lab-button"
        className="border-[var(--color-primary)]/40 bg-[var(--color-accent-soft)] hover:bg-[var(--color-accent-soft)]/80 text-[var(--color-primary)]"
      >
        {t.studio.openCutoutLabAction}
      </Button>

      {/* Shape Masks */}
      <div
        data-testid="shape-mask-control"
        className="rounded-[14px] border border-[var(--color-border)] bg-[var(--color-surface)] p-3.5 flex flex-col gap-2"
      >
        <span className="text-xs font-semibold text-[var(--color-text)]">
          {t.studio.shapeMaskLabel}
        </span>
        <div className="grid grid-cols-5 gap-1.5">
          {shapeOptions.map(({ id, label, Icon }) => {
            const active = activeShapeMask === id;
            return (
              <button
                key={id}
                type="button"
                disabled={!canProcess}
                onClick={() => void applyShapeMaskToInbox(selectedItem.id, id)}
                aria-pressed={active}
                data-testid={`shape-mask-${id}`}
                className={`min-h-[46px] px-1 py-1 rounded-[10px] border flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold active:scale-[0.97] transition-[color,background-color,border-color,transform] cursor-pointer disabled:opacity-45 disabled:pointer-events-none ${
                  active
                    ? 'border-[var(--color-primary)] bg-[var(--color-accent-soft)] text-[var(--color-primary)]'
                    : 'border-[var(--color-border)] bg-[var(--color-surface-2)] text-[var(--color-text)]/80 hover:text-[var(--color-text)] hover:border-[var(--color-primary)]/40'
                }`}
              >
                {id === 'none' ? (
                  <IconScissors size={14} />
                ) : (
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                )}
                <span className="truncate max-w-full">{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Smooth White Sticker Border Control */}
      <div
        data-testid="cutout-white-border-control"
        className="rounded-[14px] border border-[var(--color-border)] bg-[var(--color-surface)] p-3.5 flex flex-col gap-2.5"
      >
        <Slider
          id="cutout-white-border-slider"
          label={t.studio.whiteBorderMmLabel}
          value={whiteBorderMm}
          min={0}
          max={6}
          step={0.5}
          valueSuffix={t.studio.mmUnit}
          valueTestId="cutout-white-border-value"
          testId="cutout-white-border-slider"
          onChangeValue={(next) => void setCutoutWhiteBorder(selectedItem.id, next)}
        />

        <div className="grid grid-cols-4 gap-1.5">
          {BORDER_PRESETS_MM.map((preset) => {
            const active = Math.abs(whiteBorderMm - preset) < 0.05;
            return (
              <button
                key={preset}
                type="button"
                disabled={!canProcess}
                onClick={() => void setCutoutWhiteBorder(selectedItem.id, preset)}
                aria-pressed={active}
                data-testid={`cutout-border-preset-${preset}`}
                className={`min-h-[44px] rounded-[10px] border text-xs font-semibold tabular-nums active:scale-[0.97] transition-[color,background-color,border-color,transform] cursor-pointer disabled:opacity-45 disabled:pointer-events-none ${
                  active
                    ? 'border-[var(--color-primary)] bg-[var(--color-accent-soft)] text-[var(--color-primary)]'
                    : 'border-[var(--color-border)] bg-[var(--color-surface-2)] text-[var(--color-text)]/80 hover:text-[var(--color-text)] hover:border-[var(--color-primary)]/40'
                }`}
              >
                {preset} {t.studio.mmUnit}
              </button>
            );
          })}
        </div>
      </div>

      {/* Download / Inference Progress */}
      {isRunning && cutoutJob && (
        <div
          data-testid="dock-cutout-progress"
          className="rounded-[14px] border border-[var(--color-primary)]/35 bg-[var(--color-surface)] p-3.5 flex flex-col gap-2"
        >
          <ProgressBar
            value={progressValue}
            label={
              cutoutJob.stage === 'downloading'
                ? t.studio.downloadingModel
                : t.studio.removingBackground
            }
          />
        </div>
      )}

      {!isRunning && (cutoutJob?.status === 'error' || selectedItem.state === 'error') && (
        <div
          role="alert"
          className="rounded-[14px] border border-[var(--color-danger)] bg-[var(--color-surface)] px-3.5 py-2.5 text-xs font-semibold text-[var(--color-danger)]"
        >
          {t.system.cutoutErrorNotice}
        </div>
      )}

      {/* Primary Background Removal Button */}
      <Button
        variant="primary"
        fullWidth
        loading={isRunning}
        disabled={!canProcess}
        onClick={onRemoveBackground}
        icon={<IconScissors size={17} />}
        data-testid="dock-remove-bg-button"
      >
        {selectedSticker ? t.studio.rerunCutoutAction : t.studio.removeBackgroundAction}
      </Button>

      {/* Sheet Transfer Actions */}
      <div className="grid grid-cols-1 gap-2">
        <Button
          variant="secondary"
          fullWidth
          disabled={!canSend}
          onClick={onSendToSheet}
          data-testid="dock-send-to-sheet-button"
        >
          {t.studio.sendToSheetAction}
        </Button>

        {hasMultipleItems && (
          <Button
            variant="secondary"
            fullWidth
            disabled={!canSend}
            onClick={onSendAndNext}
            data-testid="dock-send-and-next-button"
          >
            {t.studio.sendAndNextAction}
          </Button>
        )}
      </div>

      {/* Transparent PNG Download */}
      <Button
        variant="secondary"
        fullWidth
        disabled={!selectedSticker || isRunning}
        onClick={onDownloadPng}
        icon={<IconDownload size={17} />}
        data-testid="dock-download-png-button"
        className="bg-[var(--color-slate)] hover:bg-[var(--color-slate-hover)] text-[var(--color-on-slate)] border-transparent"
      >
        {t.studio.downloadPngAction}
      </Button>
    </div>
  );
}
