import React, { useLayoutEffect, useRef } from "react";
import type { SeascapeMoodPreset } from "./seascapeMood";

const VERT_SRC = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

/**
 * Seamless-Looping Pacific Seascape WebGL2 Fragment Shader for Open Graph Videos & Banners.
 *
 * Key engineering property:
 * - Every temporal wave phase is an exact integer multiple of 2*PI*uLoopT (uLoopT in [0, 1)).
 * - Every drifting fBm field (cumulus clouds, capillary chop, crest foam) uses dual-phase
 *   flow blending (phaseA = fract(uLoopT), phaseB = fract(uLoopT + 0.5)) so motion advects
 *   smoothly forward downwind with ZERO seam or jump cut between frame N-1 and frame 0.
 * - Dedicated Chappuis ozone Blue Hour palette + sculpted cumulus deck for vapor.town's
 *   flagship homepage OG loop ("blue-hour", sculpted cumulus, zero rain).
 */
const FRAG_SRC = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform vec2 uRes;
uniform float uLoopT;        // [0.0 .. 1.0) normalized loop phase
uniform float uSeedOffset;   // [0.0 .. 1.0) deterministic spatial offset per page
uniform float uSunElev;
uniform float uSunAzimuth;
uniform float uWind;
uniform float uWaveAngle;
uniform float uCloudCover;
uniform float uCloudSculpt;
uniform float uStorm;
uniform float uBio;
uniform float uBlueHourBoost;
uniform float uHorizonWarmth;
uniform float uWaterTealBoost;
uniform float uVioletSkyBoost;

const float TAU = 6.28318530718;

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

float fbmCloud(vec2 p) {
  float v = 0.0;
  float a = 0.52;
  mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 5; i++) {
    v += a * noise2D(p);
    p = rot * p * 2.04 + vec2(2.3, 7.1);
    a *= 0.49;
  }
  return v;
}

// Seamless dual-phase flow-advected fBm: travels continuously along vel without loop seams
float fbmFlow(vec2 p, vec2 vel, float loopT) {
  float pA = fract(loopT);
  float pB = fract(loopT + 0.5);
  float wB = abs(2.0 * pA - 1.0);
  float w = smoothstep(0.0, 1.0, wB);
  float a = fbm2(p + vel * pA);
  float b = fbm2(p + vel * pB + vec2(11.3, 5.7));
  return mix(a, b, w);
}

float fbmCloudFlow(vec2 p, vec2 vel, float loopT) {
  float pA = fract(loopT);
  float pB = fract(loopT + 0.5);
  float wB = abs(2.0 * pA - 1.0);
  float w = smoothstep(0.0, 1.0, wB);
  float a = fbmCloud(p + vel * pA);
  float b = fbmCloud(p + vel * pB + vec2(17.1, 8.9));
  return mix(a, b, w);
}

vec3 acesFilm(vec3 x) {
  const float a = 2.51, b = 0.03, c = 2.43, d = 0.59, e = 0.14;
  return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
}

// Exact periodic Pacific multi-octave swell + flow-looped capillary chop
float oceanWaveHeight(
  vec2 xz,
  float loopT,
  float detailAtten,
  vec2 wDir,
  float swellScale,
  float turb
) {
  vec2 wPerp = vec2(-wDir.y, wDir.x);
  float phi = loopT * TAU;

  // 1. Primary Pacific groundswell (1 exact cycle per loop)
  float p1 = dot(xz, wDir) * 0.095 - phi * 1.0 + sin(dot(xz, wPerp) * 0.045) * 0.55;
  float h = pow(0.5 + 0.5 * sin(p1 + 0.48 * sin(p1 * 0.72 + phi * 1.0)), 1.62) * 1.16 * swellScale;

  // 2. Oblique secondary cross-swell (1 exact cycle per loop)
  vec2 d2 = normalize(wDir * 0.65 + wPerp * 0.76);
  float p2 = dot(xz, d2) * 0.175 - phi * 1.0;
  h += (sin(p2) * 0.5 + 0.5) * 0.42 * swellScale;

  // 3. Mid-scale wind waves (2 exact cycles per loop)
  vec2 d3 = normalize(wDir * 0.35 - wPerp * 0.94);
  float p3 = dot(xz, d3) * 0.36 - phi * 2.0;
  h += sin(p3 + sin(dot(xz, wDir) * 0.24 + phi * 1.0) * 0.52) * 0.22 * turb;

  // 4. Distance-gated high-frequency chop & capillary detail (3 exact cycles + flow fBm)
  if (detailAtten > 0.02) {
    float p4 = dot(xz, normalize(wDir * 0.88 - wPerp * 0.48)) * 0.74 - phi * 3.0;
    h += sin(p4) * 0.09 * turb * detailAtten;

    float warp = fbmFlow(xz * 0.075, vec2(0.72, -0.56), loopT);
    float chop = fbmFlow(xz * 0.21 + vec2(warp * 1.85, 0.0), vec2(0.0, -1.65), loopT);
    float cap = fbmFlow(xz * 0.78, vec2(-2.4, 1.8), loopT);
    h += ((chop - 0.5) * 0.44 + (cap - 0.5) * 0.12) * turb * detailAtten;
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

vec3 sampleSeascapeSky(vec3 dir, vec3 sunDir, vec3 moonDir, float includeDisks) {
  float upT = clamp(dir.y, 0.0, 1.0);
  vec2 horizDir = normalize(dir.xz + vec2(1e-5, 0.0));
  vec2 sunHoriz = normalize(sunDir.xz + vec2(1e-5, 0.0));
  float sunAzimuth = clamp(0.5 + 0.5 * dot(horizDir, sunHoriz), 0.0, 1.0);
  float sunCos = max(dot(dir, sunDir), 0.0);
  float moonCos = max(dot(dir, moonDir), 0.0);

  float sunEl = sunDir.y;
  float daylight = smoothstep(0.08, 0.32, sunEl);
  float nightAmt = smoothstep(0.01, -0.14, sunEl);

  // Midday cerulean Pacific sky
  vec3 dayCol = mix(
    mix(vec3(0.42, 0.68, 0.88), vec3(0.68, 0.84, 0.96), pow(sunAzimuth, 1.25)),
    vec3(0.055, 0.22, 0.56),
    smoothstep(0.015, 0.68, upT)
  );

  // Golden hour sunset sky
  vec3 goldZenith  = mix(vec3(0.08, 0.14, 0.30), vec3(0.06, 0.14, 0.34), 0.45 + 0.55 * sunAzimuth);
  vec3 goldMid     = mix(vec3(0.22, 0.25, 0.44), vec3(0.66, 0.36, 0.40), 0.55 * sunAzimuth + 0.25);
  vec3 goldHorizon = mix(vec3(0.38, 0.31, 0.45), vec3(1.36, 0.62, 0.27) * uHorizonWarmth, pow(sunAzimuth, 1.2));
  vec3 goldCol = mix(goldHorizon, goldMid, smoothstep(0.015, 0.28, upT));
  goldCol = mix(goldCol, goldZenith, smoothstep(0.24, 0.82, upT));

  // Signature Chappuis Cobalt Blue Hour sky (deep royal-cobalt zenith + saturated indigo mid + crisp apricot-rose horizon!)
  vec3 bhZenith  = vec3(0.022, 0.088, 0.320);
  vec3 bhMid     = mix(vec3(0.065, 0.175, 0.455), vec3(0.18, 0.24, 0.50), pow(sunAzimuth, 1.45));
  vec3 bhHorizon = mix(
    vec3(0.16, 0.28, 0.54),
    vec3(0.92, 0.50, 0.36) * uHorizonWarmth,
    pow(sunAzimuth, 1.55)
  );
  vec3 blueHourCol = mix(bhHorizon, bhMid, smoothstep(0.012, 0.22, upT));
  blueHourCol = mix(blueHourCol, bhZenith, smoothstep(0.20, 0.72, upT));

  // Deep twilight / crescent dusk sky
  vec3 nightCol = mix(
    mix(vec3(0.026, 0.048, 0.11), vec3(0.15, 0.12, 0.22), pow(sunAzimuth, 2.2)),
    vec3(0.008, 0.018, 0.052),
    smoothstep(0.0, 0.58, upT)
  );

  vec3 col = mix(nightCol, blueHourCol, smoothstep(-0.18, -0.025, sunEl));
  col = mix(col, goldCol, smoothstep(-0.02, 0.065, sunEl));
  col = mix(col, dayCol, smoothstep(0.12, 0.36, sunEl));

  // Explicit Chappuis ozone blue-hour boost for crisp cobalt-indigo twilight
  col = mix(col, blueHourCol, uBlueHourBoost * 0.78);

  // Violet-amethyst alpenglow tint for rose-dawn & violet-afterglow scenes
  if (uVioletSkyBoost > 0.02) {
    vec3 violetMid = mix(vec3(0.28, 0.14, 0.38), vec3(0.74, 0.34, 0.44), pow(sunAzimuth, 1.3));
    float band = smoothstep(0.01, 0.24, upT) * (1.0 - smoothstep(0.26, 0.76, upT));
    col = mix(col, col * 0.72 + violetMid * 0.58, band * uVioletSkyBoost * 0.75);
  }

  // Subtle clearing storm tone
  vec3 stormSky = mix(vec3(0.16, 0.20, 0.27), vec3(0.05, 0.08, 0.13), smoothstep(0.0, 0.65, upT));
  col = mix(col, stormSky, uStorm * 0.75);

  // Sun disk & solar aureole
  float sunVis = smoothstep(-0.03, 0.035, sunEl) * (1.0 - uStorm * 0.75);
  if (sunVis > 0.005) {
    vec3 haloTint = mix(vec3(1.38, 0.64, 0.26), vec3(1.12, 1.10, 1.04), daylight);
    col += haloTint * pow(sunCos, 8.0) * 0.38 * sunVis;
    col += mix(vec3(1.75, 1.12, 0.62), vec3(1.8, 1.75, 1.65), daylight) * pow(sunCos, 85.0) * 0.72 * sunVis;
    if (includeDisks > 0.5) {
      col += vec3(2.4, 2.05, 1.58) * smoothstep(0.9985, 0.9995, sunCos) * sunVis;
    }
  }

  // Post-sunset / Blue Hour warm horizon afterglow band
  if (uBlueHourBoost > 0.05) {
    float belt = exp(-upT * 11.5) * pow(sunAzimuth, 1.4);
    col += vec3(0.76, 0.36, 0.25) * belt * 0.40 * uBlueHourBoost * uHorizonWarmth;
  }

  // Crisp Moon & high-altitude stars ONLY in true dusk/night (not competing with Blue Hour cumulus!)
  float moonVis = smoothstep(0.22, 0.78, nightAmt) * (1.0 - uStorm * 0.8);
  if (moonVis > 0.02) {
    col += vec3(0.14, 0.22, 0.38) * pow(moonCos, 16.0) * 0.45 * moonVis;
    col += vec3(0.58, 0.74, 0.96) * pow(moonCos, 240.0) * 0.55 * moonVis;
    if (includeDisks > 0.5) {
      col += vec3(1.65, 1.80, 2.05) * smoothstep(0.99945, 0.99975, moonCos) * moonVis;
    }
  }
  float starVis = max(moonVis, uBlueHourBoost * 0.42) * (1.0 - uStorm * 0.85);
  if (includeDisks > 0.5 && starVis > 0.05) {
    vec2 sph = vec2(atan(dir.x, -dir.z), asin(clamp(dir.y, -1.0, 1.0))) * 52.0;
    vec2 sCell = floor(sph);
    vec2 sLoc = fract(sph);
    float sRand = hash21(sCell);
    vec2 sOff = vec2(hash21(sCell + 19.3), hash21(sCell + 47.1)) * 0.7 + 0.15;
    float sDist = length(sLoc - sOff);
    float star = step(0.94, sRand) * smoothstep(0.11, 0.015, sDist) * smoothstep(0.12, 0.32, dir.y);
    float twink = 0.72 + 0.28 * sin(uLoopT * TAU + sRand * 62.0);
    col += vec3(0.86, 0.93, 1.0) * star * twink * starVis * 0.85;
  }

  // 3D Volumetric-Slab Sculpted Cumulus Cloud Deck (seamless downwind flow advection!)
  if (dir.y > 0.012) {
    vec2 seedShift = vec2(uSeedOffset * 13.7, uSeedOffset * 7.3);
    vec2 vel = vec2(0.22, -0.09);

    vec3 dayCloudBase   = vec3(0.38, 0.54, 0.76);
    vec3 dayCloudTop    = vec3(1.52, 1.50, 1.45);
    vec3 goldCloudBase  = vec3(0.18, 0.15, 0.28);
    vec3 goldCloudTop   = vec3(1.58, 0.80, 0.40);
    // Blue-hour cumulus: rich cobalt-indigo bellies + crisp silvery-periwinkle & sunset-coral lit domes!
    vec3 bhCloudBase    = vec3(0.055, 0.110, 0.280);
    vec3 bhCloudTop     = mix(vec3(0.46, 0.62, 0.92), vec3(1.06, 0.64, 0.52), pow(sunAzimuth, 1.25) * 0.68);
    vec3 nightCloudBase = vec3(0.020, 0.036, 0.078);
    vec3 nightCloudTop  = vec3(0.22, 0.32, 0.52);

    vec3 cBase = mix(goldCloudBase, dayCloudBase, daylight);
    vec3 cTop  = mix(goldCloudTop, dayCloudTop, daylight);
    cBase = mix(cBase, nightCloudBase, nightAmt);
    cTop  = mix(cTop, nightCloudTop, nightAmt);
    cBase = mix(cBase, bhCloudBase, uBlueHourBoost * 0.88);
    cTop  = mix(cTop, bhCloudTop, uBlueHourBoost * 0.88);
    cBase = mix(cBase, vec3(0.08, 0.11, 0.17), uStorm * 0.72);
    cTop  = mix(cTop,  vec3(0.52, 0.58, 0.66), uStorm * 0.58);

    float thresh = mix(0.58, 0.34, uCloudCover);
    vec3 lightDir = normalize(vec3(sunDir.x, max(sunDir.y, 0.18), sunDir.z));
    float forwardScatter = 0.58 + 0.42 * pow(sunCos, 1.8) * (1.0 - nightAmt * 0.7) + 0.42 * pow(moonCos, 2.2) * moonVis;

    // 6-layer vertical cumulus slab integration for billowing 3D cloud volume & shadowed undersides
    vec3 cloudAccum = vec3(0.0);
    float transmittance = 1.0;
    float elevFade = smoothstep(0.015, 0.14, dir.y);
    int steps = includeDisks > 0.5 ? 6 : 2;
    for (int i = 0; i < 6; i++) {
      if (i >= steps) break;
      float h = (float(i) + 0.5) / float(steps); // 0 = cloud base, 1 = cumulus crown
      float slabY = mix(1.05, 1.85, h);
      vec2 p = dir.xz * (slabY / (dir.y + 0.14)) * 0.54 + seedShift;

      // Cumulus turret taper: wide puffy base, narrower billowing domes higher up
      float baseShape = fbmCloudFlow(p, vel, uLoopT);
      float billow = fbmFlow(p * 2.15 + vec2(baseShape * 0.75, -h * 0.65), vel * 1.45, uLoopT);
      float domeProfile = smoothstep(0.0, 0.22, h) * (1.0 - smoothstep(0.52, 1.0, h * 0.96));
      float rawDensity = (baseShape * 0.68 + billow * 0.32) * (0.76 + 0.42 * domeProfile);
      float localD = smoothstep(thresh + h * 0.10, thresh + h * 0.10 + 0.19, rawDensity) * domeProfile;

      if (localD > 0.004) {
        // One-tap Beer-Lambert directional light probe toward sun + upward crown illumination
        vec2 pSun = p + lightDir.xz * 0.14;
        float sunOccl = fbmCloudFlow(pSun, vel, uLoopT);
        float lit = clamp((rawDensity - sunOccl) * 2.6 + h * 0.78 + 0.22, 0.0, 1.0);
        vec3 sampleCol = mix(cBase, cTop, clamp(lit * forwardScatter, 0.0, 1.0));
        // Subtle crisp silver-coral rim on upper cumulus domes
        sampleCol += cTop * pow(h, 2.2) * localD * 0.22;

        float stepAlpha = localD * mix(0.36, 0.52, clamp(uCloudSculpt - 0.5, 0.0, 1.0)) * elevFade;
        cloudAccum += transmittance * sampleCol * stepAlpha;
        transmittance *= (1.0 - stepAlpha);
        if (transmittance < 0.04) break;
      }
    }

    // Distance atmospheric aerial perspective blends far horizon clouds gracefully into sky glow
    float aerial = smoothstep(0.015, 0.20, dir.y);
    col = col * mix(1.0, transmittance, aerial) + cloudAccum * aerial;
  }

  return col;
}

void main() {
  vec2 uv = (gl_FragCoord.xy / uRes) * 2.0 - 1.0;
  uv.x *= uRes.x / uRes.y;

  // Slightly wider cinematic horizon placement (horizon ~53% up from bottom so sky + cumulus & ocean both shine!)
  vec3 ro = vec3(uSeedOffset * 18.0, 10.6, 0.0);
  vec3 forward = normalize(vec3(0.0, -0.115, -1.0));
  vec3 right = normalize(cross(forward, vec3(0.0, 1.0, 0.0)));
  vec3 up = cross(right, forward);
  vec3 rd = normalize(forward * 1.42 + right * uv.x + up * uv.y);

  vec3 sunDir = normalize(vec3(uSunAzimuth, uSunElev, -0.98));
  vec3 moonDir = normalize(vec3(-uSunAzimuth - 0.16, 0.24, -0.96));

  float daylight = smoothstep(0.08, 0.32, sunDir.y);
  float nightAmt = smoothstep(0.01, -0.14, sunDir.y);

  // Sky hemisphere
  if (rd.y >= -0.0015) {
    vec3 skyCol = sampleSeascapeSky(rd, sunDir, moonDir, 1.0);
    vec3 skyOut = acesFilm(skyCol);
    fragColor = vec4(skyOut, 1.0);
    return;
  }

  // Ocean ray-plane intersection + 1-step height refinement
  float tPlane = -ro.y / rd.y;
  float dist = clamp(tPlane, 2.0, 1200.0);
  vec3 p0 = ro + rd * dist;

  vec2 wDir = normalize(vec2(sin(uWaveAngle), cos(uWaveAngle)));
  float swellScale = 1.04 + uStorm * 0.24;
  float turb = uWind;

  float detailAtten = 1.0 - smoothstep(65.0, 760.0, dist);
  float h0 = oceanWaveHeight(p0.xz, uLoopT, detailAtten, wDir, swellScale, turb);

  float tRef = (h0 - ro.y) / rd.y;
  dist = clamp(mix(tPlane, tRef, 0.65), 2.0, 1200.0);
  vec3 worldPos = ro + rd * dist;
  detailAtten = 1.0 - smoothstep(65.0, 760.0, dist);

  float eps = mix(0.28, 2.5, smoothstep(48.0, 640.0, dist));
  float hC = oceanWaveHeight(worldPos.xz, uLoopT, detailAtten, wDir, swellScale, turb);
  float hX = oceanWaveHeight(worldPos.xz + vec2(eps, 0.0), uLoopT, detailAtten, wDir, swellScale, turb);
  float hZ = oceanWaveHeight(worldPos.xz + vec2(0.0, eps), uLoopT, detailAtten, wDir, swellScale, turb);

  vec3 N = normalize(vec3(hC - hX, eps * 0.84, hC - hZ));
  vec3 V = normalize(ro - worldPos);
  float NdotV = max(dot(N, V), 0.001);
  float horizonFade = smoothstep(140.0, 920.0, dist);

  float sigma = 0.048 + turb * 0.044 + horizonFade * 0.042;
  float fres = roughSeaFresnel(NdotV, sigma);
  vec3 R = reflect(-V, N);
  R.y = max(R.y, 0.012);
  vec3 reflCol = sampleSeascapeSky(R, sunDir, moonDir, 0.0);

  // Diurnal deep water body
  vec3 deepGold  = vec3(0.012, 0.056, 0.098);
  vec3 deepDay   = vec3(0.008, 0.078, 0.165);
  vec3 deepBh    = vec3(0.008, 0.028, 0.076);
  vec3 deepNight = vec3(0.004, 0.014, 0.036);
  vec3 deepBody = mix(deepGold, deepDay, daylight);
  deepBody = mix(deepBody, deepNight, nightAmt);
  deepBody = mix(deepBody, deepBh, uBlueHourBoost * 0.78);
  deepBody = mix(deepBody, vec3(0.006, 0.115, 0.155), uWaterTealBoost * 0.55 * (1.0 - nightAmt * 0.7));

  // Subsurface scattering through backlit wave crests
  float sunVis = smoothstep(-0.04, 0.04, sunDir.y) * (1.0 - uStorm * 0.65);
  float sssMask = pow(clamp(dot(V, -sunDir + N * 0.46), 0.0, 1.0), 3.0) *
                  smoothstep(0.48, 1.44, hC) * (1.0 - horizonFade * 0.75) * max(sunVis, uBlueHourBoost * 0.25);
  vec3 sssTint = mix(vec3(0.04, 0.46, 0.44), vec3(0.03, 0.48, 0.54), daylight);
  sssTint = mix(sssTint, vec3(0.02, 0.64, 0.58), uWaterTealBoost * 0.75);
  sssTint = mix(sssTint, vec3(0.04, 0.24, 0.44), uBlueHourBoost * 0.65);
  vec3 sssGlow = sssTint * sssMask * (1.15 + uWaterTealBoost * 0.55);

  // Cox-Munk glitter column
  float sigma2 = sigma * sigma * (1.0 + horizonFade * 2.2);
  vec3 glitterCol = vec3(0.0);
  if (sunVis > 0.01) {
    vec3 Hsun = normalize(V + sunDir);
    vec2 gSun = coxMunkGlitterLobe(N, Hsun, sigma2);
    vec3 sunGlitTint = mix(vec3(1.68, 0.90, 0.42), vec3(1.52, 1.50, 1.42), daylight);
    glitterCol += sunGlitTint * (gSun.x * 0.11 + gSun.y * 0.20) * sunVis * (1.0 - horizonFade * 0.42);
  }
  // Blue-hour warm horizon sheen path on calm ocean swells
  if (uBlueHourBoost > 0.05) {
    vec3 afterglowDir = normalize(vec3(uSunAzimuth, 0.045, -0.98));
    vec3 Hbh = normalize(V + afterglowDir);
    vec2 gBh = coxMunkGlitterLobe(N, Hbh, sigma2 * 1.4);
    glitterCol += vec3(0.92, 0.56, 0.48) * (gBh.x * 0.04 + gBh.y * 0.14) * uBlueHourBoost * (1.0 - horizonFade * 0.35);
  }
  float moonVis = max(nightAmt, uBlueHourBoost * 0.22) * (1.0 - uStorm * 0.75);
  if (moonVis > 0.02) {
    vec3 Hmoon = normalize(V + moonDir);
    vec2 gMoon = coxMunkGlitterLobe(N, Hmoon, sigma2 * 1.15);
    glitterCol += vec3(0.72, 0.88, 1.24) * (gMoon.x * 0.10 + gMoon.y * 0.18) * moonVis * (1.0 - horizonFade * 0.4);
  }

  // Gentle crest foam (seamless flow-looped)
  float slopeMag = length(N.xz);
  float foamNoise = fbmFlow(worldPos.xz * 0.52, vec2(0.85, -1.05), uLoopT);
  float foamRaw = slopeMag * 1.08 + (hC - 1.08) * 0.32 + foamNoise * 0.34;
  float foam = smoothstep(0.52, 0.78, foamRaw) *
               smoothstep(0.35, 0.74, foamNoise) *
               detailAtten * 0.36;
  vec3 foamCol = mix(vec3(0.88, 0.84, 0.80), vec3(0.88, 0.94, 0.98), daylight);
  foamCol = mix(foamCol, vec3(0.36, 0.46, 0.66), max(nightAmt, uBlueHourBoost * 0.75));

  // Subtle twilight bioluminescent shimmer when enabled
  float bioWave = smoothstep(0.34, 0.70, slopeMag * 1.55 + (hC - 0.88) * 0.52) *
                  smoothstep(0.40, 0.78, fbmFlow(worldPos.xz * 0.32, vec2(-0.85, 0.65), uLoopT));
  vec3 bioGlow = vec3(0.06, 0.74, 1.22) * bioWave * uBio * detailAtten * 1.2;

  vec3 horizCol = sampleSeascapeSky(normalize(vec3(rd.x, 0.018, rd.z)), sunDir, moonDir, 0.0);
  vec3 beauty = mix(deepBody + sssGlow, reflCol, fres) + glitterCol + bioGlow;
  beauty = mix(beauty, foamCol, foam);
  beauty = mix(beauty, horizCol * 0.94, smoothstep(180.0, 960.0, dist));

  vec3 outCol = acesFilm(beauty);
  fragColor = vec4(outCol, 1.0);
}
`;

function compileShader(gl: WebGL2RenderingContext, type: number, src: string) {
  const sh = gl.createShader(type)!;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    throw new Error(`SeamlessOceanShader compile error: ${gl.getShaderInfoLog(sh)}`);
  }
  return sh;
}

interface GlState {
  gl: WebGL2RenderingContext;
  prog: WebGLProgram;
  uRes: WebGLUniformLocation | null;
  uLoopT: WebGLUniformLocation | null;
  uSeedOffset: WebGLUniformLocation | null;
  uSunElev: WebGLUniformLocation | null;
  uSunAzimuth: WebGLUniformLocation | null;
  uWind: WebGLUniformLocation | null;
  uWaveAngle: WebGLUniformLocation | null;
  uCloudCover: WebGLUniformLocation | null;
  uCloudSculpt: WebGLUniformLocation | null;
  uStorm: WebGLUniformLocation | null;
  uBio: WebGLUniformLocation | null;
  uBlueHourBoost: WebGLUniformLocation | null;
  uHorizonWarmth: WebGLUniformLocation | null;
  uWaterTealBoost: WebGLUniformLocation | null;
  uVioletSkyBoost: WebGLUniformLocation | null;
}

export interface SeamlessOceanShaderProps {
  width: number;
  height: number;
  /** Normalized loop progress in [0, 1) */
  loopT: number;
  mood: SeascapeMoodPreset;
  seedOffset?: number;
}

/**
 * Synchronous, frame-accurate WebGL2 renderer for seamless looping Pacific OG seascapes.
 */
export const SeamlessOceanShader: React.FC<SeamlessOceanShaderProps> = ({
  width,
  height,
  loopT,
  mood,
  seedOffset = 0,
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
        throw new Error(`SeamlessOceanShader link error: ${gl.getProgramInfoLog(prog)}`);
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
        uLoopT: gl.getUniformLocation(prog, "uLoopT"),
        uSeedOffset: gl.getUniformLocation(prog, "uSeedOffset"),
        uSunElev: gl.getUniformLocation(prog, "uSunElev"),
        uSunAzimuth: gl.getUniformLocation(prog, "uSunAzimuth"),
        uWind: gl.getUniformLocation(prog, "uWind"),
        uWaveAngle: gl.getUniformLocation(prog, "uWaveAngle"),
        uCloudCover: gl.getUniformLocation(prog, "uCloudCover"),
        uCloudSculpt: gl.getUniformLocation(prog, "uCloudSculpt"),
        uStorm: gl.getUniformLocation(prog, "uStorm"),
        uBio: gl.getUniformLocation(prog, "uBio"),
        uBlueHourBoost: gl.getUniformLocation(prog, "uBlueHourBoost"),
        uHorizonWarmth: gl.getUniformLocation(prog, "uHorizonWarmth"),
        uWaterTealBoost: gl.getUniformLocation(prog, "uWaterTealBoost"),
        uVioletSkyBoost: gl.getUniformLocation(prog, "uVioletSkyBoost"),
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
    gl.uniform1f(st.uLoopT, loopT);
    gl.uniform1f(st.uSeedOffset, seedOffset);
    gl.uniform1f(st.uSunElev, mood.sunElevation);
    gl.uniform1f(st.uSunAzimuth, mood.sunAzimuth);
    gl.uniform1f(st.uWind, mood.windStrength);
    gl.uniform1f(st.uWaveAngle, mood.waveAngle);
    gl.uniform1f(st.uCloudCover, mood.cloudCover);
    gl.uniform1f(st.uCloudSculpt, mood.cloudSculpt);
    gl.uniform1f(st.uStorm, mood.storm);
    gl.uniform1f(st.uBio, mood.bioluminescence);
    gl.uniform1f(st.uBlueHourBoost, mood.blueHourBoost);
    gl.uniform1f(st.uHorizonWarmth, mood.horizonWarmth);
    gl.uniform1f(st.uWaterTealBoost, mood.waterTealBoost);
    gl.uniform1f(st.uVioletSkyBoost, mood.violetSkyBoost);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }, [width, height, loopT, mood, seedOffset]);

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
      }}
    />
  );
};
