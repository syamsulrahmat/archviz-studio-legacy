export const COMPOSITE_VERTEX_SHADER = `#version 300 es
in vec2 a_pos;
out vec2 v_uv;
void main() {
  v_uv = vec2(a_pos.x * 0.5 + 0.5, 0.5 - a_pos.y * 0.5);
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`;

/**
 * Single Source of Truth GLSL Composite Pipeline.
 * Shared between the 60 FPS interactive WebGL2 viewport (u_viewMode == 0)
 * and full-resolution 8K offscreen framebuffer export (u_viewMode == 1).
 */
export const COMPOSITE_FRAGMENT_SHADER = `#version 300 es
precision highp float;

in vec2 v_uv;

uniform sampler2D u_baseTex;
uniform sampler2D u_aoTex;

uniform int u_viewMode;       // 0 = interactive viewport, 1 = 1:1 full-frame export
uniform int u_isSoloPass;     // 1 = inspecting a raw auxiliary pass without grading
uniform vec2 u_scale;
uniform vec2 u_offset;
uniform vec2 u_canvasSize;
uniform vec2 u_imageSize;

uniform int u_hasAo;
uniform float u_aoOpacity;      // 0..1
uniform float u_shadowTintBlue; // 0..1
uniform float u_grounding;      // 0..1
uniform float u_sunWash;        // 0..1

uniform float u_split;          // 0..1
uniform int u_beforeAfter;      // 0 or 1

uniform int u_loupeActive;      // 0 or 1
uniform vec2 u_cursorUv;        // normalized canvas cursor position (0..1)
uniform float u_loupeRadius;    // lens radius in device pixels (CSS radius x devicePixelRatio)

out vec4 outColor;

vec3 evaluatePixel(vec2 uv, bool applyGrading) {
  vec4 base = texture(u_baseTex, uv);
  if (u_isSoloPass == 1 || !applyGrading) {
    return base.rgb;
  }

  vec3 graded = base.rgb;

  // Ambient Occlusion Pass: Multiply darkening + optional Cool Sky Shadow Tint in crevices
  if (u_hasAo == 1 && u_aoOpacity > 0.0) {
    vec3 aoRgb = texture(u_aoTex, uv).rgb;
    float aoLuma = dot(aoRgb, vec3(0.299, 0.587, 0.114));
    float occ = clamp(1.0 - aoLuma, 0.0, 1.0);
    vec3 tintWeights = vec3(
      1.0 + 0.18 * u_shadowTintBlue,
      1.0 + 0.06 * u_shadowTintBlue,
      1.0 - 0.15 * u_shadowTintBlue
    );
    vec3 aoMult = clamp(1.0 - occ * u_aoOpacity * tintWeights, 0.0, 1.0);
    graded *= aoMult;
  }

  // Subtle grounding gradient at bottom & warm sun wash at top
  float groundFactor = smoothstep(0.6, 1.0, uv.y) * u_grounding * 0.25;
  float washFactor = smoothstep(0.5, 0.0, uv.y) * u_sunWash * 0.12;
  graded = graded * (1.0 - groundFactor) + vec3(1.0, 0.96, 0.88) * washFactor;

  return clamp(graded, 0.0, 1.0);
}

void main() {
  if (u_viewMode == 1) {
    outColor = vec4(evaluatePixel(v_uv, true), 1.0);
    return;
  }

  bool applyGrading = !(u_beforeAfter == 1 && v_uv.x < u_split);

  // 1:1 GPU Pixel Loupe (lens rendering exact 1:1 native 8K pixels)
  if (u_loupeActive == 1) {
    vec2 cursorImgUv = (u_cursorUv - 0.5 - u_offset) / u_scale + 0.5;
    if (
      cursorImgUv.x >= 0.0 && cursorImgUv.x <= 1.0 &&
      cursorImgUv.y >= 0.0 && cursorImgUv.y <= 1.0
    ) {
      vec2 deltaPx = (v_uv - u_cursorUv) * u_canvasSize;
      float distPx = length(deltaPx);
      float LOUPE_RADIUS = u_loupeRadius;

      if (distPx <= LOUPE_RADIUS) {
        if (distPx >= LOUPE_RADIUS - 2.0) {
          outColor = vec4(0.96, 0.62, 0.04, 1.0);
          return;
        }
        if (distPx >= LOUPE_RADIUS - 3.0) {
          outColor = vec4(0.08, 0.08, 0.09, 1.0);
          return;
        }
        vec2 loupeUv = cursorImgUv + deltaPx / max(u_imageSize, vec2(1.0));
        if (loupeUv.x < 0.0 || loupeUv.x > 1.0 || loupeUv.y < 0.0 || loupeUv.y > 1.0) {
          outColor = vec4(0.06, 0.06, 0.07, 1.0);
        } else {
          outColor = vec4(evaluatePixel(loupeUv, applyGrading), 1.0);
        }
        return;
      }
    }
  }

  vec2 uv = (v_uv - 0.5 - u_offset) / u_scale + 0.5;
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) {
    outColor = vec4(0.06, 0.06, 0.07, 1.0);
    return;
  }

  outColor = vec4(evaluatePixel(uv, applyGrading), 1.0);
}`;

function compileShader(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) {
    throw new Error('Failed to allocate WebGL2 shader');
  }
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(shader) ?? 'Unknown shader compile error';
    gl.deleteShader(shader);
    throw new Error(`WebGL2 shader compile failed: ${info}`);
  }
  return shader;
}

export function createCompositeProgram(gl: WebGL2RenderingContext): WebGLProgram {
  const vs = compileShader(gl, gl.VERTEX_SHADER, COMPOSITE_VERTEX_SHADER);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, COMPOSITE_FRAGMENT_SHADER);
  const program = gl.createProgram();
  if (!program) {
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    throw new Error('Failed to allocate WebGL2 program');
  }
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const info = gl.getProgramInfoLog(program) ?? 'Unknown program link error';
    gl.deleteProgram(program);
    throw new Error(`WebGL2 program link failed: ${info}`);
  }
  return program;
}
