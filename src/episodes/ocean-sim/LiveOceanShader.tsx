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
 * Full Diurnal & Weather Live WebGL2 implementation of vapor.town's Pacific Ocean shader
 * (adapted directly from packages/mockups/src/webgl/water-foundation.ts & ocean-deck.ts).
 *
 * Supports:
 * - Full 24h diurnal lighting: golden sunset, crisp midday, twilight, moonlit starry night
 * - Dynamic volumetric-style layered clouds (sunlit cumulus, molten sunset rims, dark storm overcast)
 * - Procedural raindrop capillary impact rings (`rainRings` + `fwidth` anti-aliasing) & falling rain streaks
 * - Wind-driven wave turbulence, surf whitecaps, backlit turquoise SSS crests, Cox-Munk sun/moon glitter
 * - Midnight crest bioluminescence (Noctiluca)
 * - Diagnostic pass morphing (`uPassMode`: 0 wireframe -> 1 height -> 2 normals -> 3 Fresnel -> 4 beauty)
 */
const FRAG_SRC = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform vec2 uRes;
uniform float uTime;
uniform float uPassMode;
uniform float uSunElev;     // -0.25 (midnight) .. 0.07 (golden hour) .. 0.45 (midday)
uniform float uWind;        // 0.7 (calm) .. 1.0 (breeze) .. 1.65 (storm)
uniform float uCloudCover;  // 0.15 (clear) .. 0.92 (storm overcast)
uniform float uRain;        // 0.0 .. 1.0 (rain rings + rain streaks)
uniform float uStorm;       // 0.0 .. 1.0 (darkens sky/clouds, boosts foam)
uniform float uBio;         // 0.0 .. 1.0 (night bioluminescence intensity)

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
  for (int i = 0; i < 4; i++) {
    v += a * noise2D(p);
    p = rot * p * 2.03 + vec2(1.7, 9.2);
    a *= 0.5;
  }
  return v;
}

vec3 acesFilm(vec3 x) {
  const float a = 2.51, b = 0.03, c = 2.43, d = 0.59, e = 0.14;
  return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
}

// Raindrop capillary impact rings (exact water-foundation.ts formula)
vec3 rainRings(vec2 p, float time) {
  vec2 cell = floor(p);
  vec2 local = fract(p) - 0.5;
  float seed = hash21(cell);
  vec2 drop = (vec2(hash21(cell + 7.1), hash21(cell + 13.7)) - 0.5) * 0.5;
  float age = fract(time * (0.95 + 0.55 * seed) + seed * 9.0);
  vec2 away = local - drop;
  float r = length(away);
  float ring = sin((r - age * 0.42) * 44.0) * (1.0 - smoothstep(0.0, 0.08, abs(r - age * 0.42)));
  float life = (1.0 - age) * (1.0 - age);
  return vec3(away / max(r, 1e-3) * ring * life, max(ring, 0.0) * life);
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
  float p1 = dot(xz, wDir) * 0.095 - t * 0.92 + sin(dot(xz, wPerp) * 0.045) * 0.55;
  float h = pow(0.5 + 0.5 * sin(p1 + 0.52 * sin(p1 * 0.72 + t * 0.24)), 1.65) * 1.18 * swellScale;

  // 2. Oblique secondary cross-swell
  vec2 d2 = normalize(wDir * 0.65 + wPerp * 0.76);
  float p2 = dot(xz, d2) * 0.175 - t * 1.28;
  h += (sin(p2) * 0.5 + 0.5) * 0.44 * swellScale;

  // 3. Mid-scale wind waves
  vec2 d3 = normalize(wDir * 0.35 - wPerp * 0.94);
  float p3 = dot(xz, d3) * 0.36 - t * 1.92;
  h += sin(p3 + sin(dot(xz, wDir) * 0.24 + t * 0.6) * 0.6) * 0.23 * turb;

  // 4. Distance-gated high-frequency chop & capillary detail (LOD optimization!)
  if (detailAtten > 0.02) {
    float p4 = dot(xz, normalize(wDir * 0.88 - wPerp * 0.48)) * 0.74 - t * 2.6;
    h += sin(p4) * 0.095 * turb * detailAtten;

    vec2 q = xz * 0.075 + vec2(t * 0.15, -t * 0.12);
    float warp = fbm2(q);
    float chop = fbm2(xz * 0.21 + vec2(warp * 2.0, -t * 0.34));
    float cap = noise2D(xz * 0.85 + vec2(-t * 0.65, t * 0.46));
    h += ((chop - 0.5) * 0.48 + (cap - 0.5) * 0.12) * turb * detailAtten;
  }
  return h;
}

float roughSeaFresnel(float NdotV, float sigma) {
  float ndv = max(NdotV, 0.001);
  return 0.02 + 0.98 * pow(1.0 - ndv, 5.0 * exp(-2.69 * sigma)) / (1.0 + 22.7 * pow(sigma, 1.5));
}

vec2 coxMunkGlitterLobe(vec3 meanN, vec3 H, float sigma2) {
  float c = max(dot(meanN, H), 0.05);
  float c2 = c * c;
  float s2 = max(sigma2, 0.0015);
  float lobe = exp(-(1.0 - c2) / (c2 * s2)) / (3.14159265 * s2 * c2 * c2);
  float sheen = exp(-(1.0 - c2) / (c2 * s2 * 7.0));
  return vec2(min(lobe, 30.0), sheen);
}

// Coherent 24h Diurnal Sky Dome + Layered Clouds + Stars + Moon
vec3 sampleDiurnalSky(vec3 dir, vec3 sunDir, vec3 moonDir, float includeDisks) {
  float upT = clamp(dir.y, 0.0, 1.0);
  vec2 horizDir = normalize(dir.xz + vec2(1e-5, 0.0));
  vec2 sunHoriz = normalize(sunDir.xz + vec2(1e-5, 0.0));
  float sunAzimuth = clamp(0.5 + 0.5 * dot(horizDir, sunHoriz), 0.0, 1.0);
  float sunCos = max(dot(dir, sunDir), 0.0);
  float moonCos = max(dot(dir, moonDir), 0.0);

  float sunEl = sunDir.y;
  float daylight = smoothstep(0.08, 0.36, sunEl);
  float nightAmt = smoothstep(0.02, -0.14, sunEl);

  // Crisp midday cerulean Pacific sky
  vec3 dayCol = mix(
    mix(vec3(0.46, 0.70, 0.88), vec3(0.68, 0.84, 0.96), pow(sunAzimuth, 1.25)),
    vec3(0.06, 0.24, 0.58),
    smoothstep(0.015, 0.70, upT)
  );

  // Molten golden-hour sunset sky
  vec3 goldZenith  = mix(vec3(0.09, 0.14, 0.28), vec3(0.06, 0.13, 0.30), 0.45 + 0.55 * sunAzimuth);
  vec3 goldMid     = mix(vec3(0.22, 0.24, 0.40), vec3(0.62, 0.34, 0.38), 0.55 * sunAzimuth + 0.25);
  vec3 goldHorizon = mix(vec3(0.38, 0.30, 0.42), vec3(1.38, 0.62, 0.26), pow(sunAzimuth, 1.25));
  vec3 goldCol = mix(goldHorizon, goldMid, smoothstep(0.015, 0.28, upT));
  goldCol = mix(goldCol, goldZenith, smoothstep(0.24, 0.85, upT));

  // Deep twilight & moonlit starry night
  vec3 twiCol = mix(
    mix(vec3(0.05, 0.075, 0.15), vec3(0.38, 0.17, 0.19), pow(sunAzimuth, 2.2)),
    vec3(0.015, 0.032, 0.088),
    smoothstep(0.02, 0.55, upT)
  );
  vec3 nightCol = mix(vec3(0.016, 0.028, 0.058), vec3(0.005, 0.010, 0.024), smoothstep(0.0, 0.58, upT));

  vec3 col = mix(nightCol, twiCol, smoothstep(-0.22, -0.05, sunEl));
  col = mix(col, goldCol, smoothstep(-0.05, 0.075, sunEl));
  col = mix(col, dayCol, smoothstep(0.14, 0.40, sunEl));

  // Storm overcast atmospheric desaturation & darkening
  vec3 stormSky = mix(vec3(0.11, 0.14, 0.19), vec3(0.035, 0.05, 0.075), smoothstep(0.0, 0.65, upT));
  col = mix(col, stormSky, uStorm * 0.92);

  // Sun disk & solar aureole (hidden behind thick storm overcast)
  float sunVis = smoothstep(-0.05, 0.03, sunEl) * (1.0 - uStorm * 0.96);
  if (sunVis > 0.005) {
    vec3 haloTint = mix(vec3(1.45, 0.66, 0.26), vec3(1.15, 1.12, 1.05), daylight);
    col += haloTint * pow(sunCos, 8.0) * 0.42 * sunVis;
    col += mix(vec3(1.85, 1.18, 0.65), vec3(1.9, 1.85, 1.7), daylight) * pow(sunCos, 85.0) * 0.82 * sunVis;
    if (includeDisks > 0.5) {
      col += vec3(2.5, 2.15, 1.65) * smoothstep(0.9982, 0.9994, sunCos) * sunVis;
    }
  }

  // Moon disk + cool lunar halo + crisp spherical pinpoint stars at night
  float moonVis = nightAmt * (1.0 - uStorm * 0.85);
  if (moonVis > 0.01) {
    col += vec3(0.14, 0.21, 0.34) * pow(moonCos, 10.0) * 0.68 * moonVis;
    col += vec3(0.55, 0.68, 0.88) * pow(moonCos, 160.0) * 0.85 * moonVis;
    if (includeDisks > 0.5) {
      col += vec3(1.65, 1.78, 1.98) * smoothstep(0.9988, 0.9995, moonCos) * moonVis;
      // Natural spherical pinpoint starfield (zero planar grid artifacts)
      vec2 sph = vec2(atan(dir.x, -dir.z), asin(clamp(dir.y, -1.0, 1.0))) * 48.0;
      vec2 sCell = floor(sph);
      vec2 sLoc = fract(sph);
      float sRand = hash21(sCell);
      vec2 sOff = vec2(hash21(sCell + 19.3), hash21(sCell + 47.1)) * 0.7 + 0.15;
      float sDist = length(sLoc - sOff);
      float star = step(0.92, sRand) * smoothstep(0.14, 0.02, sDist) * smoothstep(0.03, 0.22, dir.y);
      float twink = 0.65 + 0.35 * sin(uTime * 2.2 + sRand * 62.0);
      col += vec3(0.82, 0.90, 1.0) * star * twink * moonVis * (1.0 - uCloudCover * 0.7) * 1.15;
    }
  }

  // Layered procedural volumetric-feeling clouds
  if (dir.y > 0.01) {
    vec2 cloudUv1 = dir.xz / (dir.y + 0.16) * 0.65 + vec2(uTime * 0.018, -uTime * 0.008);
    vec2 cloudUv2 = dir.xz / (dir.y + 0.22) * 1.35 + vec2(uTime * 0.032, -uTime * 0.014);
    float n1 = fbm2(cloudUv1);
    float n2 = fbm2(cloudUv2 + vec2(n1 * 0.85, -n1 * 0.55));
    float density = n1 * 0.65 + n2 * 0.35;

    float thresh = mix(0.54, 0.26, uCloudCover);
    float cloudMask = smoothstep(thresh, thresh + 0.26, density) * smoothstep(0.01, 0.20, dir.y);

    // Directional sun-rim illumination across cloud tops
    vec2 sunOff = sunDir.xz * 0.07;
    float lightSample = fbm2(cloudUv1 + sunOff);
    float sunLit = clamp((density - lightSample) * 2.8 + 0.56, 0.0, 1.0);

    vec3 dayCloudBase = vec3(0.56, 0.68, 0.82);
    vec3 dayCloudTop  = vec3(1.38, 1.38, 1.35);
    vec3 goldCloudBase = vec3(0.22, 0.18, 0.28);
    vec3 goldCloudTop  = vec3(1.42, 0.72, 0.34);
    vec3 nightCloudBase = vec3(0.016, 0.026, 0.050);
    vec3 nightCloudTop  = vec3(0.14, 0.20, 0.32);

    vec3 cBase = mix(goldCloudBase, dayCloudBase, daylight);
    vec3 cTop  = mix(goldCloudTop, dayCloudTop, daylight);
    cBase = mix(cBase, nightCloudBase, nightAmt);
    cTop  = mix(cTop, nightCloudTop, nightAmt);

    // Storm clouds darken into dramatic heavy rain deck
    cBase = mix(cBase, vec3(0.032, 0.046, 0.066), uStorm * 0.92);
    cTop  = mix(cTop,  vec3(0.14, 0.18, 0.23), uStorm * 0.88);

    vec3 cloudCol = mix(cBase, cTop, sunLit * (0.55 + 0.45 * pow(sunCos, 1.6) * (1.0 - nightAmt) + 0.55 * pow(moonCos, 2.0) * nightAmt));
    col = mix(col, cloudCol, cloudMask * mix(0.72, 0.94, uCloudCover));
  }

  return col;
}

void main() {
  vec2 uv = (gl_FragCoord.xy / uRes) * 2.0 - 1.0;
  uv.x *= uRes.x / uRes.y;

  // Perspective camera slightly elevated above rolling Pacific swells
  vec3 ro = vec3(0.0, 11.2, 0.0);
  vec3 forward = normalize(vec3(0.0, -0.155, -1.0));
  vec3 right = normalize(cross(forward, vec3(0.0, 1.0, 0.0)));
  vec3 up = cross(right, forward);
  vec3 rd = normalize(forward * 1.48 + right * uv.x + up * uv.y);

  vec3 sunDir = normalize(vec3(0.12, uSunElev, -0.98));
  vec3 moonDir = normalize(vec3(-0.14, 0.19, -0.97));

  float daylight = smoothstep(0.08, 0.36, sunDir.y);
  float nightAmt = smoothstep(0.02, -0.14, sunDir.y);

  // Subtle falling diagonal rain streaks across viewport when uRain > 0
  float rainStreak = 0.0;
  if (uRain > 0.02 && uPassMode > 3.2) {
    vec2 rUv = vec2(vUv.x * 78.0 + vUv.y * 14.0, vUv.y * 9.0 + uTime * 7.5);
    vec2 rCell = floor(rUv);
    vec2 rLoc = fract(rUv);
    float rSeed = hash21(rCell);
    float drop = smoothstep(0.90, 0.99, rSeed) *
                 (1.0 - smoothstep(0.0, 0.12, abs(rLoc.x - 0.5))) *
                 smoothstep(0.0, 0.35, rLoc.y) * smoothstep(1.0, 0.55, rLoc.y);
    rainStreak = drop * uRain * 0.24;
  }

  // Above horizon -> full diurnal sky + clouds + stars
  if (rd.y >= -0.002) {
    vec3 skyCol = sampleDiurnalSky(rd, sunDir, moonDir, 1.0);
    float diagSkyDim = mix(0.28, 1.0, smoothstep(2.15, 3.15, uPassMode));
    vec3 skyOut = acesFilm(skyCol * diagSkyDim + vec3(0.65, 0.74, 0.85) * rainStreak);
    fragColor = vec4(skyOut, 1.0);
    return;
  }

  // Intersect ray with mean ocean plane y = 0 + 1-step height refinement
  float tPlane = -ro.y / rd.y;
  float dist = clamp(tPlane, 2.0, 1200.0);
  vec3 p0 = ro + rd * dist;

  vec2 wDir = normalize(vec2(0.32, 0.94));
  float swellScale = 1.08 + uStorm * 0.32;
  float turb = uWind;

  float detailAtten = 1.0 - smoothstep(65.0, 760.0, dist);
  float h0 = oceanWaveHeight(p0.xz, uTime, detailAtten, wDir, swellScale, turb);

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

  // Procedural raindrop impact rings with screen-space derivative fwidth() anti-aliasing!
  float rainCrest = 0.0;
  if (uRain > 0.02) {
    float ringFade = (1.0 - smoothstep(0.6, 2.8, length(fwidth(worldPos.xz)))) * uRain;
    if (ringFade > 0.01) {
      vec3 r1 = rainRings(worldPos.xz * 0.48, uTime);
      vec3 r2 = rainRings(worldPos.xz * 0.76 + vec2(4.2, -3.1), uTime * 1.15);
      vec2 rSlope = (r1.xy + r2.xy * 0.7) * 0.34 * ringFade;
      N = normalize(N + vec3(rSlope.x, 0.0, rSlope.y));
      rainCrest = (r1.z + r2.z * 0.6) * ringFade;
    }
  }

  vec3 V = normalize(ro - worldPos);
  float NdotV = max(dot(N, V), 0.001);
  float horizonFade = smoothstep(140.0, 920.0, dist);

  // ─── Pass 0: Perspective wireframe mesh grid ────────────────────
  vec2 gridUv = worldPos.xz * 0.14;
  vec2 gDeriv = max(fwidth(gridUv), vec2(0.002));
  vec2 gLines = abs(fract(gridUv - 0.5) - 0.5) / gDeriv;
  float wire = 1.0 - min(min(gLines.x, gLines.y), 1.0);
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
  float hNorm = clamp((hC - 0.1) / 1.9, 0.0, 1.0);
  vec3 pass1 = mix(vec3(0.03, 0.07, 0.14), vec3(0.11, 0.46, 0.62), smoothstep(0.0, 0.58, hNorm));
  pass1 = mix(pass1, vec3(0.95, 0.72, 0.34), smoothstep(0.56, 0.92, hNorm));
  pass1 = mix(pass1, vec3(0.98, 0.95, 0.88), smoothstep(0.88, 1.0, hNorm));
  float iso = abs(fract(hC * 3.5) - 0.5) / max(fwidth(hC * 3.5), 0.015);
  pass1 += vec3(0.15, 0.25, 0.30) * (1.0 - smoothstep(0.0, 1.2, iso)) * (1.0 - horizonFade);
  pass1 = mix(pass1, vec3(0.07, 0.09, 0.12), horizonFade * 0.82);

  // ─── Pass 2: Finite-Difference 3D Surface Normals AOV (tangent-space RGB) ─
  vec3 nVis = normalize(vec3(N.x * 1.65, N.y, N.z * 1.65));
  vec3 pass2 = vec3(nVis.x, nVis.z, nVis.y) * 0.5 + 0.5;
  pass2 = mix(pass2, vec3(0.24, 0.27, 0.42), horizonFade * 0.78);

  // ─── Pass 3: Rough-Sea Fresnel + Sky Reflection ─────────────────
  float sigma = 0.052 + turb * 0.048 + horizonFade * 0.045;
  float fres = roughSeaFresnel(NdotV, sigma);
  vec3 R = reflect(-V, N);
  R.y = max(R.y, 0.012);
  vec3 reflCol = sampleDiurnalSky(R, sunDir, moonDir, 0.0);

  // Diurnal deep water body color
  vec3 deepGold  = vec3(0.012, 0.056, 0.094);
  vec3 deepDay   = vec3(0.008, 0.075, 0.155);
  vec3 deepNight = vec3(0.003, 0.012, 0.028);
  vec3 deepStorm = vec3(0.014, 0.032, 0.046);
  vec3 deepBody = mix(deepGold, deepDay, daylight);
  deepBody = mix(deepBody, deepNight, nightAmt);
  deepBody = mix(deepBody, deepStorm, uStorm * 0.78);

  vec3 pass3 = mix(deepBody, reflCol * 0.94, fres);
  vec3 horizCol = sampleDiurnalSky(normalize(vec3(rd.x, 0.018, rd.z)), sunDir, moonDir, 0.0);
  pass3 = mix(pass3, horizCol * 0.9, horizonFade * 0.88);
  pass3 = acesFilm(pass3);

  // ─── Pass 4: Full Diurnal & Weather Pacific Beauty ──────────────
  // Subsurface scattering through backlit thin wave crests
  float sunVis = smoothstep(-0.04, 0.04, sunDir.y) * (1.0 - uStorm * 0.72);
  float sssMask = pow(clamp(dot(V, -sunDir + N * 0.46), 0.0, 1.0), 3.0) *
                  smoothstep(0.50, 1.48, hC) * (1.0 - horizonFade * 0.75) * sunVis;
  vec3 sssTint = mix(vec3(0.04, 0.46, 0.44), vec3(0.03, 0.48, 0.52), daylight);
  vec3 sssGlow = sssTint * sssMask * 1.25;

  // Cox-Munk microfacet glitter column (sun during day/sunset, silver moon at night)
  float sigma2 = sigma * sigma * (1.0 + horizonFade * 2.2);
  vec3 glitterCol = vec3(0.0);
  if (sunVis > 0.01) {
    vec3 Hsun = normalize(V + sunDir);
    vec2 gSun = coxMunkGlitterLobe(N, Hsun, sigma2);
    vec3 sunGlitTint = mix(vec3(1.75, 0.94, 0.42), vec3(1.55, 1.52, 1.42), daylight);
    glitterCol += sunGlitTint * (gSun.x * 0.12 + gSun.y * 0.22) * sunVis * (1.0 - horizonFade * 0.42);
  }
  float moonVis = nightAmt * (1.0 - uStorm * 0.78);
  if (moonVis > 0.01) {
    vec3 Hmoon = normalize(V + moonDir);
    vec2 gMoon = coxMunkGlitterLobe(N, Hmoon, sigma2 * 1.15);
    glitterCol += vec3(0.75, 0.92, 1.28) * (gMoon.x * 0.14 + gMoon.y * 0.24) * moonVis * (1.0 - horizonFade * 0.4);
  }

  // Wind crest whitecaps & lacy storm foam streaks
  float slopeMag = length(N.xz);
  float foamNoise = fbm2(worldPos.xz * 0.55 + vec2(uTime * 0.22, -uTime * 0.28));
  float foamBias = mix(0.50, 0.42, uStorm);
  float foamRaw = slopeMag * 1.15 + (hC - 1.05) * 0.34 + foamNoise * 0.36;
  float foam = smoothstep(foamBias, foamBias + 0.26, foamRaw) *
               smoothstep(0.32, 0.74, foamNoise) *
               detailAtten * mix(0.42, 0.72, uStorm);
  vec3 foamCol = mix(vec3(0.92, 0.86, 0.78), vec3(0.88, 0.94, 0.98), daylight);
  foamCol = mix(foamCol, vec3(0.24, 0.30, 0.40), nightAmt);
  foamCol = mix(foamCol, vec3(0.52, 0.60, 0.68), uStorm * 0.75);

  // Midnight bioluminescent wave crests (Noctiluca scintillans!)
  float bioWave = smoothstep(0.32, 0.68, slopeMag * 1.65 + (hC - 0.85) * 0.55) *
                  smoothstep(0.38, 0.78, fbm2(worldPos.xz * 0.32 + vec2(-uTime * 0.22, uTime * 0.16)));
  vec3 bioGlow = vec3(0.06, 0.78, 1.25) * bioWave * uBio * detailAtten * 1.45;

  // Crisp rain ring specular highlights
  vec3 rainSpec = vec3(0.52, 0.62, 0.72) * rainCrest * 0.55;

  vec3 beauty = mix(deepBody + sssGlow, reflCol, fres) + glitterCol + bioGlow + rainSpec;
  beauty = mix(beauty, foamCol, foam);
  beauty += vec3(0.65, 0.74, 0.85) * rainStreak;
  beauty = mix(beauty, horizCol * 0.92, smoothstep(180.0, 960.0, dist));
  vec3 pass4 = acesFilm(beauty);

  // Smooth morph across uPassMode in [0..4]
  vec3 col = pass0;
  col = mix(col, pass1, smoothstep(0.0, 1.0, uPassMode));
  col = mix(col, pass2, smoothstep(1.0, 2.0, uPassMode));
  col = mix(col, pass3, smoothstep(2.0, 3.0, uPassMode));
  col = mix(col, pass4, smoothstep(3.0, 4.0, uPassMode));

  float vig = 1.0 - smoothstep(0.75, 1.48, length((vUv - 0.5) * vec2(1.4, 1.15)));
  col *= mix(0.85, 1.0, vig);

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
  uCloudCover: WebGLUniformLocation | null;
  uRain: WebGLUniformLocation | null;
  uStorm: WebGLUniformLocation | null;
  uBio: WebGLUniformLocation | null;
}

export interface LiveOceanShaderProps {
  width: number;
  height: number;
  timeSec: number;
  /** 0 = wireframe grid, 1 = height field, 2 = normals AOV, 3 = Fresnel, 4 = full beauty */
  passMode: number;
  sunElevation?: number;
  windStrength?: number;
  cloudCover?: number;
  rain?: number;
  storm?: number;
  bioluminescence?: number;
  borderColor?: string;
  label?: string;
}

/**
 * Deterministic, frame-accurate live WebGL2 renderer of vapor.town's Pacific Ocean
 * fragment shader with full diurnal time-of-day, clouds, rain rings, storm chop,
 * and midnight bioluminescence.
 */
export const LiveOceanShader: React.FC<LiveOceanShaderProps> = ({
  width,
  height,
  timeSec,
  passMode,
  sunElevation = 0.082,
  windStrength = 0.94,
  cloudCover = 0.34,
  rain = 0.0,
  storm = 0.0,
  bioluminescence = 0.0,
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
        uCloudCover: gl.getUniformLocation(prog, "uCloudCover"),
        uRain: gl.getUniformLocation(prog, "uRain"),
        uStorm: gl.getUniformLocation(prog, "uStorm"),
        uBio: gl.getUniformLocation(prog, "uBio"),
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
    gl.uniform1f(st.uCloudCover, cloudCover);
    gl.uniform1f(st.uRain, rain);
    gl.uniform1f(st.uStorm, storm);
    gl.uniform1f(st.uBio, bioluminescence);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }, [
    width,
    height,
    timeSec,
    passMode,
    sunElevation,
    windStrength,
    cloudCover,
    rain,
    storm,
    bioluminescence,
  ]);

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
            left: 24,
            bottom: 20,
            padding: "10px 20px",
            borderRadius: 10,
            background: "rgba(18, 18, 18, 0.86)",
            border: "1px solid rgba(242, 242, 240, 0.2)",
            fontSize: 19,
            fontWeight: 700,
            color: VAPOR_COLORS.inkLight,
            letterSpacing: "0.03em",
          }}
        >
          {label}
        </div>
      ) : null}
    </div>
  );
};
