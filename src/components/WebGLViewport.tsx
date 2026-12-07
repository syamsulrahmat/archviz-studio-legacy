import { useEffect, useRef, useState } from 'react';
import { Upload } from 'lucide-react';
import { useStudioStore } from '../store/useStudioStore';

const VERTEX_SHADER = `#version 300 es
in vec2 a_pos;
out vec2 v_uv;
void main() {
  v_uv = vec2(a_pos.x * 0.5 + 0.5, 0.5 - a_pos.y * 0.5);
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`;

const FRAGMENT_SHADER = `#version 300 es
precision highp float;
in vec2 v_uv;
uniform sampler2D u_tex;
uniform vec2 u_scale;
uniform vec2 u_offset;
uniform float u_grounding;
uniform float u_sunWash;
uniform float u_split;
uniform int u_beforeAfter;
out vec4 outColor;

void main() {
  vec2 uv = (v_uv - 0.5 - u_offset) / u_scale + 0.5;
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) {
    outColor = vec4(0.06, 0.06, 0.07, 1.0);
    return;
  }
  vec4 base = texture(u_tex, uv);
  vec3 graded = base.rgb;

  // Subtle grounding gradient at bottom & warm sun wash at top
  float groundFactor = smoothstep(0.6, 1.0, uv.y) * u_grounding * 0.25;
  float washFactor = smoothstep(0.5, 0.0, uv.y) * u_sunWash * 0.12;
  graded = graded * (1.0 - groundFactor) + vec3(1.0, 0.96, 0.88) * washFactor;

  if (u_beforeAfter == 1 && v_uv.x < u_split) {
    outColor = vec4(base.rgb, 1.0);
  } else {
    outColor = vec4(clamp(graded, 0.0, 1.0), 1.0);
  }
}`;

export function WebGLViewport() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const glRef = useRef<WebGL2RenderingContext | null>(null);
  const programRef = useRef<WebGLProgram | null>(null);
  const texRef = useRef<WebGLTexture | null>(null);
  const panRef = useRef({ x: 0, y: 0 });
  const dragRef = useRef<{ active: boolean; lastX: number; lastY: number }>({
    active: false,
    lastX: 0,
    lastY: 0,
  });

  const [isDraggingFile, setIsDraggingFile] = useState(false);

  const {
    beautyUrl,
    imageWidth,
    imageHeight,
    zoom,
    beforeAfterEnabled,
    splitPosition,
    shadows,
    setZoom,
    setGpuMaxTextureSize,
    setBeautyImage,
  } = useStudioStore();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true });
    if (!gl) return;
    glRef.current = gl;
    setGpuMaxTextureSize(gl.getParameter(gl.MAX_TEXTURE_SIZE));

    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type)!;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      return sh;
    };

    const prog = gl.createProgram()!;
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERTEX_SHADER));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAGMENT_SHADER));
    gl.linkProgram(prog);
    programRef.current = prog;

    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );
    const loc = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  }, [setGpuMaxTextureSize]);

  useEffect(() => {
    if (!beautyUrl || !glRef.current) return;
    const gl = glRef.current;
    const img = new Image();
    img.onload = () => {
      if (texRef.current) gl.deleteTexture(texRef.current);
      const tex = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.generateMipmap(gl.TEXTURE_2D);
      texRef.current = tex;
      renderFrame();
    };
    img.src = beautyUrl;
  }, [beautyUrl]);

  const renderFrame = () => {
    const canvas = canvasRef.current;
    const gl = glRef.current;
    const prog = programRef.current;
    if (!canvas || !gl || !prog || !texRef.current || !imageWidth || !imageHeight) return;

    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const w = Math.max(1, Math.floor(rect.width * dpr));
    const h = Math.max(1, Math.floor(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }

    gl.viewport(0, 0, w, h);
    gl.clearColor(0.06, 0.06, 0.07, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);

    gl.useProgram(prog);
    const canvasAspect = w / h;
    const imgAspect = imageWidth / imageHeight;
    let sx = zoom;
    let sy = zoom;
    if (imgAspect > canvasAspect) {
      sy = (zoom * canvasAspect) / imgAspect;
    } else {
      sx = (zoom * imgAspect) / canvasAspect;
    }

    gl.uniform2f(gl.getUniformLocation(prog, 'u_scale'), sx, sy);
    gl.uniform2f(gl.getUniformLocation(prog, 'u_offset'), panRef.current.x, panRef.current.y);
    gl.uniform1f(gl.getUniformLocation(prog, 'u_grounding'), shadows.groundingStrength / 100);
    gl.uniform1f(gl.getUniformLocation(prog, 'u_sunWash'), shadows.sunWashStrength / 100);
    gl.uniform1f(gl.getUniformLocation(prog, 'u_split'), splitPosition);
    gl.uniform1i(gl.getUniformLocation(prog, 'u_beforeAfter'), beforeAfterEnabled ? 1 : 0);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texRef.current);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  };

  useEffect(() => {
    renderFrame();
  }, [zoom, beforeAfterEnabled, splitPosition, shadows, imageWidth, imageHeight]);

  const handleFile = (file: File) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      panRef.current = { x: 0, y: 0 };
      setZoom(0.95);
      setBeautyImage(url, img.naturalWidth, img.naturalHeight, file.name);
    };
    img.src = url;
  };

  return (
    <div
      className="relative flex-1 bg-neutral-950 overflow-hidden"
      onDragOver={(e) => {
        e.preventDefault();
        setIsDraggingFile(true);
      }}
      onDragLeave={() => setIsDraggingFile(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDraggingFile(false);
        const file = e.dataTransfer.files?.[0];
        if (file && file.type.startsWith('image/')) handleFile(file);
      }}
      onWheel={(e) => {
        e.preventDefault();
        const factor = e.deltaY < 0 ? 1.12 : 0.89;
        setZoom(zoom * factor);
      }}
      onMouseDown={(e) => {
        dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
      }}
      onMouseMove={(e) => {
        if (!dragRef.current.active || !canvasRef.current) return;
        const rect = canvasRef.current.getBoundingClientRect();
        panRef.current.x += (e.clientX - dragRef.current.lastX) / rect.width;
        panRef.current.y += (e.clientY - dragRef.current.lastY) / rect.height;
        dragRef.current.lastX = e.clientX;
        dragRef.current.lastY = e.clientY;
        renderFrame();
      }}
      onMouseUp={() => {
        dragRef.current.active = false;
      }}
      onMouseLeave={() => {
        dragRef.current.active = false;
      }}
    >
      <canvas ref={canvasRef} className="w-full h-full block cursor-grab active:cursor-grabbing" />

      {beforeAfterEnabled && beautyUrl && (
        <div
          className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-amber-400/90 shadow"
          style={{ left: `${splitPosition * 100}%` }}
        />
      )}

      {!beautyUrl && (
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
              Drop 8K D5 Render (.png / .jpg) here
            </div>
            <div className="text-xs text-neutral-400">
              100% local GPU WebGL2 preview — zero upload delay
            </div>
          </div>
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFile(f);
            }}
          />
        </label>
      )}
    </div>
  );
}
