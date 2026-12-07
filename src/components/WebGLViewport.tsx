import { useCallback, useEffect, useRef, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { AlertTriangle, Eye, GripVertical, Maximize2, Search, Upload } from 'lucide-react';
import {
  exceedsTextureLimit,
  hasDimensionMismatch,
  LoadedPass,
  PASS_DEFINITIONS,
  PassType,
} from '../engine/passes';
import { createCompositeProgram } from '../engine/webgl/shaders';
import { PreviewMode, ShadowSettings, useStudioStore } from '../store/useStudioStore';

const LOUPE_RADIUS_CSS_PX = 110;
const MIN_ZOOM = 0.05;
const MAX_ZOOM = 64;
const WHEEL_ZOOM_STEP = 1.14;

const UNIFORM_NAMES = [
  'u_baseTex',
  'u_aoTex',
  'u_viewMode',
  'u_isSoloPass',
  'u_scale',
  'u_offset',
  'u_canvasSize',
  'u_imageSize',
  'u_hasAo',
  'u_aoOpacity',
  'u_shadowTintBlue',
  'u_grounding',
  'u_sunWash',
  'u_split',
  'u_beforeAfter',
  'u_loupeActive',
  'u_cursorUv',
  'u_loupeRadius',
] as const;
type UniformName = (typeof UNIFORM_NAMES)[number];

interface GpuResources {
  gl: WebGL2RenderingContext;
  program: WebGLProgram;
  uniforms: Record<UniformName, WebGLUniformLocation | null>;
}

interface CachedTexture {
  passId: number;
  texture: WebGLTexture;
}

/** Everything drawFrame needs, refreshed on every React render so the rAF callback never goes stale. */
interface FrameState {
  passes: Partial<Record<PassType, LoadedPass>>;
  activePassType: PassType | null;
  previewMode: PreviewMode;
  zoom: number;
  shadows: ShadowSettings;
  splitPosition: number;
  beforeAfterEnabled: boolean;
  loupeEnabled: boolean;
}

function computeViewportMetrics(
  canvasW: number,
  canvasH: number,
  imgW: number,
  imgH: number,
  zoom: number
) {
  const canvasAspect = canvasW / Math.max(1, canvasH);
  const imgAspect = imgW / Math.max(1, imgH);
  let fitBaseX = 1;
  let fitBaseY = 1;
  if (imgAspect > canvasAspect) {
    fitBaseY = canvasAspect / imgAspect;
  } else {
    fitBaseX = imgAspect / canvasAspect;
  }
  const sx = zoom * fitBaseX;
  const sy = zoom * fitBaseY;
  const oneToOneZoom = imgW / Math.max(1, canvasW) / fitBaseX;
  const pixelScale = zoom / Math.max(1e-6, oneToOneZoom);
  return { sx, sy, oneToOneZoom, pixelScale };
}

function deviceCanvasSize(canvas: HTMLCanvasElement) {
  const rect = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  return {
    rect,
    dpr,
    w: Math.max(1, Math.floor(rect.width * dpr)),
    h: Math.max(1, Math.floor(rect.height * dpr)),
  };
}

function resolveActivePassType(
  passes: Partial<Record<PassType, LoadedPass>>,
  previewMode: PreviewMode
): PassType | null {
  if (previewMode !== 'composite' && passes[previewMode]) return previewMode;
  return passes.beauty ? 'beauty' : null;
}

export function WebGLViewport() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const gpuRef = useRef<GpuResources | null>(null);
  const texCacheRef = useRef<Map<PassType, CachedTexture>>(new Map());
  const rafRef = useRef(0);

  const panRef = useRef({ x: 0, y: 0 });
  const dragRef = useRef({ active: false, lastX: 0, lastY: 0 });
  const splitDragRef = useRef(false);
  const cursorUvRef = useRef({ x: 0.5, y: 0.5, inside: false });

  const [isDraggingFile, setIsDraggingFile] = useState(false);
  // Bumped when the WebGL context is restored after a loss, to rebuild all GPU resources.
  const [glEpoch, setGlEpoch] = useState(0);
  const [contextLost, setContextLost] = useState(false);

  const {
    passes,
    previewMode,
    zoom,
    pixelScale,
    loupeEnabled,
    viewCommand,
    beforeAfterEnabled,
    splitPosition,
    shadows,
    gpuMaxTextureSize,
    setPreviewMode,
    triggerViewCommand,
    setLoupeEnabled,
    loadFiles,
  } = useStudioStore(
    useShallow((s) => ({
      passes: s.passes,
      previewMode: s.previewMode,
      zoom: s.zoom,
      pixelScale: s.pixelScale,
      loupeEnabled: s.loupeEnabled,
      viewCommand: s.viewCommand,
      beforeAfterEnabled: s.beforeAfterEnabled,
      splitPosition: s.splitPosition,
      shadows: s.shadows,
      gpuMaxTextureSize: s.gpuMaxTextureSize,
      setPreviewMode: s.setPreviewMode,
      triggerViewCommand: s.triggerViewCommand,
      setLoupeEnabled: s.setLoupeEnabled,
      loadFiles: s.loadFiles,
    }))
  );

  const activePassType = resolveActivePassType(passes, previewMode);
  const activePass = activePassType ? passes[activePassType] : undefined;
  const activeTooLarge = exceedsTextureLimit(activePass, gpuMaxTextureSize);
  const hasAnyPass = Object.keys(passes).length > 0;

  const frameStateRef = useRef<FrameState | null>(null);
  frameStateRef.current = {
    passes,
    activePassType,
    previewMode,
    zoom,
    shadows,
    splitPosition,
    beforeAfterEnabled,
    loupeEnabled,
  };

  const drawFrame = useCallback(() => {
    const canvas = canvasRef.current;
    const gpu = gpuRef.current;
    const fs = frameStateRef.current;
    if (!canvas || !gpu || !fs || gpu.gl.isContextLost()) return;
    const { gl, program, uniforms: u } = gpu;

    const { w, h, dpr } = deviceCanvasSize(canvas);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl.viewport(0, 0, w, h);
    gl.clearColor(0.06, 0.06, 0.07, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);

    const store = useStudioStore.getState();
    const meta = fs.activePassType ? fs.passes[fs.activePassType] : undefined;
    const baseEntry = fs.activePassType ? texCacheRef.current.get(fs.activePassType) : undefined;
    if (!meta || !baseEntry) {
      if (store.pixelScale !== null && !meta) store.setPixelScale(null);
      return;
    }

    const { sx, sy, pixelScale: ps } = computeViewportMetrics(w, h, meta.width, meta.height, fs.zoom);
    if (store.pixelScale === null || Math.abs(store.pixelScale - ps) > 1e-4) {
      store.setPixelScale(ps);
    }

    const isSolo = fs.previewMode !== 'composite';
    const aoEntry = texCacheRef.current.get('ao');
    const aoValid =
      !isSolo && Boolean(aoEntry) && !hasDimensionMismatch(fs.passes.ao, meta.width, meta.height);
    const showLoupe = fs.loupeEnabled && cursorUvRef.current.inside;

    gl.useProgram(program);
    gl.uniform1i(u.u_viewMode, 0);
    gl.uniform1i(u.u_isSoloPass, isSolo ? 1 : 0);
    gl.uniform2f(u.u_scale, sx, sy);
    gl.uniform2f(u.u_offset, panRef.current.x, panRef.current.y);
    gl.uniform2f(u.u_canvasSize, w, h);
    gl.uniform2f(u.u_imageSize, meta.width, meta.height);
    gl.uniform1i(u.u_hasAo, aoValid ? 1 : 0);
    gl.uniform1f(u.u_aoOpacity, fs.shadows.aoOpacity / 100);
    gl.uniform1f(u.u_shadowTintBlue, fs.shadows.shadowTintBlue / 100);
    gl.uniform1f(u.u_grounding, fs.shadows.groundingStrength / 100);
    gl.uniform1f(u.u_sunWash, fs.shadows.sunWashStrength / 100);
    gl.uniform1f(u.u_split, fs.splitPosition);
    gl.uniform1i(u.u_beforeAfter, fs.beforeAfterEnabled && !isSolo ? 1 : 0);
    gl.uniform1i(u.u_loupeActive, showLoupe ? 1 : 0);
    gl.uniform2f(u.u_cursorUv, cursorUvRef.current.x, cursorUvRef.current.y);
    gl.uniform1f(u.u_loupeRadius, LOUPE_RADIUS_CSS_PX * dpr);

    // NEAREST magnification for crisp pixel inspection above 150% and always on MaterialID
    const magFilter = fs.activePassType === 'materialId' || ps > 1.5 ? gl.NEAREST : gl.LINEAR;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, baseEntry.texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, magFilter);
    gl.uniform1i(u.u_baseTex, 0);

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, aoValid && aoEntry ? aoEntry.texture : baseEntry.texture);
    gl.uniform1i(u.u_aoTex, 1);

    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }, []);

  /** Coalesces any number of redraw requests into at most one draw per display frame. */
  const requestRender = useCallback(() => {
    if (rafRef.current) return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = 0;
      drawFrame();
    });
  }, [drawFrame]);

  // Redraw after every React render (state change); cheap because it is rAF-coalesced.
  useEffect(() => {
    requestRender();
  });

  useEffect(() => () => cancelAnimationFrame(rafRef.current), []);

  // Initialize WebGL2 context & the single-source-of-truth composite program (re-run after context restore)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true });
    if (!gl) {
      useStudioStore
        .getState()
        .pushLoadErrors(['WebGL2 is not available in this browser. Use a current Chrome or Edge.']);
      return;
    }
    useStudioStore.getState().setGpuMaxTextureSize(gl.getParameter(gl.MAX_TEXTURE_SIZE));

    const program = createCompositeProgram(gl);
    const uniforms = Object.fromEntries(
      UNIFORM_NAMES.map((name) => [name, gl.getUniformLocation(program, name)])
    ) as Record<UniformName, WebGLUniformLocation | null>;

    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );
    const loc = gl.getAttribLocation(program, 'a_pos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    // Keep file pixel values untouched on upload (matches RAW_BITMAP_OPTIONS used for decoding)
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);

    gpuRef.current = { gl, program, uniforms };
    texCacheRef.current.clear();
    setContextLost(false);

    const onLost = (e: Event) => {
      e.preventDefault(); // allow the browser to restore the context
      gpuRef.current = null;
      texCacheRef.current.clear();
      setContextLost(true);
    };
    const onRestored = () => setGlEpoch((n) => n + 1);
    canvas.addEventListener('webglcontextlost', onLost);
    canvas.addEventListener('webglcontextrestored', onRestored);

    return () => {
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      if (!gl.isContextLost()) {
        for (const entry of texCacheRef.current.values()) gl.deleteTexture(entry.texture);
        gl.deleteBuffer(buf);
        gl.deleteVertexArray(vao);
        gl.deleteProgram(program);
      }
      texCacheRef.current.clear();
      gpuRef.current = null;
    };
  }, [glEpoch]);

  // Keep GPU textures in sync with loaded passes; free VRAM as soon as a texture is not needed
  useEffect(() => {
    const gpu = gpuRef.current;
    if (!gpu) return;
    const { gl } = gpu;
    const cache = texCacheRef.current;

    const needed = new Set<PassType>();
    if (passes.beauty) needed.add('beauty');
    if (passes.ao) needed.add('ao');
    if (activePassType) needed.add(activePassType);

    for (const [type, cached] of cache.entries()) {
      const current = passes[type];
      if (!current || current.id !== cached.passId || !needed.has(type)) {
        gl.deleteTexture(cached.texture);
        cache.delete(type);
      }
    }

    for (const type of needed) {
      const pass = passes[type];
      if (!pass || cache.has(type) || exceedsTextureLimit(pass, gpuMaxTextureSize)) continue;
      const texture = gl.createTexture();
      if (!texture) continue;
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pass.bitmap);
      gl.generateMipmap(gl.TEXTURE_2D);
      cache.set(type, { passId: pass.id, texture });
    }

    requestRender();
  }, [passes, activePassType, gpuMaxTextureSize, glEpoch, requestRender]);

  // Execute declarative Fit / 1:1 (100%) view commands
  useEffect(() => {
    if (!viewCommand) return;
    const canvas = canvasRef.current;
    const { passes: ps, previewMode: pm, zoom: currentZoom, setZoom } = useStudioStore.getState();
    const type = resolveActivePassType(ps, pm);
    const meta = type ? ps[type] : undefined;
    if (!canvas || !meta) return;

    if (viewCommand.type === 'fit') {
      panRef.current = { x: 0, y: 0 };
      setZoom(0.95);
    } else {
      const { w, h } = deviceCanvasSize(canvas);
      const { oneToOneZoom } = computeViewportMetrics(w, h, meta.width, meta.height, currentZoom);
      const next = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, oneToOneZoom));
      // Preserve the image point currently at the viewport center
      const ratio = next / Math.max(1e-6, currentZoom);
      panRef.current = { x: panRef.current.x * ratio, y: panRef.current.y * ratio };
      setZoom(next);
    }
    requestRender();
  }, [viewCommand, requestRender]);

  // Responsive redraw on container resize
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => requestRender());
    ro.observe(el);
    return () => ro.disconnect();
  }, [requestRender]);

  // Cursor-centered wheel zoom. Registered natively with passive:false because React's onWheel is
  // passive and cannot preventDefault (which would let Ctrl+wheel zoom the whole page).
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const canvas = canvasRef.current;
      const { passes: ps, previewMode: pm, zoom: currentZoom, setZoom } = useStudioStore.getState();
      if (!canvas || !resolveActivePassType(ps, pm)) return;
      const rect = canvas.getBoundingClientRect();
      const mx = (e.clientX - rect.left) / Math.max(1, rect.width);
      const my = (e.clientY - rect.top) / Math.max(1, rect.height);
      const factor = e.deltaY < 0 ? WHEEL_ZOOM_STEP : 1 / WHEEL_ZOOM_STEP;
      const next = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, currentZoom * factor));
      const ratio = next / Math.max(1e-6, currentZoom);
      // Keep the image UV under the cursor fixed
      panRef.current = {
        x: (mx - 0.5) * (1 - ratio) + ratio * panRef.current.x,
        y: (my - 0.5) * (1 - ratio) + ratio * panRef.current.y,
      };
      cursorUvRef.current = { x: mx, y: my, inside: true };
      setZoom(next);
      requestRender();
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [requestRender]);

  const handleFileInput = (files: FileList | null | undefined) => {
    if (files?.length) void loadFiles(files);
  };

  return (
    <div
      ref={containerRef}
      className="relative flex-1 bg-neutral-950 overflow-hidden select-none"
      onDragOver={(e) => {
        e.preventDefault();
        setIsDraggingFile(true);
      }}
      onDragLeave={(e) => {
        const next = e.relatedTarget as Node | null;
        if (!next || !e.currentTarget.contains(next)) {
          setIsDraggingFile(false);
        }
      }}
      onDrop={(e) => {
        e.preventDefault();
        setIsDraggingFile(false);
        handleFileInput(e.dataTransfer.files);
      }}
      onMouseDown={(e) => {
        if (splitDragRef.current || e.button !== 0) return;
        dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
      }}
      onMouseMove={(e) => {
        if (!canvasRef.current) return;
        const rect = canvasRef.current.getBoundingClientRect();
        cursorUvRef.current = {
          x: (e.clientX - rect.left) / Math.max(1, rect.width),
          y: (e.clientY - rect.top) / Math.max(1, rect.height),
          inside: true,
        };

        if (splitDragRef.current) {
          useStudioStore
            .getState()
            .setSplitPosition((e.clientX - rect.left) / Math.max(1, rect.width));
          return;
        }

        if (dragRef.current.active) {
          panRef.current.x += (e.clientX - dragRef.current.lastX) / Math.max(1, rect.width);
          panRef.current.y += (e.clientY - dragRef.current.lastY) / Math.max(1, rect.height);
          dragRef.current.lastX = e.clientX;
          dragRef.current.lastY = e.clientY;
          requestRender();
          return;
        }

        if (loupeEnabled) requestRender();
      }}
      onMouseUp={() => {
        dragRef.current.active = false;
        splitDragRef.current = false;
      }}
      onMouseLeave={() => {
        dragRef.current.active = false;
        splitDragRef.current = false;
        cursorUvRef.current.inside = false;
        if (loupeEnabled) requestRender();
      }}
    >
      <canvas
        ref={canvasRef}
        className={`w-full h-full block ${
          loupeEnabled ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing'
        }`}
      />

      {/* GPU limit / context-loss warnings */}
      {(activeTooLarge || contextLost) && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="flex items-start gap-2 max-w-md px-4 py-3 rounded-xl bg-neutral-900/95 border border-red-500/40 text-xs text-red-200 shadow-2xl">
            <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            {contextLost ? (
              <span>GPU context lost (VRAM pressure or driver reset). Restoring…</span>
            ) : (
              <span>
                {activePass?.name} is {activePass?.width}×{activePass?.height}, larger than this
                GPU's texture limit ({gpuMaxTextureSize}px). Use a GPU/browser with a higher
                limit, or a smaller render.
              </span>
            )}
          </div>
        </div>
      )}

      {/* Solo Pass Banner when inspecting MaterialID / AO / SkyMask / etc. */}
      {previewMode !== 'composite' && activePass && (
        <div className="absolute top-3 left-3 flex items-center gap-2 px-3 py-1.5 rounded-lg bg-neutral-900/90 border border-amber-500/40 text-xs shadow-lg backdrop-blur">
          <Eye className="w-3.5 h-3.5 text-amber-400" />
          <span className="text-neutral-200">
            Solo Pass:{' '}
            <strong className="text-amber-400">{PASS_DEFINITIONS[previewMode].shortLabel}</strong>
          </span>
          {passes.beauty && (
            <button
              onClick={() => setPreviewMode('composite')}
              className="ml-1 px-2 py-0.5 rounded bg-amber-500 text-neutral-950 font-medium hover:bg-amber-400 transition"
            >
              Back to Composite
            </button>
          )}
        </div>
      )}

      {/* Floating Navigation HUD: Fit, 1:1 (100%), and 1:1 Pixel Loupe */}
      {activePass && (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-neutral-900/90 border border-neutral-800 text-xs shadow-xl backdrop-blur">
          <button
            onClick={() => triggerViewCommand('fit')}
            title="Fit full render in viewport"
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 transition"
          >
            <Maximize2 className="w-3.5 h-3.5 text-amber-400" />
            Fit
          </button>
          <button
            onClick={() => triggerViewCommand('1:1')}
            title="1:1 native pixel resolution (100%)"
            className={`px-2.5 py-1 rounded-lg font-medium transition ${
              pixelScale !== null && Math.abs(pixelScale - 1) < 0.03
                ? 'bg-amber-500 text-neutral-950'
                : 'bg-neutral-800 hover:bg-neutral-700 text-neutral-200'
            }`}
          >
            1:1 (100%)
          </button>
          <div className="w-px h-4 bg-neutral-700 mx-0.5" />
          <button
            onClick={() => setLoupeEnabled(!loupeEnabled)}
            title="Toggle real-time 1:1 GPU Pixel Loupe"
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-medium transition ${
              loupeEnabled
                ? 'bg-amber-500 text-neutral-950'
                : 'bg-neutral-800 hover:bg-neutral-700 text-neutral-200'
            }`}
          >
            <Search className="w-3.5 h-3.5" />
            1:1 Loupe
          </button>
        </div>
      )}

      {/* Interactive Draggable Before / After Split Line */}
      {beforeAfterEnabled && previewMode === 'composite' && activePass && (
        <div
          className="absolute top-0 bottom-0 -translate-x-1/2 w-5 cursor-ew-resize flex items-center justify-center group"
          style={{ left: `${splitPosition * 100}%` }}
          onMouseDown={(e) => {
            e.stopPropagation();
            dragRef.current.active = false;
            splitDragRef.current = true;
          }}
        >
          <div className="w-0.5 h-full bg-amber-400/90 shadow" />
          <div className="absolute top-3 right-3.5 px-1.5 py-0.5 rounded bg-neutral-950/80 border border-neutral-800 text-[10px] font-medium tracking-wider text-neutral-300 pointer-events-none">
            BEFORE
          </div>
          <div className="absolute top-3 left-3.5 px-1.5 py-0.5 rounded bg-neutral-950/80 border border-amber-500/40 text-[10px] font-medium tracking-wider text-amber-300 pointer-events-none">
            AFTER
          </div>
          <div className="absolute w-6 h-10 rounded-full bg-amber-400 text-neutral-950 shadow-lg flex items-center justify-center group-hover:scale-105 transition">
            <GripVertical className="w-3.5 h-3.5" />
          </div>
        </div>
      )}

      {/* Drag-over Drop Overlay when passes are already loaded */}
      {hasAnyPass && isDraggingFile && (
        <div className="pointer-events-none absolute inset-3 rounded-2xl border-2 border-dashed border-amber-400 bg-amber-500/10 flex items-center justify-center backdrop-blur-[1px]">
          <div className="px-6 py-4 rounded-xl bg-neutral-900/95 border border-amber-500/40 text-sm font-medium text-amber-300 shadow-2xl">
            Drop D5 Render Passes (Beauty, _MaterialID, _AO, _SkyMask, _Trans…)
          </div>
        </div>
      )}

      {/* Empty State Multi-Pass Drop Zone */}
      {!hasAnyPass && (
        <label className="absolute inset-0 flex flex-col items-center justify-center gap-3 cursor-pointer">
          <div
            className={`flex flex-col items-center gap-3 px-10 py-8 rounded-2xl border-2 border-dashed transition ${
              isDraggingFile
                ? 'border-amber-400 bg-amber-500/10'
                : 'border-neutral-700 bg-neutral-900/60 hover:border-neutral-500'
            }`}
          >
            <Upload className="w-10 h-10 text-amber-400" />
            <div className="text-base font-medium text-neutral-100">
              Drop 8K D5 Render + Passes (.png / .jpg) here
            </div>
            <div className="text-xs text-neutral-400 text-center max-w-md">
              Drop single Beauty render or multiple D5 passes at once (
              <code className="text-amber-300">_MaterialID</code>,{' '}
              <code className="text-amber-300">_AO</code>,{' '}
              <code className="text-amber-300">_SkyMask</code>,{' '}
              <code className="text-amber-300">_Trans</code>,{' '}
              <code className="text-amber-300">_Normal</code>,{' '}
              <code className="text-amber-300">_Depth</code>) — 100% local GPU VRAM
            </div>
          </div>
          <input
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => {
              handleFileInput(e.target.files);
              e.target.value = '';
            }}
          />
        </label>
      )}
    </div>
  );
}
