import React, { useLayoutEffect, useRef } from "react";

export interface DotPulseEvent {
  /** World-space origin of the ripple on the infinite spatial canvas. */
  readonly x: number;
  readonly y: number;
  /** Video timestamp (in seconds) when the ripple fires. */
  readonly triggerSec: number;
  /** RGB triplet (0..1) of the ripple tint (e.g. vermilion, emerald, crimson). */
  readonly color: readonly [number, number, number];
  /** Peak intensity (0..1). */
  readonly strength?: number;
}

const VERT_SRC = `#version 300 es
in vec2 a_pos;
out vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

/**
 * Custom GLSL WebGL2 Fragment Shader — Living Dot-Matrix Light Field.
 *
 * Combines 4 subtle, entrancing generative layers across the world-space dot grid:
 *  1. Organic "oozing" FBM noise pools slowly breathing through the lattice
 *  2. Dual counter-rotating logarithmic spiral interference waves
 *  3. Diagonal gentle aurora sweep bands drifting through the matrix
 *  4. Narrative-triggered semantic radial ripples (vermilion / emerald / crimson)
 *
 * Tuned to a calm, refined obsidian luminosity envelope so foreground content
 * remains effortlessly crisp while the field is constantly, subtly mesmerizing.
 */
const FRAG_SRC = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 outColor;

uniform vec2 u_res;
uniform vec2 u_cam;
uniform float u_zoom;
uniform float u_time;
uniform vec3 u_moodColor;
uniform vec2 u_focalWorld;
uniform vec4 u_pulses[4];      // xy = world pos, z = ageSec, w = strength
uniform vec3 u_pulseColors[4]; // rgb 0..1

// Smooth 2D value noise + FBM for organic "oozing" light pools
float hash21(vec2 p) {
  p = fract(p * vec2(234.34, 435.345));
  p += dot(p, p + 34.23);
  return fract(p.x * p.y);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float amp = 0.52;
  mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
  for (int i = 0; i < 4; i++) {
    v += amp * vnoise(p);
    p = rot * p * 1.92 + vec2(13.7, 7.3);
    amp *= 0.5;
  }
  return v;
}

void main() {
  // Screen pixel coordinates (origin top-left to match DOM world plane)
  vec2 screenPx = vec2(v_uv.x * u_res.x, (1.0 - v_uv.y) * u_res.y);

  // Map screen pixel back to world-space coordinates honoring camera pan & zoom
  vec2 centered = (screenPx - u_res * 0.5) / max(0.001, u_zoom) + u_res * 0.5;
  vec2 worldPx = centered + u_cam;

  // Dot lattice cell (spacing = 40px in world space for silky spatial density)
  float spacing = 40.0;
  vec2 cellIdx = floor(worldPx / spacing);
  vec2 cellCenter = (cellIdx + 0.5) * spacing;
  float distToDot = length(worldPx - cellCenter);

  // Evaluate ALL fields at cellCenter so each dot acts as an individual micro-LED!
  float t = u_time;

  // 1. Oozing organic domain-warped FBM breathing pools
  vec2 q = cellCenter * 0.0018;
  vec2 warp = vec2(
    fbm(q + vec2(t * 0.085, -t * 0.05)),
    fbm(q + vec2(-t * 0.06, t * 0.09) + vec2(4.2, 1.9))
  );
  float ooze = fbm(q * 1.35 + warp * 1.45 + vec2(t * 0.04, t * 0.03));
  ooze = smoothstep(0.36, 0.78, ooze);

  // 2. Subtle counter-rotating spiral interference centered around current station focal point
  vec2 rel = cellCenter - u_focalWorld;
  float r = length(rel);
  float theta = atan(rel.y, rel.x);
  float spiralA = sin(r * 0.0115 - t * 1.25 + theta * 2.0);
  float spiralB = sin(r * 0.0085 - t * 0.82 - theta * 3.0 + 1.4);
  float spiral = pow(max(0.0, (spiralA * 0.55 + spiralB * 0.45) * 0.5 + 0.5), 3.4);
  // Gently taper spiral energy softly over distance
  float spiralMask = exp(-r * 0.00055) * smoothstep(45.0, 220.0, r);
  float spiralGlow = spiral * spiralMask;

  // 3. Slow sweeping luminous ribbon gliding diagonally across the grid
  float sweepCoord = (cellCenter.x * 0.65 + cellCenter.y * 0.76) * 0.0028 - t * 0.34;
  float sweep = pow(max(0.0, sin(sweepCoord) * 0.5 + 0.5), 9.0) * 0.65;

  // 4. Narrative-triggered semantic radial ripples
  vec3 pulseAccum = vec3(0.0);
  float pulseBoost = 0.0;
  for (int i = 0; i < 4; i++) {
    float age = u_pulses[i].z;
    float strength = u_pulses[i].w;
    if (age >= 0.0 && age < 4.5 && strength > 0.001) {
      float pr = length(cellCenter - u_pulses[i].xy);
      float waveRadius = age * 460.0;
      float ring = exp(-pow((pr - waveRadius) / 140.0, 2.0));
      float decay = exp(-age * 0.95) * smoothstep(0.0, 0.14, age);
      float w = ring * decay * strength;
      pulseAccum += u_pulseColors[i] * w;
      pulseBoost += w;
    }
  }

  // Combine ambient energy cleanly (kept refined so content stays ultra-legible)
  float energy = clamp(ooze * 0.58 + spiralGlow * 0.65 + sweep * 0.5 + pulseBoost * 0.95, 0.0, 1.35);

  // Subtle calm vignette + quiet hush in the top caption zone (v_uv.y near 1.0)
  vec2 vigUv = (v_uv - 0.5) * vec2(1.15, 1.0);
  float vig = 1.0 - dot(vigUv, vigUv) * 0.36;
  float captionQuiet = mix(0.28, 1.0, smoothstep(0.96, 0.84, v_uv.y));

  // Dot radius breathes subtly with light energy (1.25px resting -> 2.55px crest)
  float dotRadius = 1.25 + clamp(energy, 0.0, 1.0) * 1.35;
  float dotCore = 1.0 - smoothstep(dotRadius - 0.65, dotRadius + 0.65, distToDot);
  // Whisper-soft micro-halo around energized dots
  float dotHalo = exp(-distToDot * distToDot / (12.0 + energy * 24.0)) * energy * 0.22;

  // Base resting matte obsidian canvas + living dot tint
  vec3 baseBg = vec3(0.0706, 0.0706, 0.0706); // #121212
  vec3 neutralDot = vec3(0.949, 0.949, 0.941); // #f2f2f0

  // Blend neutral ivory dots with subtle station mood color & vivid narrative ripples
  vec3 ambientTint = mix(neutralDot * 0.24, mix(neutralDot * 0.52, u_moodColor, 0.68), clamp(ooze * 0.6 + spiralGlow * 0.9 + sweep * 0.7, 0.0, 1.0));
  vec3 dotColor = ambientTint + pulseAccum * 1.15;

  float dotAlpha = (0.095 + energy * 0.48) * vig * captionQuiet;
  vec3 col = baseBg + dotColor * (dotCore * dotAlpha + dotHalo * vig * captionQuiet);

  outColor = vec4(col, 1.0);
}
`;

interface GlState {
  gl: WebGL2RenderingContext;
  program: WebGLProgram;
  uRes: WebGLUniformLocation | null;
  uCam: WebGLUniformLocation | null;
  uZoom: WebGLUniformLocation | null;
  uTime: WebGLUniformLocation | null;
  uMoodColor: WebGLUniformLocation | null;
  uFocalWorld: WebGLUniformLocation | null;
  uPulses: WebGLUniformLocation | null;
  uPulseColors: WebGLUniformLocation | null;
  vao: WebGLVertexArrayObject | null;
}

function compileShader(
  gl: WebGL2RenderingContext,
  type: number,
  src: string,
): WebGLShader {
  const sh = gl.createShader(type);
  if (!sh) throw new Error("Failed to create WebGL shader");
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(sh);
    gl.deleteShader(sh);
    throw new Error(`Shader compile error: ${info}`);
  }
  return sh;
}

export const LivingDotField: React.FC<{
  width: number;
  height: number;
  camX: number;
  camY: number;
  zoom: number;
  timeSec: number;
  moodColor: readonly [number, number, number];
  focalWorld: readonly [number, number];
  pulses: readonly DotPulseEvent[];
}> = ({
  width,
  height,
  camX,
  camY,
  zoom,
  timeSec,
  moodColor,
  focalWorld,
  pulses,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const glRef = useRef<GlState | null>(null);

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext("webgl2", {
      antialias: false,
      alpha: false,
      preserveDrawingBuffer: true,
    });
    if (!gl) return;

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(`Program link error: ${gl.getProgramInfoLog(program)}`);
    }

    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW,
    );
    const loc = gl.getAttribLocation(program, "a_pos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    glRef.current = {
      gl,
      program,
      uRes: gl.getUniformLocation(program, "u_res"),
      uCam: gl.getUniformLocation(program, "u_cam"),
      uZoom: gl.getUniformLocation(program, "u_zoom"),
      uTime: gl.getUniformLocation(program, "u_time"),
      uMoodColor: gl.getUniformLocation(program, "u_moodColor"),
      uFocalWorld: gl.getUniformLocation(program, "u_focalWorld"),
      uPulses: gl.getUniformLocation(program, "u_pulses"),
      uPulseColors: gl.getUniformLocation(program, "u_pulseColors"),
      vao,
    };

    return () => {
      gl.deleteBuffer(buf);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      glRef.current = null;
    };
  }, [width, height]);

  useLayoutEffect(() => {
    const st = glRef.current;
    if (!st) return;
    const { gl } = st;

    gl.viewport(0, 0, width, height);
    gl.useProgram(st.program);
    gl.bindVertexArray(st.vao);

    gl.uniform2f(st.uRes, width, height);
    gl.uniform2f(st.uCam, camX, camY);
    gl.uniform1f(st.uZoom, zoom);
    gl.uniform1f(st.uTime, timeSec);
    gl.uniform3f(st.uMoodColor, moodColor[0], moodColor[1], moodColor[2]);
    gl.uniform2f(st.uFocalWorld, focalWorld[0], focalWorld[1]);

    // Pack up to 4 active/recent pulse ripples into uniform arrays
    const pulseVecs = new Float32Array(16);
    const pulseCols = new Float32Array(12);
    for (let i = 0; i < 4; i++) {
      const p = pulses[i];
      if (p) {
        pulseVecs[i * 4 + 0] = p.x;
        pulseVecs[i * 4 + 1] = p.y;
        pulseVecs[i * 4 + 2] = timeSec - p.triggerSec;
        pulseVecs[i * 4 + 3] = p.strength ?? 0.9;
        pulseCols[i * 3 + 0] = p.color[0];
        pulseCols[i * 3 + 1] = p.color[1];
        pulseCols[i * 3 + 2] = p.color[2];
      } else {
        pulseVecs[i * 4 + 2] = -1.0;
        pulseVecs[i * 4 + 3] = 0.0;
      }
    }

    gl.uniform4fv(st.uPulses, pulseVecs);
    gl.uniform3fv(st.uPulseColors, pulseCols);

    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }, [
    width,
    height,
    camX,
    camY,
    zoom,
    timeSec,
    moodColor,
    focalWorld,
    pulses,
  ]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      style={{
        position: "absolute",
        inset: 0,
        width,
        height,
        display: "block",
        pointerEvents: "none",
      }}
    />
  );
};
