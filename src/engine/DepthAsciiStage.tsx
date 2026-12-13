import React from "react";
import { usePrint, type PlateSource } from "./print";
import type { relief } from "./studies/relief";

const FRAG_SRC = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 outColor;

uniform sampler2D u_colorTex;
uniform sampler2D u_depthTex;
uniform sampler2D u_atlas;
uniform float u_atlasChars;
uniform vec2 u_res;
uniform vec2 u_imgRes;
uniform float u_time;
uniform vec2 u_camOffset;    // 3D parallax offset (yaw, pitch)
uniform float u_zoom;        // subtle dolly zoom (e.g. 1.02..1.09)
uniform float u_depthScale;  // parallax strength (default ~0.042)
uniform float u_photoBlend;  // 0.0 = pure ASCII, 0.62 = photo + ASCII halftone
uniform float u_cellPx;      // ASCII cell width in pixels (default 7.5)
uniform vec3 u_tintColor;    // optional tint push (1,1,1 = preserve source colors)
uniform float u_edgeFade;    // soft vignette mask at frame edges (0..1)
uniform bool u_sourceAlpha;

// Cover-fit UV preserving aspect ratio
vec2 coverUv(vec2 uv, vec2 viewRes, vec2 texRes) {
  float viewAspect = viewRes.x / max(1.0, viewRes.y);
  float texAspect = texRes.x / max(1.0, texRes.y);
  vec2 scale = vec2(1.0);
  if (viewAspect > texAspect) {
    scale.y = texAspect / viewAspect;
  } else {
    scale.x = viewAspect / texAspect;
  }
  return (uv - 0.5) * scale + 0.5;
}

// Walk the height field from the camera side. Interpolate the first
// crossing so a foreground edge wins over an occluded background sample.
vec2 parallaxUv(vec2 base, vec2 camera, float scale) {
  vec2 ray = camera * scale;
  vec2 p = base - .55 * ray;
  float last = 0.;
  for (int i = 0; i <= 10; i++) {
    float depth = 1. - .1 * float(i) - textureLod(u_depthTex, p, 0.).r;
    if (depth <= 0.) return p - .1 * ray * (-depth / max(.0001, last - depth));
    last = depth;
    p += .1 * ray;
  }
  return p;
}

void main() {
  // Screen pixel coordinates (top-left origin)
  vec2 screenPx = vec2(v_uv.x * u_res.x, (1.0 - v_uv.y) * u_res.y);

  // Subtle dolly zoom around center
  vec2 zoomedUv = (vec2(v_uv.x, 1.0 - v_uv.y) - 0.5) / max(0.5, u_zoom) + 0.5;

  // Compute ASCII cell grid in screen space
  vec2 cellSize = vec2(u_cellPx, u_cellPx * 1.55);
  vec2 cellIdx = floor(screenPx / cellSize);
  vec2 cellUv = fract(screenPx / cellSize);
  vec2 cellCenterNorm = ((cellIdx + 0.5) * cellSize) / u_res;
  vec2 cellZoomedUv = (cellCenterNorm - 0.5) / max(0.5, u_zoom) + 0.5;

  // Map both continuous UV (for photo blend) and cell-center UV (for ASCII) via cover + 3D parallax
  vec2 imgUvCont = coverUv(zoomedUv, u_res, u_imgRes);
  vec2 imgUvCell = coverUv(cellZoomedUv, u_res, u_imgRes);

  vec2 pUvCont = parallaxUv(imgUvCont, u_camOffset, u_depthScale);
  vec2 pUvCell = parallaxUv(imgUvCell, u_camOffset, u_depthScale);

  // Sample color and depth
  vec4 sampleCont = texture(u_colorTex, clamp(pUvCont, 0.001, 0.999));
  vec3 rawCont = sampleCont.rgb;
  vec3 rawCell = texture(u_colorTex, clamp(pUvCell, 0.001, 0.999)).rgb;
  float depthCell = texture(u_depthTex, clamp(pUvCell, 0.001, 0.999)).r;

  // Soft 4-tap bloom around the cell center so luminous rings/highlights glow authentically
  vec2 texel = cellSize * .32 / u_res;
  vec3 bloomSample = (
    texture(u_colorTex, clamp(pUvCell + vec2(texel.x, 0.0), 0.001, 0.999)).rgb +
    texture(u_colorTex, clamp(pUvCell - vec2(texel.x, 0.0), 0.001, 0.999)).rgb +
    texture(u_colorTex, clamp(pUvCell + vec2(0.0, texel.y), 0.001, 0.999)).rgb +
    texture(u_colorTex, clamp(pUvCell - vec2(0.0, texel.y), 0.001, 0.999)).rgb
  ) * 0.25;

  // Perceived luminance with subtle 3D depth boost (foreground objects shine crisper)
  rawCell = mix(rawCell, bloomSample, .56);
  float luma = dot(rawCell, vec3(0.299, 0.587, 0.114));
  float depthLift = 0.84 + depthCell * 0.34;
  float shimmer = 0.96 + 0.04 * sin(u_time * 2.2 + cellIdx.x * 0.17 + cellIdx.y * 0.23 + depthCell * 6.0);
  float adjLuma = clamp(pow(luma * depthLift * shimmer, 0.80), 0.0, 1.0);

  // Sample crisp glyph from monospace ASCII atlas
  float charIdx = floor(clamp(adjLuma, 0.0, 0.999) * u_atlasChars);
  vec2 atlasUv = vec2((charIdx + cellUv.x) / u_atlasChars, cellUv.y);
  float glyph = texture(u_atlas, atlasUv).r;

  // Pure ASCII luminous output: crisp colored characters + subtle volumetric bloom halo
  vec3 gradedCell = rawCell * u_tintColor;
  vec3 asciiColor = gradedCell * glyph * (1.46 + depthCell * 0.40)
    + bloomSample * u_tintColor * (0.34 + 0.16 * depthCell);

  // Documentary portrait blend: photographic detail + delicate ASCII halftone texture
  vec3 photoColor = rawCont * u_tintColor * (0.86 + 0.22 * glyph);
  vec3 combined = mix(asciiColor, photoColor, clamp(u_photoBlend, 0.0, 1.0));

  // Soft edge fade so the plate dissolves organically into the surrounding ASCII backdrop
  float fadeX = smoothstep(0.0, 0.11 * u_edgeFade + 0.001, v_uv.x)
              * smoothstep(0.0, 0.11 * u_edgeFade + 0.001, 1.0 - v_uv.x);
  float fadeY = smoothstep(0.0, 0.08 * u_edgeFade + 0.001, v_uv.y)
              * smoothstep(0.0, 0.08 * u_edgeFade + 0.001, 1.0 - v_uv.y);
  float mask = mix(1.0, fadeX * fadeY, clamp(u_edgeFade, 0.0, 1.0));

  // Suppress near-black background pixels cleanly so the live backdrop shows through
  float detail = dot(rawCont, vec3(.299, .587, .114));
  float contentAlpha = smoothstep(.006, .139, max(adjLuma, detail * u_photoBlend)) * mask;
  outColor = vec4(combined, u_sourceAlpha ? sampleCont.a * mask : contentAlpha);
}
`;

const STAGE_ASCII_RAMP = " .,:;-=+*#%@";

export type DepthAsciiStageProps = (PlateSource | { relief: ReturnType<typeof relief> }) & {
  timeSec: number;
  width: number;
  height: number;
  mode?: "pure-ascii" | "photo-ascii-blend";
  depthScale?: number;
  cellPx?: number;
  tintColor?: readonly [number, number, number];
  edgeFade?: number;
  /** Use the continuous plate's silhouette when exporting a cutout. */
  sourceAlpha?: boolean;
  /** Amount of continuous colour mixed into photo-ascii-blend mode. */
  blend?: number;
  style?: React.CSSProperties;
};

export const DepthAsciiStage: React.FC<DepthAsciiStageProps> = props => {
  const { timeSec, width, height, mode = "pure-ascii", depthScale = 0.044,
    cellPx = 7, tintColor = [1, 1, 1], edgeFade = 1, style } = props;
  const ref = usePrint(FRAG_SRC, STAGE_ASCII_RAMP, ({ gl, location, program, pass }) => {
    if ("relief" in props) pass(props.relief).render(program, timeSec);
    const yaw = Math.sin(timeSec * 0.42) * 0.72 + Math.cos(timeSec * 0.21) * 0.28;
    const pitch = Math.sin(timeSec * 0.31 + 0.9) * 0.48;
    gl.uniform1f(location("time"), timeSec);
    gl.uniform2f(location("camOffset"), yaw, pitch);
    gl.uniform1f(location("zoom"), 1.06 + Math.sin(timeSec * 0.18) * 0.03);
    gl.uniform1f(location("depthScale"), depthScale);
    gl.uniform1f(location("photoBlend"), mode === "photo-ascii-blend" ? props.blend ?? 0.62 : 0);
    gl.uniform1f(location("cellPx"), cellPx);
    gl.uniform3f(location("tintColor"), ...tintColor);
    gl.uniform1f(location("edgeFade"), edgeFade);
    gl.uniform1i(location("sourceAlpha"), Number(Boolean(props.sourceAlpha)));
  }, "relief" in props ? undefined : props);
  return <canvas ref={ref} width={width} height={height} style={{ display: "block", ...style }} />;
};
