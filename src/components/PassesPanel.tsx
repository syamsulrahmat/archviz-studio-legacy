import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Eye, FolderUp, Upload, X } from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import {
  exceedsTextureLimit,
  hasDimensionMismatch,
  PASS_DEFINITIONS,
  PASS_ORDER,
  PassType,
} from '../engine/passes';
import { useStudioStore } from '../store/useStudioStore';

export function PassesPanel() {
  const {
    passes,
    imageWidth,
    imageHeight,
    gpuMaxTextureSize,
    previewMode,
    setPreviewMode,
    loadFiles,
    removePass,
  } = useStudioStore(
    useShallow((s) => ({
      passes: s.passes,
      imageWidth: s.imageWidth,
      imageHeight: s.imageHeight,
      gpuMaxTextureSize: s.gpuMaxTextureSize,
      previewMode: s.previewMode,
      setPreviewMode: s.setPreviewMode,
      loadFiles: s.loadFiles,
      removePass: s.removePass,
    }))
  );

  const [batchDrag, setBatchDrag] = useState(false);
  const [slotDrag, setSlotDrag] = useState<PassType | null>(null);

  const loadedCount = PASS_ORDER.filter((t) => Boolean(passes[t])).length;

  const handleBatchFiles = (files: FileList | File[]) => loadFiles(files);

  const handleSlotFile = async (type: PassType, files: FileList | File[]) => {
    const first = Array.from(files)[0];
    if (first) await loadFiles([first], type);
  };

  return (
    <div className="flex-1 overflow-y-auto p-3 space-y-3 text-xs">
      {/* Multi-Pass Batch Drop Zone */}
      <label
        className={`flex flex-col items-center justify-center gap-1.5 p-3 rounded-xl border border-dashed cursor-pointer transition ${
          batchDrag
            ? 'border-amber-400 bg-amber-500/10'
            : 'border-neutral-700 bg-neutral-900/70 hover:border-neutral-500'
        }`}
        onDragOver={(e) => {
          e.preventDefault();
          setBatchDrag(true);
        }}
        onDragLeave={(e) => {
          const next = e.relatedTarget as Node | null;
          if (!next || !e.currentTarget.contains(next)) {
            setBatchDrag(false);
          }
        }}
        onDrop={(e) => {
          e.preventDefault();
          setBatchDrag(false);
          if (e.dataTransfer.files?.length) {
            void handleBatchFiles(e.dataTransfer.files);
          }
        }}
      >
        <div className="flex items-center gap-2 text-neutral-200 font-medium">
          <FolderUp className="w-4 h-4 text-amber-400" />
          <span>Batch Load D5 Passes</span>
        </div>
        <span className="text-[11px] text-neutral-400 text-center">
          Drop multiple files — suffixes auto-mapped ({loadedCount}/{PASS_ORDER.length})
        </span>
        <input
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => {
            if (e.target.files?.length) {
              void handleBatchFiles(e.target.files);
              e.target.value = '';
            }
          }}
        />
      </label>

      {/* Individual Pass Slots */}
      <div className="space-y-2">
        {PASS_ORDER.map((type) => {
          const def = PASS_DEFINITIONS[type];
          const loaded = passes[type];
          const tooLarge = exceedsTextureLimit(loaded, gpuMaxTextureSize);
          const mismatch = tooLarge || hasDimensionMismatch(loaded, imageWidth, imageHeight);
          const isSolo = previewMode === type;
          const isDraggingOver = slotDrag === type;

          return (
            <div
              key={type}
              onDragOver={(e) => {
                e.preventDefault();
                setSlotDrag(type);
              }}
              onDragLeave={(e) => {
                const next = e.relatedTarget as Node | null;
                if (!next || !e.currentTarget.contains(next)) {
                  setSlotDrag((curr) => (curr === type ? null : curr));
                }
              }}
              onDrop={(e) => {
                e.preventDefault();
                setSlotDrag(null);
                if (e.dataTransfer.files?.length) {
                  void handleSlotFile(type, e.dataTransfer.files);
                }
              }}
              className={`rounded-lg border p-2.5 transition ${
                isDraggingOver
                  ? 'border-amber-400 bg-amber-500/10'
                  : isSolo
                    ? 'border-amber-500/60 bg-amber-500/10'
                    : loaded
                      ? mismatch
                        ? 'border-red-500/50 bg-red-950/20'
                        : 'border-neutral-700/90 bg-neutral-800/60'
                      : 'border-neutral-800 bg-neutral-900/40 hover:border-neutral-700'
              }`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <div className="flex items-center gap-1.5 min-w-0">
                  {loaded ? (
                    mismatch ? (
                      <AlertTriangle className="w-3.5 h-3.5 text-red-400 shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    )
                  ) : (
                    <span className="w-2 h-2 rounded-full bg-neutral-700 shrink-0 ml-0.5 mr-0.5" />
                  )}
                  <span className="font-medium text-neutral-200 truncate">{def.shortLabel}</span>
                  <span className="px-1.5 py-0.5 rounded bg-neutral-800 text-[10px] text-neutral-400 shrink-0">
                    {def.badge}
                  </span>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {loaded && (
                    <button
                      type="button"
                      title={isSolo ? 'Return to Composite view' : `Solo inspect ${def.shortLabel}`}
                      onClick={() => setPreviewMode(isSolo ? 'composite' : type)}
                      className={`p-1 rounded transition ${
                        isSolo
                          ? 'bg-amber-500 text-neutral-950'
                          : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
                      }`}
                    >
                      <Eye className="w-3 h-3" />
                    </button>
                  )}

                  <label
                    title={`Load or replace ${def.label}`}
                    className="p-1 rounded bg-neutral-800 text-neutral-300 hover:bg-neutral-700 cursor-pointer transition"
                  >
                    <Upload className="w-3 h-3" />
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        if (e.target.files?.length) {
                          void handleSlotFile(type, e.target.files);
                          e.target.value = '';
                        }
                      }}
                    />
                  </label>

                  {loaded && (
                    <button
                      type="button"
                      title={`Unload ${def.shortLabel} from VRAM`}
                      onClick={() => removePass(type)}
                      className="p-1 rounded bg-neutral-800 text-neutral-400 hover:text-red-300 hover:bg-neutral-700 transition"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>

              {loaded ? (
                <div className="mt-1.5 space-y-0.5">
                  <div className="text-[11px] text-neutral-300 truncate" title={loaded.name}>
                    {loaded.name}
                  </div>
                  <div
                    className={`text-[10px] ${
                      mismatch ? 'text-red-400 font-medium' : 'text-neutral-400'
                    }`}
                  >
                    {loaded.width}×{loaded.height}
                    {tooLarge
                      ? ` — Exceeds GPU limit (${gpuMaxTextureSize}px)`
                      : mismatch && imageWidth && imageHeight
                        ? ` — Mismatch (expected ${imageWidth}×${imageHeight})`
                        : ''}
                  </div>
                </div>
              ) : (
                <div className="mt-1 text-[11px] text-neutral-500">
                  Expects <code className="text-neutral-400">{def.suffixHint}</code>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
