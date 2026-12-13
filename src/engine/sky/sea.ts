/*
 * hash() uses a variant of David Hoskins’ Hash without Sine.
 * https://www.shadertoy.com/view/4djSRW
 *
 * Copyright (c)2014 David Hoskins.
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */
export const sea = `#version 300 es
precision highp float;
in vec2 v_uv;
out vec4 outColor;
uniform sampler2D u_sky;
uniform float u_scale;
uniform sampler2D u_atlas;
uniform float u_atlasChars;
uniform vec2 u_res;
uniform float u_time;
uniform float u_waveMix;
uniform float u_horizon;
uniform float u_dusk;
uniform vec3 u_sun;
uniform float u_intensity;
uniform float u_audioEnergy;
uniform float u_print;
uniform float u_cell;
uniform float u_hold;
uniform float u_focus;
uniform vec3 u_tintColor;
uniform vec3 u_accentColor;
uniform vec4 u_pulses[4];
uniform vec3 u_pulseColors[4];
const float focal = 1.28;

float hash(vec2 p) {
  vec3 a = fract(p.xyx * vec3(.1031, .103, .0973));
  a += dot(a, a.yzx + 33.33);
  return fract((a.x + a.y) * a.z);
}

vec3 sky(vec2 uv) {
  vec2 c = vec2(.5 + (uv.x - .5) / 1.28, (u_horizon - uv.y) / 1.22);
  vec3 t = textureLod(u_sky, clamp(c, .001, .999) * u_scale, 0.).rgb;
  return t * t / max(vec3(.014), 1. - t * t);
}

// Camera height is 1.8 metres. A screen-space drop is mapped through
// the same perspective as each water sample before measuring distance.
vec2 water(vec2 uv) {
  float a = u_res.x / u_res.y;
  return 1.8 * vec2((uv.x - .5) * a, focal) / max(.002, uv.y - u_horizon);
}

vec3 sea(vec2 uv, float depth, float footprint) {
  float a = u_res.x / u_res.y;
  vec2 pos = water(uv);
  vec3 viewRay = normalize(vec3((uv.x - .5) * a, -depth, focal));
  // Reduce frequencies below two samples per cycle toward the horizon.
  float span = footprint * (pos.y / max(depth, .002)) / u_res.y;
  vec2 slope = vec2(0.);
  float k = .61;
  vec2 dir = vec2(.817, -.577);
  float t = .53 * u_time;
  float amp = .072;
  for (int i = 0; i < 14; i++) {
    float phase = dot(pos, dir) * k - t * sqrt(9.81 * k) + float(i) * 2.1;
    float weight = 1. - smoothstep(.7, 2.7, k * span * (abs(dir.y) + .19));
    float s = sin(phase), c = cos(phase);
    slope += dir * amp * weight * c * (.84 + .44 * s);
    pos += dir * (.31 * s * weight / k);
    dir = mat2(-.7714, .6363, -.6363, -.7714) * dir;
    amp *= .922;
    k *= 1.396;
  }
  vec3 ripple = vec3(0.);
  vec2 here = water(uv);
  for (int i = 0; i < 4; i++) {
    vec4 pulse = u_pulses[i];
    if (pulse.w <= 0.) continue;
    float age = pulse.z;
    vec2 origin = water(vec2(pulse.x, max(pulse.y, u_horizon + .124)));
    vec2 delta = here - origin;
    // Let the packet ride over the local swell. A small warp keeps
    // every crest attached to the surface as the field turns.
    float r = length(delta);
    vec2 radial = delta / max(.01, r);
    float across = dot(slope, radial);
    float run = r + .34 * across * u_waveMix * smoothstep(.0, .65, r);
    float band = run - 1.73 * age;
    float env = pulse.w * smoothstep(.0, .13, age) * exp(-age * .67)
      * exp(-band * band / (.33 + age * .42)) * (1. - smoothstep(.065, .18, span));
    float phase = band * 9.8 + 2.35 * age - .53 * band * band;
    float contour = cos(phase);
    float shoulder = sin(phase);
    // Change the normal first. Only facets close to the crest pick up
    // the ink. Break the highlight wherever the underlying swell falls away.
    float catchLight = smoothstep(-.091, .115, across - .028 * radial.y);
    float crest = pow(max(0., contour), 9.) * (.055 + .945 * catchLight);
    float veil = pow(max(0., shoulder), 3.);
    slope += .51 * env * (contour + .24 * sin(phase + phase)) * radial;
    ripple += u_pulseColors[i] * env * (1.42 * crest + .077 * veil);
  }
  vec3 normal = normalize(vec3(-slope.x * u_waveMix, 1., -slope.y * u_waveMix));
  vec3 mirror = reflect(viewRay, normal);
  vec2 reflected = mirror.xy * focal / max(.35, mirror.z);
  vec2 sampleAt = vec2(.5 + reflected.x / a, u_horizon - max(.006, reflected.y));
  vec3 colour = sky(sampleAt);
  float glancing = pow(1. - clamp(dot(-viewRay, normal), 0., 1.), 4.);
  vec3 waterColour = mix(vec3(.008, .053, .08), vec3(.004,.022,.037), u_dusk);
  vec3 light = mix(waterColour, colour, .14 + .73 * glancing);
  if (u_sun.z > 0.) {
    // A facet that bisects the directions to the eye and to the sun
    // sends a glint to the camera. Integrate a small spread of unresolved
    // facet slopes around the wave normal. Flat water keeps a single disc.
    vec3 source = normalize(vec3((u_sun.x - .5) * a, u_horizon - u_sun.y, focal));
    vec3 halfway = normalize(source - viewRay);
    vec2 delta = halfway.xz / max(.001, halfway.y) - normal.xz / normal.y;
    float width = .041;
    float glint = exp(-dot(delta, delta) / (2. * width * width));
    float breeze = smoothstep(0., .47, u_waveMix);
    light *= 1. - breeze * .29;
    light += u_sun.z * vec3(1.71, .84, .33) * glint * breeze;
  }
  light += ripple;
  return mix(sky(vec2(uv.x, u_horizon)), light, .41 + .59 * smoothstep(0., .013, depth));
}

void main() {
  vec2 uv = vec2(v_uv.x, 1. - v_uv.y);
  float depth = uv.y - u_horizon;
  vec3 raw = depth <= 0. ? sky(uv) : sea(uv, depth, 1.);
  raw *= 1. + .17 * u_audioEnergy;
  vec3 lit = pow(raw / (raw + .73), vec3(.5));
  float brightness = dot(lit, vec3(.22,.69,.09));
  lit = mix(vec3(brightness), lit, 1.22);
  vec2 cell = uv * u_res / vec2(u_cell, 1.58 * u_cell);
  vec2 centre = (floor(cell) + .5) * vec2(u_cell, 1.58 * u_cell) / u_res;
  // Sample a stable cell centre for the sky and a low-pass reflection
  // for the sea, keeping individual letters intact on moving water.
  vec3 cellLight = sky(vec2(centre.x, u_horizon - abs(centre.y - u_horizon)));
  float waterDepth = centre.y - u_horizon;
  if (waterDepth > 0. && u_print > .05) {
    vec3 wave = sea(centre, waterDepth, max(1., u_cell * .34));
    cellLight = mix(cellLight, wave, smoothstep(.05, .25, u_print));
  }
  float ink = dot(sqrt(cellLight / (cellLight + .69)), vec3(.25,.65,.1));
  float slot = clamp((ink - .11) * 1.38, 0., .999) * (u_atlasChars - 1.);
  float left = floor(slot);
  vec2 coords = vec2(left + fract(cell.x), fract(cell.y));
  float glyph = mix(texture(u_atlas, coords / vec2(u_atlasChars, 1.)).r,
                    texture(u_atlas, (coords + vec2(1.,0.)) / vec2(u_atlasChars, 1.)).r,
                    fract(slot));
  vec2 margin = (uv - vec2(u_focus, .46)) * vec2(1.23, 1.);
  float vignette = smoothstep(.17, .84, length(margin));
  float hold = mix(1., .17 + .83 * vignette, u_hold);
  vec3 colour = mix(u_tintColor, u_accentColor, smoothstep(.13, .79, brightness));
  vec3 printed = .67 * lit + colour * (.086 + .52 * brightness) * glyph;
  vec3 finish = mix(lit, printed, u_print);
  float paper = .012 * (hash(gl_FragCoord.xy) - .5);
  vec3 base = vec3(.014, .032, .045) + (1. - vignette) * vec3(.008,.014,.02);
  outColor = vec4(base + paper + u_intensity * finish * hold, 1.);
}
`;
