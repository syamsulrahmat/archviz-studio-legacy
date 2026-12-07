import { Layers, Palette, Trees, Sun, SplitSquareHorizontal, Download } from 'lucide-react';
import { WebGLViewport } from './components/WebGLViewport';
import { useStudioStore } from './store/useStudioStore';

export default function App() {
  const {
    projectName,
    activeTab,
    beforeAfterEnabled,
    splitPosition,
    zoom,
    gpuMaxTextureSize,
    imageWidth,
    imageHeight,
    sun,
    shadows,
    setActiveTab,
    setBeforeAfterEnabled,
    setSplitPosition,
    setSun,
    setShadows,
  } = useStudioStore();

  return (
    <div className="flex flex-col h-screen w-screen bg-neutral-950 text-neutral-100">
      {/* Top Studio Bar */}
      <header className="h-12 px-4 border-b border-neutral-800 bg-neutral-900/90 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="font-semibold tracking-tight text-amber-400">ArchViz Studio</span>
          <span className="text-xs text-neutral-400 border-l border-neutral-700 pl-3">
            {projectName}
            {imageWidth && imageHeight ? ` (${imageWidth}×${imageHeight})` : ''}
          </span>
        </div>

        <div className="flex items-center gap-3 text-xs">
          {gpuMaxTextureSize && (
            <span className="px-2 py-1 rounded bg-neutral-800 text-emerald-400">
              WebGL2 Max: {gpuMaxTextureSize}px
            </span>
          )}
          <span className="px-2 py-1 rounded bg-neutral-800 text-neutral-300">
            {Math.round(zoom * 100)}%
          </span>
          <button
            onClick={() => setBeforeAfterEnabled(!beforeAfterEnabled)}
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
            title="Full 8K Export lands in Phase 1"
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
        <aside className="w-64 border-r border-neutral-800 bg-neutral-900/60 flex flex-col">
          <div className="grid grid-cols-3 border-b border-neutral-800 text-xs">
            <button
              onClick={() => setActiveTab('passes')}
              className={`py-2.5 flex items-center justify-center gap-1.5 ${
                activeTab === 'passes' ? 'bg-neutral-800 text-amber-400' : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              <Layers className="w-3.5 h-3.5" /> Passes
            </button>
            <button
              onClick={() => setActiveTab('materials')}
              className={`py-2.5 flex items-center justify-center gap-1.5 ${
                activeTab === 'materials' ? 'bg-neutral-800 text-amber-400' : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              <Palette className="w-3.5 h-3.5" /> Materials
            </button>
            <button
              onClick={() => setActiveTab('assets')}
              className={`py-2.5 flex items-center justify-center gap-1.5 ${
                activeTab === 'assets' ? 'bg-neutral-800 text-amber-400' : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              <Trees className="w-3.5 h-3.5" /> Assets
            </button>
          </div>

          <div className="p-3 text-xs text-neutral-400 space-y-2">
            {activeTab === 'passes' && (
              <>
                <p className="text-neutral-300 font-medium">D5 Render Passes</p>
                <p>Drop your 8K Beauty render onto the canvas. MaterialID, SkyMask, AO, and Transparent pass slots will activate in Phase 1.</p>
              </>
            )}
            {activeTab === 'materials' && (
              <>
                <p className="text-neutral-300 font-medium">Detected MaterialIDs</p>
                <p>Sunlit-face auto detection & swatch matching (Curves + Highlight Anchor) ready in engine math.</p>
              </>
            )}
            {activeTab === 'assets' && (
              <>
                <p className="text-neutral-300 font-medium">Studio Asset Library</p>
                <p>Skies, Plantation & Entourage with automatic directional cast shadow fall-off (Phase 3).</p>
              </>
            )}
          </div>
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
