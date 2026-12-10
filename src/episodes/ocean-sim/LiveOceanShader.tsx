import React, { useLayoutEffect, useRef } from "react";
import { VAPOR_COLORS } from "../../engine/tokens";

const VERT_SRC = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

/**
 * Live WebGL2 implementation of vapor.town's Pacific Ocean shader
 * (adapted directly from packages/mockups/src/webgl/water-foundation.ts & ocean-deck.ts).
 *
 * uPassMode continuously morphs between diagnostic & beauty passes:
 *   0.0 = Perspective wireframe grid + raw flat ocean plane
 *   1.0 = Pass 1: oceanWaveHeight() elevation field
 *   2.0 = Pass 2: Adaptive finite-difference 3D surface normals (AOV)
 *   3.0 = Pass 3: Rough-sea Fresnel sky reflection & absorption
 *   4.0 = Pass 4: Full golden-hour Pacific beauty (SSS + Cox-Munk glitter + ACES)
 */
const FRAG_SRC = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform vec2 uRes;
uniform float uTime;
uniform float uPassMode;
uniform float uSunElev;
uniform float uWind;

// ─── vapor.town water-foundation.ts primitives ────────────────────
float hash21(vec2 p) {
  p = fract(p * vec2(127.1, 311.7));
  p += dot(p, p + 34.345);
  return fract(p.x * p.y);
}

float noise2D(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm2(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 3; i++) {
    v += a * noise2D(p);
    p = rot * p * 2.04 + vec2(1.7, 9.2);
    a *= 0.5;
  }
  return v;
}

vec3 acesFilm(vec3 x) {
  const float a = 2.51, b = 0.03, c = 2.43, d = 0.59, e = 0.14;
  return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
}

// Exact vapor.town multi-octave Pacific swell + gated high-frequency chop
float oceanWaveHeight(
  vec2 xz,
  float t,
  float detailAtten,
  vec2 wDir,
  float swellScale,
  float turb
) {
  vec2 wPerp = vec2(-wDir.y, wDir.x);

  // 1. Primary Pacific groundswell — phase-warped trochoidal crest sharpening
  float p1 = dot(xz, wDir) * 0.095 - t * 0.88 + sin(dot(xz, wPerp) * 0.045) * 0.55;
  float h = pow(0.5 + 0.5 * sin(p1 + 0.52 * sin(p1 * 0.72 + t * 0.24)), 1.65) * 1.15 * swellScale;

  // 2. Oblique secondary cross-swell
  vec2 d2 = normalize(wDir * 0.65 + wPerp * 0.76);
  float p2 = dot(xz, d2) * 0.175 - t * 1.24;
  h += (sin(p2) * 0.5 + 0.5) * 0.44 * swellScale;

  // 3. Mid-scale wind waves
  vec2 d3 = normalize(wDir * 0.35 - wPerp * 0.94);
  float p3 = dot(xz, d3) * 0.36 - t * 1.85;
  h += sin(p3 + sin(dot(xz, wDir) * 0.24 + t * 0.6) * 0.6) * 0.22 * turb;

  // 4. Distance-gated high-frequency chop & capillary detail (LOD optimization!)
  if (detailAtten > 0.02) {
    float p4 = dot(xz, normalize(wDir * 0.88 - wPerp * 0.48)) * 0.74 - t * 2.55;
    h += sin(p4) * 0.09 * turb * detailAtten;

    vec2 q = xz * 0.075 + vec2(t * 0.14, -t * 0.11);
    float warp = fbm2(q);
    float chop = fbm2(xz * 0.21 + vec2(warp * 2.1, -t * 0.32));
    float cap = noise2D(xz * 0.85 + vec2(-t * 0.62, t * 0.44));
    h += ((chop - 0.5) * 0.48 + (cap - 0.5) * 0.12) * turb * detailAtten;
  }
  return h;
}

float roughSeaFresnel(float NdotV, float sigma) {
  float F0 = 0.02;
  float grazing = pow(1.0 - clamp(NdotV, 0.0, 1.0), 5.0);
  float roughDamp = 1.0 / (1.0 + sigma * 2.6);
  return mix(F0, 1.0, grazing * roughDamp);
}

float coxMunkGlitterLobe(vec3 meanN, vec3 H, float sigma2) {
  float NdotH = max(dot(meanN, H), 0.0001);
  float cos2 = NdotH * NdotH;
  float tan2 = max(1.0 - cos2, 0.0) / max(cos2, 0.0001);
  float s2 = max(sigma2, 0.0014);
  float beckmann = exp(-tan2 / s2) / (3.14159 * s2 * cos2 * cos2);
  float sheen = exp(-tan2 / (s2 * 6.5)) * 0.18;
  return beckmann * 0.11 + sheen;
}

// Golden-hour diurnal Pacific sky dome
vec3 goldenSky(vec3 dir, vec3 sunDir) {
  float y = clamp(dir.y, 0.0, 1.0);
  vec3 zenith  = vec3(0.055, 0.11, 0.22);
  vec3 midSky  = vec3(0.18, 0.26, 0.38);
  vec3 horizon = vec3(0.95, 0.49, 0.23);

  vec3 col = mix(horizon, midSky, pow(y, 0.42));
  col = mix(col, zenith, smoothstep(0.18, 0.78, y));

  float sunCos = max(dot(dir, sunDir), 0.0);
  col += vec3(1.15, 0.56, 0.20) * pow(sunCos, 9.0) * 0.65;
  col += vec3(1.85, 1.15, 0.62) * pow(sunCos, 90.0) * 0.95;
  col += vec3(2.4, 2.0, 1.45) * smoothstep(0.9982, 0.9994, sunCos);

  // Subtle wispy golden clouds
  if (dir.y > 0.02) {
    vec2 cloudUv = dir.xz / (dir.y + 0.16) * 0.85 + vec2(uTime * 0.012, -uTime * 0.006);
    float cl = smoothstep(0.46, 0.78, fbm2(cloudUv));
    vec3 clCol = mix(vec3(0.32, 0.26, 0.30), vec3(1.05, 0.62, 0.35), pow(sunCos, 2.2));
    col = mix(col, clCol, cl * 0.36 * smoothstep(0.02, 0.24, dir.y));
  }
  return col;
}

void main() {
  vec2 uv = (gl_FragCoord.xy / uRes) * 2.0 - 1.0;
  uv.x *= uRes.x / uRes.y;

  // Perspective ocean camera looking across the Pacific toward golden-hour sun
  vec3 ro = vec3(0.0, 11.5, 0.0);
  vec3 forward = normalize(vec3(0.0, -0.155, -1.0));
  vec3 right = normalize(cross(forward, vec3(0.0, 1.0, 0.0)));
  vec3 up = cross(right, forward);
  vec3 rd = normalize(forward * 1.48 + right * uv.x + up * uv.y);

  vec3 sunDir = normalize(vec3(0.14, uSunElev, -0.98));
  vec3 skyCol = goldenSky(rd, sunDir);

  // Above horizon -> sky (with subtle diagnostic dim when showing height/normals)
  if (rd.y >= -0.002) {
    float diagSkyDim = mix(0.28, 1.0, smoothstep(2.15, 3.15, uPassMode));
    vec3 skyOut = acesFilm(skyCol * diagSkyDim);
    fragColor = vec4(skyOut, 1.0);
    return;
  }

  // Intersect ray with mean ocean plane y = 0, then 1-step height refinement for parallax crests
  float tPlane = -ro.y / rd.y;
  float dist = clamp(tPlane, 2.0, 1200.0);
  vec3 p0 = ro + rd * dist;

  vec2 wDir = normalize(vec2(0.32, 0.94));
  float swellScale = 1.12;
  float turb = uWind;

  float detailAtten = 1.0 - smoothstep(65.0, 760.0, dist);
  float h0 = oceanWaveHeight(p0.xz, uTime, detailAtten, wDir, swellScale, turb);

  // Refine intersection height once for believable foreground wave silhouettes
  float tRef = (h0 - ro.y) / rd.y;
  dist = clamp(mix(tPlane, tRef, 0.65), 2.0, 1200.0);
  vec3 worldPos = ro + rd * dist;
  detailAtten = 1.0 - smoothstep(65.0, 760.0, dist);

  // Adaptive finite-difference normal step (exact ocean-deck.ts formula)
  float eps = mix(0.28, 2.6, smoothstep(48.0, 640.0, dist));
  float hC = oceanWaveHeight(worldPos.xz, uTime, detailAtten, wDir, swellScale, turb);
  float hX = oceanWaveHeight(worldPos.xz + vec2(eps, 0.0), uTime, detailAtten, wDir, swellScale, turb);
  float hZ = oceanWaveHeight(worldPos.xz + vec2(0.0, eps), uTime, detailAtten, wDir, swellScale, turb);

  vec3 N = normalize(vec3(hC - hX, eps * 0.82, hC - hZ));
  vec3 V = normalize(ro - worldPos);
  float NdotV = max(dot(N, V), 0.001);

  float horizonFade = smoothstep(140.0, 920.0, dist);

  // ─── Pass 0: Perspective wireframe mesh grid ────────────────────
  vec2 gridUv = worldPos.xz * 0.14;
  vec2 gDeriv = max(fwidth(gridUv), vec2(0.002));
  vec2 gLines = abs(fract(gridUv - 0.5) - 0.5) / gDeriv;
  float wire = 1.0 - min(min(gLines.x, gLines.y), 1.0);
  // Diagonal triangle hypotenuse line to show triangulated plane
  float diagCoord = gridUv.x + gridUv.y;
  float dLine = abs(fract(diagCoord - 0.5) - 0.5) / max(fwidth(diagCoord), 0.003);
  float diagWire = (1.0 - min(dLine, 1.0)) * 0.42;
  vec3 pass0 = mix(
    vec3(0.055, 0.068, 0.082),
    vec3(0.22, 0.72, 0.90),
    clamp(wire + diagWire, 0.0, 1.0) * (1.0 - horizonFade * 0.85)
  );
  pass0 = mix(pass0, vec3(0.07, 0.075, 0.085), horizonFade * 0.85);

  // ─── Pass 1: Wave Height Field Heatmap ──────────────────────────
  float hNorm = clamp((hC - 0.1) / 1.85, 0.0, 1.0);
  vec3 pass1 = mix(vec3(0.03, 0.07, 0.14), vec3(0.11, 0.46, 0.62), smoothstep(0.0, 0.58, hNorm));
  pass1 = mix(pass1, vec3(0.95, 0.72, 0.34), smoothstep(0.56, 0.92, hNorm));
  pass1 = mix(pass1, vec3(0.98, 0.95, 0.88), smoothstep(0.88, 1.0, hNorm));
  // Subtle contour isolines on height field
  float iso = abs(fract(hC * 3.5) - 0.5) / max(fwidth(hC * 3.5), 0.015);
  pass1 += vec3(0.15, 0.25, 0.30) * (1.0 - smoothstep(0.0, 1.2, iso)) * (1.0 - horizonFade);
  pass1 = mix(pass1, vec3(0.07, 0.09, 0.12), horizonFade * 0.82);

  // ─── Pass 2: Finite-Difference 3D Surface Normals AOV (tangent-space RGB) ─
  vec3 nVis = normalize(vec3(N.x * 1.65, N.y, N.z * 1.65));
  vec3 pass2 = vec3(nVis.x, nVis.z, nVis.y) * 0.5 + 0.5;
  pass2 = mix(pass2, vec3(0.24, 0.27, 0.42), horizonFade * 0.78);

  // ─── Pass 3: Rough-Sea Fresnel + Sky Reflection ─────────────────
  float sigma = 0.055 + turb * 0.048 + horizonFade * 0.045;
  float fres = roughSeaFresnel(NdotV, sigma);
  vec3 R = reflect(-V, N);
  R.y = max(R.y, 0.012);
  vec3 reflCol = goldenSky(R, sunDir);
  vec3 deepBody = vec3(0.012, 0.055, 0.092);
  vec3 pass3 = mix(deepBody, reflCol * 0.92, fres);
  pass3 = mix(pass3, goldenSky(normalize(vec3(rd.x, 0.02, rd.z)), sunDir) * 0.85, horizonFade * 0.88);
  pass3 = acesFilm(pass3);

  // ─── Pass 4: Full Golden-Hour Pacific Beauty ────────────────────
  // Subsurface scattering through backlit thin wave crests
  float sssMask = pow(clamp(dot(V, -sunDir + N * 0.45), 0.0, 1.0), 3.2) *
                  smoothstep(0.55, 1.48, hC) * (1.0 - horizonFade * 0.75);
  vec3 sssGlow = vec3(0.05, 0.44, 0.42) * sssMask * 1.15;

  // Cox-Munk microfacet glitter column toward sun
  vec3 H = normalize(V + sunDir);
  float sigma2 = sigma * sigma * (1.0 + horizonFade * 2.2);
  float glitter = coxMunkGlitterLobe(N, H, sigma2);
  vec3 glitterCol = vec3(1.65, 0.95, 0.46) * glitter * (1.0 - horizonFade * 0.45);

  // Subtle wind crest foam streaks
  float slopeMag = length(N.xz);
  float foamNoise = fbm2(worldPos.xz * 0.42 + vec2(uTime * 0.16, -uTime * 0.22));
  float foam = smoothstep(0.44, 0.72, slopeMag * 1.45 + (hC - 1.0) * 0.42 + foamNoise * 0.24) *
               detailAtten * 0.45;

  vec3 beauty = mix(deepBody + sssGlow, reflCol, fres) + glitterCol;
  beauty = mix(beauty, vec3(0.92, 0.86, 0.78), foam);

  // Warm coastal horizon mist
  vec3 horizonFog = goldenSky(normalize(vec3(rd.x, 0.015, rd.z)), sunDir) * 0.92;
  beauty = mix(beauty, horizonFog, smoothstep(180.0, 960.0, dist));
  vec3 pass4 = acesFilm(beauty);

  // Smooth morph across uPassMode in [0..4]
  vec3 col = pass0;
  col = mix(col, pass1, smoothstep(0.0, 1.0, uPassMode));
  col = mix(col, pass2, smoothstep(1.0, 2.0, uPassMode));
  col = mix(col, pass3, smoothstep(2.0, 3.0, uPassMode));
  col = mix(col, pass4, smoothstep(3.0, 4.0, uPassMode));

  // Soft edge vignette to seat inside Vapor's dark frame
  float vig = 1.0 - smoothstep(0.75, 1.48, length((vUv - 0.5) * vec2(1.4, 1.15)));
  col *= mix(0.84, 1.0, vig);

  fragColor = vec4(col, 1.0);
}
`;

function compileShader(gl: WebGL2RenderingContext, type: number, src: string) {
  const sh = gl.createShader(type)!;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    throw new Error(`LiveOceanShader compile error: ${gl.getShaderInfoLog(sh)}`);
  }
  return sh;
}

interface GlState {
  gl: WebGL2RenderingContext;
  prog: WebGLProgram;
  uRes: WebGLUniformLocation | null;
  uTime: WebGLUniformLocation | null;
  uPassMode: WebGLUniformLocation | null;
  uSunElev: WebGLUniformLocation | null;
  uWind: WebGLUniformLocation | null;
}

export interface LiveOceanShaderProps {
  width: number;
  height: number;
  timeSec: number;
  /** 0 = wireframe grid, 1 = height field, 2 = normals AOV, 3 = Fresnel, 4 = full beauty */
  passMode: number;
  sunElevation?: number;
  windStrength?: number;
  borderColor?: string;
  label?: string;
}

/**
 * Deterministic, frame-accurate live WebGL2 renderer of vapor.town's Pacific Ocean
 * fragment shader. Initializes and draws synchronously inside useLayoutEffect so
 * Remotion renderStill & renderMedia capture every frame with zero blank frames.
 */
export const LiveOceanShader: React.FC<LiveOceanShaderProps> = ({
  width,
  height,
  timeSec,
  passMode,
  sunElevation = 0.085,
  windStrength = 0.92,
  borderColor = "rgba(242, 242, 240, 0.16)",
  label,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<GlState | null>(null);

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (!stateRef.current) {
      const gl = canvas.getContext("webgl2", {
        alpha: false,
        antialias: true,
        preserveDrawingBuffer: true,
        powerPreference: "high-performance",
      });
      if (!gl) return;

      const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
      const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
      const prog = gl.createProgram()!;
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        throw new Error(`LiveOceanShader link error: ${gl.getProgramInfoLog(prog)}`);
      }
      gl.deleteShader(vs);
      gl.deleteShader(fs);

      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
        gl.STATIC_DRAW,
      );
      const loc = gl.getAttribLocation(prog, "aPos");
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

      stateRef.current = {
        gl,
        prog,
        uRes: gl.getUniformLocation(prog, "uRes"),
        uTime: gl.getUniformLocation(prog, "uTime"),
        uPassMode: gl.getUniformLocation(prog, "uPassMode"),
        uSunElev: gl.getUniformLocation(prog, "uSunElev"),
        uWind: gl.getUniformLocation(prog, "uWind"),
      };
    }

    const st = stateRef.current;
    if (!st) return;

    const { gl, prog } = st;
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }

    gl.viewport(0, 0, width, height);
    gl.useProgram(prog);
    gl.uniform2f(st.uRes, width, height);
    gl.uniform1f(st.uTime, timeSec);
    gl.uniform1f(st.uPassMode, passMode);
    gl.uniform1f(st.uSunElev, sunElevation);
    gl.uniform1f(st.uWind, windStrength);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }, [width, height, timeSec, passMode, sunElevation, windStrength]);

  return (
    <div
      style={{
        position: "relative",
        width,
        height,
        borderRadius: 18,
        overflow: "hidden",
        background: "#10141a",
        border: `1.5px solid ${borderColor}`,
        boxShadow: "0 28px 80px rgba(0, 0, 0, 0.58)",
      }}
    >
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        style={{ width, height, display: "block" }}
      />
      {label ? (
        <div
          style={{
            position: "absolute",
            left: 22,
            bottom: 18,
            padding: "8px 16px",
            borderRadius: 9,
            background: "rgba(18, 18, 18, 0.86)",
            border: "1px solid rgba(242, 242, 240, 0.18)",
            fontSize: 16,
            fontWeight: 600,
            color: VAPOR_COLORS.inkLight,
            letterSpacing: "0.02em",
          }}
        >
          {label}
        </div>
      ) : null}
    </div>
  );
};
