import { create } from 'zustand';
import {
  decodePassFiles,
  deriveProjectName,
  LoadedPass,
  PASS_ORDER,
  PassType,
} from '../engine/passes';

export type LeftTab = 'passes' | 'materials' | 'assets';
export type PreviewMode = 'composite' | PassType;

export interface SunSettings {
  azimuthDeg: number;   // 0..360
  elevationDeg: number; // 5..85
}

export interface ShadowSettings {
  aoOpacity: number;         // 0..100
  groundingStrength: number; // 0..100
  sunWashStrength: number;   // 0..100
  shadowTintBlue: number;    // 0..100
}

export interface ViewCommand {
  type: 'fit' | '1:1';
  seq: number;
}

export interface StudioState {
  projectName: string;
  activeTab: LeftTab;
  beforeAfterEnabled: boolean;
  splitPosition: number; // 0..1
  zoom: number;          // fit-relative scale factor
  pixelScale: number | null; // actual image-pixel to screen-pixel ratio (1.0 = 100% 1:1)
  loupeEnabled: boolean;
  previewMode: PreviewMode;
  viewCommand: ViewCommand | null;
  gpuMaxTextureSize: number | null;
  imageWidth: number | null;
  imageHeight: number | null;
  passes: Partial<Record<PassType, LoadedPass>>;
  loadErrors: string[];
  sun: SunSettings;
  shadows: ShadowSettings;
  setActiveTab: (tab: LeftTab) => void;
  setBeforeAfterEnabled: (enabled: boolean) => void;
  setSplitPosition: (pos: number) => void;
  setZoom: (zoom: number) => void;
  setPixelScale: (scale: number | null) => void;
  setLoupeEnabled: (enabled: boolean) => void;
  setPreviewMode: (mode: PreviewMode) => void;
  triggerViewCommand: (type: 'fit' | '1:1') => void;
  setGpuMaxTextureSize: (size: number) => void;
  /** Decode local files and add them as passes; decode failures land in loadErrors. */
  loadFiles: (files: FileList | File[], forcedType?: PassType) => Promise<void>;
  upsertPasses: (incoming: LoadedPass[]) => void;
  removePass: (type: PassType) => void;
  pushLoadErrors: (errors: string[]) => void;
  dismissLoadErrors: () => void;
  setSun: (patch: Partial<SunSettings>) => void;
  setShadows: (patch: Partial<ShadowSettings>) => void;
}

function resolveReferenceDimensions(
  passes: Partial<Record<PassType, LoadedPass>>
): { width: number | null; height: number | null } {
  if (passes.beauty) {
    return { width: passes.beauty.width, height: passes.beauty.height };
  }
  for (const key of PASS_ORDER) {
    const p = passes[key];
    if (p) return { width: p.width, height: p.height };
  }
  return { width: null, height: null };
}

export const useStudioStore = create<StudioState>((set, get) => ({
  projectName: 'Untitled ArchViz Project',
  activeTab: 'passes',
  beforeAfterEnabled: false,
  splitPosition: 0.5,
  zoom: 0.95,
  pixelScale: null,
  loupeEnabled: false,
  previewMode: 'composite',
  viewCommand: null,
  gpuMaxTextureSize: null,
  imageWidth: null,
  imageHeight: null,
  passes: {},
  loadErrors: [],
  sun: {
    azimuthDeg: 135,
    elevationDeg: 38,
  },
  shadows: {
    aoOpacity: 10,
    groundingStrength: 18,
    sunWashStrength: 12,
    shadowTintBlue: 15,
  },
  setActiveTab: (activeTab) => set({ activeTab }),
  setBeforeAfterEnabled: (beforeAfterEnabled) => set({ beforeAfterEnabled }),
  setSplitPosition: (splitPosition) =>
    set({ splitPosition: Math.max(0.05, Math.min(0.95, splitPosition)) }),
  setZoom: (zoom) => set({ zoom: Math.max(0.05, Math.min(64, zoom)) }),
  setPixelScale: (pixelScale) => set({ pixelScale }),
  setLoupeEnabled: (loupeEnabled) => set({ loupeEnabled }),
  setPreviewMode: (previewMode) => set({ previewMode }),
  triggerViewCommand: (type) =>
    set((s) => ({ viewCommand: { type, seq: (s.viewCommand?.seq ?? 0) + 1 } })),
  setGpuMaxTextureSize: (gpuMaxTextureSize) => set({ gpuMaxTextureSize }),
  loadFiles: async (files, forcedType) => {
    const { passes, errors } = await decodePassFiles(files, forcedType);
    if (passes.length > 0) get().upsertPasses(passes);
    if (errors.length > 0) get().pushLoadErrors(errors);
  },
  upsertPasses: (incoming) =>
    set((state) => {
      if (incoming.length === 0) return state;
      const hadAnyPass = Object.keys(state.passes).length > 0;
      const nextPasses: Partial<Record<PassType, LoadedPass>> = { ...state.passes };

      for (const item of incoming) {
        const prev = nextPasses[item.type];
        if (prev && prev.id !== item.id) {
          prev.bitmap.close();
        }
        nextPasses[item.type] = item;
      }

      const { width, height } = resolveReferenceDimensions(nextPasses);
      const beautyItem = incoming.find((p) => p.type === 'beauty');
      const nextProjectName = beautyItem
        ? deriveProjectName(beautyItem.name)
        : !hadAnyPass
          ? deriveProjectName(incoming[0].name)
          : state.projectName;

      // If Beauty isn't loaded yet, solo-preview the first available pass automatically;
      // once Beauty arrives, switch seamlessly to composite if we were auto-previewing.
      let nextPreview: PreviewMode = state.previewMode;
      if (!nextPasses.beauty) {
        const firstAvailable = PASS_ORDER.find((k) => Boolean(nextPasses[k]));
        if (firstAvailable && (nextPreview === 'composite' || !nextPasses[nextPreview])) {
          nextPreview = firstAvailable;
        }
      } else if (beautyItem && !state.passes.beauty) {
        nextPreview = 'composite';
      }

      const resetView = Boolean(beautyItem) || !hadAnyPass;

      return {
        passes: nextPasses,
        imageWidth: width,
        imageHeight: height,
        projectName: nextProjectName,
        previewMode: nextPreview,
        viewCommand: resetView
          ? { type: 'fit', seq: (state.viewCommand?.seq ?? 0) + 1 }
          : state.viewCommand,
      };
    }),
  removePass: (type) =>
    set((state) => {
      const existing = state.passes[type];
      if (!existing) return state;
      existing.bitmap.close();
      const nextPasses = { ...state.passes };
      delete nextPasses[type];
      const { width, height } = resolveReferenceDimensions(nextPasses);

      let nextPreview: PreviewMode = state.previewMode;
      if (nextPreview === type) {
        nextPreview = nextPasses.beauty
          ? 'composite'
          : (PASS_ORDER.find((k) => Boolean(nextPasses[k])) ?? 'composite');
      }

      const hasRemaining = Object.keys(nextPasses).length > 0;

      return {
        passes: nextPasses,
        imageWidth: width,
        imageHeight: height,
        pixelScale: hasRemaining ? state.pixelScale : null,
        projectName: hasRemaining ? state.projectName : 'Untitled ArchViz Project',
        previewMode: nextPreview,
      };
    }),
  pushLoadErrors: (errors) => set((s) => ({ loadErrors: [...s.loadErrors, ...errors] })),
  dismissLoadErrors: () => set({ loadErrors: [] }),
  setSun: (patch) => set((s) => ({ sun: { ...s.sun, ...patch } })),
  setShadows: (patch) => set((s) => ({ shadows: { ...s.shadows, ...patch } })),
}));
