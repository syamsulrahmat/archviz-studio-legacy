import { create } from 'zustand';

export type LeftTab = 'passes' | 'materials' | 'assets';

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

export interface StudioState {
  projectName: string;
  activeTab: LeftTab;
  beforeAfterEnabled: boolean;
  splitPosition: number; // 0..1
  zoom: number;
  gpuMaxTextureSize: number | null;
  imageWidth: number | null;
  imageHeight: number | null;
  beautyUrl: string | null;
  sun: SunSettings;
  shadows: ShadowSettings;
  setActiveTab: (tab: LeftTab) => void;
  setBeforeAfterEnabled: (enabled: boolean) => void;
  setSplitPosition: (pos: number) => void;
  setZoom: (zoom: number) => void;
  setGpuMaxTextureSize: (size: number) => void;
  setBeautyImage: (url: string, width: number, height: number, name: string) => void;
  setSun: (patch: Partial<SunSettings>) => void;
  setShadows: (patch: Partial<ShadowSettings>) => void;
}

export const useStudioStore = create<StudioState>((set) => ({
  projectName: 'Untitled ArchViz Project',
  activeTab: 'passes',
  beforeAfterEnabled: false,
  splitPosition: 0.5,
  zoom: 1,
  gpuMaxTextureSize: null,
  imageWidth: null,
  imageHeight: null,
  beautyUrl: null,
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
  setSplitPosition: (splitPosition) => set({ splitPosition: Math.max(0.05, Math.min(0.95, splitPosition)) }),
  setZoom: (zoom) => set({ zoom: Math.max(0.1, Math.min(8, zoom)) }),
  setGpuMaxTextureSize: (gpuMaxTextureSize) => set({ gpuMaxTextureSize }),
  setBeautyImage: (beautyUrl, imageWidth, imageHeight, projectName) =>
    set({ beautyUrl, imageWidth, imageHeight, projectName }),
  setSun: (patch) => set((s) => ({ sun: { ...s.sun, ...patch } })),
  setShadows: (patch) => set((s) => ({ shadows: { ...s.shadows, ...patch } })),
}));
