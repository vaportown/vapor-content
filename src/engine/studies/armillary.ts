import { relief } from "./relief";
import { primes, ringPose, ringSize, ringWidth, ringRim } from "./rings";

const shader = `#version 300 es
precision highp float;
in vec2 v_uv;
layout(location=0) out vec4 colour;
layout(location=1) out float height;
uniform float u_time;
uniform vec2 u_res;

const float tau = 6.28318530718;
const float divisions[8] = float[8](${primes.map(n => n + ".").join(",")});
const float width = ${ringWidth}, rim = ${ringRim};
const vec3 eye = vec3(0.,0.,5.);
uniform vec4 u_pose[8];
float radius(float i) { return u_pose[int(i)].x; }

// Columns are the radial basis and axle, in world coordinates.
mat3 basis(float i) {
  float a = u_pose[int(i)].y;
  float b = u_pose[int(i)].z;
  vec3 x = vec3(cos(a), sin(a), 0.);
  vec3 y = vec3(-x.y * cos(b), x.x * cos(b), sin(b));
  return mat3(x,y,cross(x,y));
}

struct Hit {
  float t, index, marks, angle, u;
  vec3 normal, radial, axis;
  bool face;
};

void record(inout Hit h, float t, vec3 p, float i, float n, mat3 axes, bool face) {
  if (t <= 0. || t >= h.t) return;
  vec3 radial = axes * vec3(normalize(p.xy), 0.);
  float w = (length(p.xy) - radius(i)) / width;
  float v = p.z / rim;
  vec3 N = face ? sign(v) * axes[2] : sign(w) * radial;
  vec3 corner = face ? sign(w) * radial : sign(v) * axes[2];
  float u = face ? w : v;
  N = normalize(N + corner * .87 * smoothstep(.76, 1., abs(u)));
  float a = atan(p.y,p.x) + u_pose[int(i)].w;
  h = Hit(t, i, n, a, u, N, radial, axes[2], face);
}

void intersect(inout Hit h, vec3 d, float index, float n) {
  mat3 axes = basis(index);
  vec3 o = eye * axes;
  vec3 ray = d * axes;
  float r = radius(index);
  // Top and underside of the annulus. A shallow view also sees its
  // outer and inner walls. Keep whichever surface is closest.
  for (int j = -1; j <= 1; j += 2) {
    float s = float(j);
    if (abs(ray.z) > .00001) {
      float t = (s * rim - o.z) / ray.z;
      vec3 p = o + ray * t;
      if (abs(length(p.xy) - r) <= width) record(h, t, p, index, n, axes, true);
    }
    float a = dot(ray.xy, ray.xy);
    float b = dot(o.xy, ray.xy);
    float c = dot(o.xy,o.xy) - (r + s * width) * (r + s * width);
    float disc = b * b - a * c;
    if (disc < 0. || a < .000001) continue;
    float t = (-b - s * sqrt(disc)) / a;
    vec3 p = o + ray * t;
    if (abs(p.z) <= rim) record(h, t, p, index, n, axes, false);
  }
}

float stripe(float x, float width) {
  return 1. - smoothstep(.0, width, abs(x));
}

vec3 engrave(Hit h, vec3 rd) {
  vec3 pos = eye + h.t * rd;
  vec3 V = normalize(-rd), N = h.normal;
  vec3 tint = mod(h.index, 3.) == 1. ? vec3(.15,.67,.76) : vec3(.94,.49,.16);
  float u = h.u;
  float divisions = h.angle * h.marks / tau;
  float phase = fract(divisions + .5) - .5;
  float stepSize = tau * radius(h.index) / h.marks;
  float x = phase * stepSize / width;
  float major = stripe(x,.145);
  float tick = stripe((fract(8. * divisions + .5) - .5) * stepSize / (8. * width), .102);
  float track = stripe(abs(u) - .72, .084);
  float edge = smoothstep(.735, .81, abs(u));
  float mark = h.face ? tick * smoothstep(.06,.12,u) + major * smoothstep(-.17,-.05,u) : tick;
  float groove = .5 + .5 * sin(29. * u + .28 * sin(97. * h.angle));
  float engineTurn = .5 + .5 * sin(13. * u + 2.6 * sin(divisions * tau * 4.));
  vec2 jewel = vec2(x, u + .29) / .387;
  float dist = length(jewel);
  float socket = h.face ? 1. - smoothstep(.89, 1.14, dist) : 0.;
  float gem = h.face ? 1. - smoothstep(.58, .75, dist) : 0.;
  vec3 along = cross(h.axis, h.radial);
  vec3 bevel = along * jewel.x + h.radial * jewel.y;
  N = normalize(N + gem * bevel * 1.42 + (h.face ? h.radial : h.axis) * (.14 * u + .016 * groove));
  vec3 R = reflect(-V,N);
  // Large soft boxes, a grazing strip and blue bounce from below.
  float key = pow(max(0., dot(R, normalize(vec3(-.67,.73,.38)))), 15.);
  float strip = exp(-220. * pow(abs(R.z + .34 * R.x - .33), 2.));
  float fill = pow(max(0., dot(R,normalize(vec3(.64,-.25,.73)))), 6.);
  float shine = pow(max(0., cos(h.angle - .63 * h.index - u_time * .34)), 18.);
  float occ = .31 + .69 * smoothstep(-.7, .63, pos.z);
  for (int i=0; i<8; ++i) {
    if (float(i) <= h.index) continue;
    vec3 L = normalize(vec3(-.65, .78, .58));
    vec3 axis = basis(float(i))[2];
    float l = dot(L, axis);
    if (abs(l) < .015) continue;
    float t = -dot(axis, pos) / l;
    float diff = abs(length(pos + t * L) - radius(float(i)));
    if (t > 0.) occ *= .52 + .48 * smoothstep(.012, .046 + .09 * t, diff);
  }
  float edgeLight = edge * (.43 + 2.42 * shine + .41 * sin(h.angle * 6. + h.index));
  float finish = .051 + .042 * groove + .034 * engineTurn + .84 * shine;
  vec3 light = tint * (finish + edgeLight + 4.1 * key + .77 * strip) +
    vec3(.29,.56,.86) * (.18 * fill + .10 * max(0.,-N.y));
  light *= occ * (1. - .91 * clamp(mark + track, 0., 1.));
  light += tint * (track * 1.5 + .62 * major) * (.64 + 2.1 * shine);
  light += (tint + .2) * (3.15 * shine * shine + 2.2 * strip) * (edge + .39 * track);
  light = mix(light, .034 * tint, socket);
  light += (tint + .12) * stripe(dist - .9, .14) * socket;
  light += gem * mix(vec3(1.,.62,.158), vec3(.25,.96,1.), mod(h.index, 2.)) *
    (3.8 + 2.4 * key + 3.3 * strip + 3.8 * pow(max(0.,sin(h.angle * 3. + u_time)), 6.));
  return max(light, 0.);
}

void main() {
  vec2 q = (v_uv - .5) * vec2(2.35, -2.35);
  vec3 ray = vec3(q * .2, -1.);
  Hit h;
  h.t = 8.;
  for (int i=0; i<8; i++) intersect(h, ray, float(i), divisions[i]);
  float r = length(q);
  vec3 c = vec3(.003,.034,.044) * exp(-4.2 * r*r);
  height = .18;
  if (h.t < 8.) {
    c = engrave(h, ray);
    height = .5 + (5. - h.t) * .48;
  }
  float core = .131;
  if (r < core && h.t > 5. - sqrt(max(0., core * core - r * r))) {
    vec3 p = vec3(q, sqrt(core * core - r * r)) / core;
    vec3 uv = p * basis(1.);
    float line = stripe(sin(atan(uv.y,uv.x) * 12. + u_time), .22) +
      stripe(sin(asin(clamp(uv.z,-1.,1.)) * 12.), .21);
    c = vec3(.02,.315,.42) * (.134 + 1.18 * line + 6.8 * pow(1. - p.z, 2.));
    c += vec3(1.,.73,.32) * (.56 * stripe(uv.z, .05) + 1.7 * stripe(p.z, .25));
    height = .5 + p.z * core * .48;
  }
  // Preserve the silhouette separately from the blue bounce in the plate.
  colour = vec4(sqrt(c / (.41 + c)), float(h.t < 8. || r < core));
}`;

export const armillary = relief(shader, 2 * ringSize, 2 * ringSize, (gl, program, time) => {
  gl.uniform4fv(gl.getUniformLocation(program, "u_pose[0]"),
    ringPose(time).flatMap(({ radius, azimuth, tilt, spin }) => [radius, azimuth, tilt, spin]));
});
