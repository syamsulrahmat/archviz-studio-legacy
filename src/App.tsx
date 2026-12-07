import {
  AlertTriangle,
  Download,
  Layers,
  Palette,
  SplitSquareHorizontal,
  Sun,
  Trees,
  X,
} from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { PassesPanel } from './components/PassesPanel';
import { WebGLViewport } from './components/WebGLViewport';
import { hasDimensionMismatch, PASS_ORDER } from './engine/passes';
import { useStudioStore } from './store/useStudioStore';

export default function App() {
  const {
    projectName,
    activeTab,
    beforeAfterEnabled,
    splitPosition,
    pixelScale,
    previewMode,
    gpuMaxTextureSize,
    imageWidth,
    imageHeight,
    passes,
    loadErrors,
    sun,
    shadows,
    setActiveTab,
    setBeforeAfterEnabled,
    setPreviewMode,
    setSplitPosition,
    dismissLoadErrors,
    setSun,
    setShadows,
  } = useStudioStore(
    useShallow((s) => ({
      projectName: s.projectName,
      activeTab: s.activeTab,
      beforeAfterEnabled: s.beforeAfterEnabled,
      splitPosition: s.splitPosition,
      pixelScale: s.pixelScale,
      previewMode: s.previewMode,
      gpuMaxTextureSize: s.gpuMaxTextureSize,
      imageWidth: s.imageWidth,
      imageHeight: s.imageHeight,
      passes: s.passes,
      loadErrors: s.loadErrors,
      sun: s.sun,
      shadows: s.shadows,
      setActiveTab: s.setActiveTab,
      setBeforeAfterEnabled: s.setBeforeAfterEnabled,
      setPreviewMode: s.setPreviewMode,
      setSplitPosition: s.setSplitPosition,
      dismissLoadErrors: s.dismissLoadErrors,
      setSun: s.setSun,
      setShadows: s.setShadows,
    }))
  );

  const loadedPassCount = PASS_ORDER.filter((t) => Boolean(passes[t])).length;
  const aoPass = passes.ao;
  const aoMismatch = hasDimensionMismatch(aoPass, imageWidth, imageHeight);

  return (
    <div className="relative flex flex-col h-screen w-screen bg-neutral-950 text-neutral-100">
      {/* Load / GPU error toast */}
      {loadErrors.length > 0 && (
        <div
          role="alert"
          className="absolute top-14 right-4 z-50 w-96 max-w-[calc(100vw-2rem)] rounded-xl border border-red-500/40 bg-neutral-900/95 p-3 text-xs shadow-2xl backdrop-blur"
        >
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="flex items-center gap-1.5 font-medium text-red-300">
              <AlertTriangle className="w-3.5 h-3.5" />
              {loadErrors.length === 1 ? '1 file could not be loaded' : `${loadErrors.length} problems`}
            </span>
            <button
              onClick={dismissLoadErrors}
              title="Dismiss"
              className="p-1 rounded text-neutral-400 hover:text-neutral-100 hover:bg-neutral-800"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <ul className="space-y-1 max-h-40 overflow-y-auto text-neutral-300">
            {loadErrors.map((msg, i) => (
              <li key={i} className="break-words">
                {msg}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Top Studio Bar */}
      <header className="h-12 px-4 border-b border-neutral-800 bg-neutral-900/90 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-semibold tracking-tight text-amber-400 shrink-0">
            ArchViz Studio
          </span>
          <span className="text-xs text-neutral-400 border-l border-neutral-700 pl-3 truncate">
            {projectName}
            {imageWidth && imageHeight ? ` (${imageWidth}×${imageHeight})` : ''}
          </span>
          {loadedPassCount > 0 && (
            <span className="px-2 py-0.5 rounded bg-neutral-800 text-[11px] text-amber-300 shrink-0">
              {loadedPassCount} {loadedPassCount === 1 ? 'pass' : 'passes'}
            </span>
          )}
        </div>

        <div className="flex items-center gap-3 text-xs shrink-0">
          {gpuMaxTextureSize && (
            <span className="px-2 py-1 rounded bg-neutral-800 text-emerald-400">
              WebGL2 Max: {gpuMaxTextureSize}px
            </span>
          )}
          <span
            title="Native render pixel scale (100% = 1:1 native pixels)"
            className="px-2 py-1 rounded bg-neutral-800 text-neutral-300 min-w-14 text-center"
          >
            {pixelScale !== null ? `${Math.round(pixelScale * 100)}%` : 'Fit'}
          </span>
          <button
            onClick={() => {
              if (!beforeAfterEnabled && previewMode !== 'composite') {
                setPreviewMode('composite');
              }
              setBeforeAfterEnabled(!beforeAfterEnabled);
            }}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded font-medium transition ${
              beforeAfterEnabled
                ? 'bg-amber-500 text-neutral-950'
                : 'bg-neutral-800 text-neutral-200 hover:bg-neutral-700'
            }`}
          >
            <SplitSquareHorizontal className="w-3.5 h-3.5" />
            Before / After
          </button>
          <button
            disabled
            title="Full 8K Export lands in Phase 1D"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 opacity-70 cursor-not-allowed"
          >
            <Download className="w-3.5 h-3.5" />
            Export 8K
          </button>
        </div>
      </header>

      {/* Main 3-Panel Studio Workspace */}
      <div className="flex flex-1 min-h-0">
        {/* Left Panel */}
        <aside className="w-72 border-r border-neutral-800 bg-neutral-900/60 flex flex-col min-h-0">
          <div className="grid grid-cols-3 border-b border-neutral-800 text-xs shrink-0">
            <button
              onClick={() => setActiveTab('passes')}
              className={`py-2.5 flex items-center justify-center gap-1.5 ${
                activeTab === 'passes'
                  ? 'bg-neutral-800 text-amber-400'
                  : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              <Layers className="w-3.5 h-3.5" /> Passes
            </button>
            <button
              onClick={() => setActiveTab('materials')}
              className={`py-2.5 flex items-center justify-center gap-1.5 ${
                activeTab === 'materials'
                  ? 'bg-neutral-800 text-amber-400'
                  : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              <Palette className="w-3.5 h-3.5" /> Materials
            </button>
            <button
              onClick={() => setActiveTab('assets')}
              className={`py-2.5 flex items-center justify-center gap-1.5 ${
                activeTab === 'assets'
                  ? 'bg-neutral-800 text-amber-400'
                  : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              <Trees className="w-3.5 h-3.5" /> Assets
            </button>
          </div>

          {activeTab === 'passes' && <PassesPanel />}

          {activeTab === 'materials' && (
            <div className="p-3 text-xs text-neutral-400 space-y-2">
              <p className="text-neutral-300 font-medium">Detected MaterialIDs</p>
              {passes.materialId ? (
                <p className="text-emerald-400">
                  MaterialID pass loaded ({passes.materialId.width}×{passes.materialId.height}).
                  Web Worker extraction & Sunlit Face Detector land next in Phase 1B.
                </p>
              ) : (
                <p>
                  Load a <code className="text-neutral-300">_MaterialID</code> pass in the Passes
                  tab. Sunlit-face auto detection & swatch matching (Curves + Highlight Anchor)
                  activate in Phase 1B–1C.
                </p>
              )}
            </div>
          )}

          {activeTab === 'assets' && (
            <div className="p-3 text-xs text-neutral-400 space-y-2">
              <p className="text-neutral-300 font-medium">Studio Asset Library</p>
              <p>
                Skies, Plantation & Entourage with automatic directional cast shadow fall-off
                (Phase 3).
              </p>
            </div>
          )}
        </aside>

        {/* Center 8K WebGL2 Viewport */}
        <WebGLViewport />

        {/* Right Inspector Panel */}
        <aside className="w-72 border-l border-neutral-800 bg-neutral-900/60 p-4 space-y-5 overflow-y-auto text-xs">
          <section className="space-y-2.5">
            <div className="flex items-center gap-2 text-neutral-200 font-medium">
              <Sun className="w-4 h-4 text-amber-400" /> Global Sun Dial
            </div>
            <label className="block space-y-1">
              <div className="flex justify-between text-neutral-400">
                <span>Azimuth</span>
                <span>{sun.azimuthDeg}°</span>
              </div>
              <input
                type="range"
                min={0}
                max={360}
                value={sun.azimuthDeg}
                onChange={(e) => setSun({ azimuthDeg: Number(e.target.value) })}
                className="w-full accent-amber-400"
              />
            </label>
            <label className="block space-y-1">
              <div className="flex justify-between text-neutral-400">
                <span>Elevation</span>
                <span>{sun.elevationDeg}°</span>
              </div>
              <input
                type="range"
                min={5}
                max={85}
                value={sun.elevationDeg}
                onChange={(e) => setSun({ elevationDeg: Number(e.target.value) })}
                className="w-full accent-amber-400"
              />
            </label>
          </section>

          <section className="space-y-2.5 border-t border-neutral-800 pt-4">
            <div className="flex items-center justify-between">
              <span className="text-neutral-200 font-medium">Ambient Occlusion (AO)</span>
              <span
                className={`px-1.5 py-0.5 rounded text-[10px] ${
                  aoPass && !aoMismatch
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : aoPass && aoMismatch
                      ? 'bg-red-500/20 text-red-300'
                      : 'bg-neutral-800 text-neutral-400'
                }`}
              >
                {aoPass ? (aoMismatch ? 'Size Mismatch' : 'Active') : 'No _AO Pass'}
              </span>
            </div>

            <label className="block space-y-1">
              <div className="flex justify-between text-neutral-400">
                <span>AO Multiply</span>
                <span>{shadows.aoOpacity}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={shadows.aoOpacity}
                onChange={(e) => setShadows({ aoOpacity: Number(e.target.value) })}
                className="w-full accent-amber-400"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex justify-between text-neutral-400">
                <span>Cool Sky Shadow Tint</span>
                <span>{shadows.shadowTintBlue}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={shadows.shadowTintBlue}
                onChange={(e) => setShadows({ shadowTintBlue: Number(e.target.value) })}
                className="w-full accent-amber-400"
              />
            </label>
          </section>

          <section className="space-y-2.5 border-t border-neutral-800 pt-4">
            <div className="text-neutral-200 font-medium">Shadows & Atmosphere (Live GPU)</div>
            <label className="block space-y-1">
              <div className="flex justify-between text-neutral-400">
                <span>Grounding Shadow (gelap)</span>
                <span>{shadows.groundingStrength}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={shadows.groundingStrength}
                onChange={(e) => setShadows({ groundingStrength: Number(e.target.value) })}
                className="w-full accent-amber-400"
              />
            </label>
            <label className="block space-y-1">
              <div className="flex justify-between text-neutral-400">
                <span>Sun Wash (terang)</span>
                <span>{shadows.sunWashStrength}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={shadows.sunWashStrength}
                onChange={(e) => setShadows({ sunWashStrength: Number(e.target.value) })}
                className="w-full accent-amber-400"
              />
            </label>
          </section>

          {beforeAfterEnabled && (
            <section className="space-y-2 border-t border-neutral-800 pt-4">
              <div className="flex justify-between text-neutral-400">
                <span>Split Divider</span>
                <span>{Math.round(splitPosition * 100)}%</span>
              </div>
              <input
                type="range"
                min={5}
                max={95}
                value={Math.round(splitPosition * 100)}
                onChange={(e) => setSplitPosition(Number(e.target.value) / 100)}
                className="w-full accent-amber-400"
              />
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
