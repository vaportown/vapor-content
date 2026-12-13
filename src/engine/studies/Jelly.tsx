import React from "react";
import * as THREE from "three";
import { Exposure, noise } from "./Exposure";

// The grid stores material coordinates. A frame can be drawn at any
// time without simulating the swimming cycle from the beginning.
function anatomy() {
  const random = noise(185);
  const xyz: number[] = [], ink: number[] = [];
  function add(u: number, v: number, kind: number, offset = 0) {
    xyz.push(u, v, kind);
    ink.push(offset, random());
  }
  for (let i = 0; i < 1780; i++) {
    const position = i / 1780;
    for (let j = 0; j <= 255; j++) add(position, (j + random()) / 256, 0);
    for (let j = 0; j < 11; j++) add(position, j / 11, 1);
  }
  for (let i = 0; i < 24; i++) {
    for (let j = 0; j <= 447; j++) {
      add(i / 24, j / 447, 2);
      for (let k = -2; k <= 2; k++) {
        add(i / 24, j / 447, 3, k);
      }
    }
  }
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 524; j++) {
      for (let k = -22; k <= 22; k++) add(i * .25, j / 524, 4, k / 22);
    }
  }
  for (let i = 0; i < 1900; i++) add(random(), random(), 5, random());
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(xyz, 3));
  geometry.setAttribute("ink", new THREE.Float32BufferAttribute(ink, 2));
  return geometry;
}

const veil = `
attribute vec2 ink;
const float tau = 6.28318530718;
mat2 turn(float a) { return mat2(cos(a),sin(a),-sin(a),cos(a)); }

// The crest of the contraction travels to the skirt before the arms
// follow. The projected area shrinks as the dome rises.
vec3 bell(float a, float v, float t) {
  float angle = v * 1.715;
  float wave = .5 + .5 * sin(t - v * 1.68);
  float fold = sin(16. * a + .5 * sin(t + a * 8.));
  float scallop = .5 + .5 * sin(8. * a);
  float radius = sin(angle) * (352. - 56. * wave - 22. * wave * pow(v, 4.));
  radius += (8. * fold + 17. * scallop) * v * v;
  float y = 108. + cos(angle) * (175. + 49. * wave) + (17. * scallop + 6. * fold) * pow(v, 5.);
  return vec3(cos(a) * radius, y, sin(a) * radius);
}

void main() {
  float a = position.x * tau, v = position.y, part = position.z;
  float seed = ink.y, phase = uTime * 2.48;
  vec3 p = bell(a, v, phase);
  vec3 blue = vec3(.058,.52,.64), amber = vec3(1.,.34,.068), silk = vec3(.63,.93,1.);
  vec3 c = blue;
  float size = 2.6;
  if (part < .5) {
    vec3 n = normalize(cross(bell(a+.002, v, phase)-p, bell(a,v+.002,phase)-p));
    float edge = pow(1. - abs(dot(n,normalize(vec3(.0,.32,1.)))), 5.);
    float net = pow(.5 + .5 * cos(a*48. + 1.9 * sin(v*17.+a*16.)), 3.);
    float light = .016 + .26 * edge + .034 * net;
    c = mix(blue, silk, edge) * light * (.34 + seed) * smoothstep(0.,.44,v);
    size = 3.16;
  } else if (part < 1.5) {
    p = bell(a, 1., phase);
    p.y += 11. * (v - .5) + 2.6 * sin(72. * a);
    p.xz *= 1. - v * .036;
    c = mix(amber, silk, v) * (.28 + 1.3 * pow(sin(3.14159*v), 6.));
  } else if (part < 2.5) {
    p = bell(a + .018 * sin(v * 8. + a * 12.), v, phase);
    c = mix(amber, silk, v) * (.08 + .82 * sin(v * 3.14159));
    size = 2.32;
  } else if (part < 3.5) {
    a += ink.x * tau / 120.;
    p = bell(a, 1., phase);
    float trail = .56 + .44 * cos(a * 7.);
    float lag = phase - 4.9 * v;
    p.xz *= 1. - v * (.23 + .1 * cos(lag)) + .04 * sin(13. * v);
    p.y -= v * (145. + trail * 284.);
    p.x += v * (34. * cos(lag + a) + 75. * sin(.61 * phase - v * 4.));
    c = mix(blue, amber, trail) * (.38 + .58 * seed) * (1. - v * v);
    size = 1.96;
  } else if (part < 4.5) {
    float side = ink.x;
    float w = phase - v * 5.1;
    float angle = a + 2.8 * v + .44 * sin(w + 1.3 * a);
    float rad = 54. + 32. * sin(v * 12. - .64 * phase + a) + 23. * v;
    float lace = 6. * sin(v * 55. + a - phase) + 4. * sin(v * 83. - w);
    vec2 arm = vec2(rad + (22. + 21. * sin(v * 3.14159)) * side, lace * side * side);
    float y = 215. - v * (598. + 37. * sin(a + w * .38)) + lace * side;
    arm = turn(angle + .44 * sin(v * 24. + w + a)) * arm;
    p = vec3(arm.x + 88. * v * sin(w * .68), y, arm.y);
    float edge = pow(abs(side), 9.);
    c = mix(blue, amber, .4 + .48 * sin(a + 4.8 * v - phase)) * (.064 + .42 * edge) *
      (1. - smoothstep(.78, 1., v));
  } else {
    p = vec3((position.xy - .5) * vec2(1040.,890.), (ink.x - .5) * 980.);
    p.y += 19. * sin(a + uTime);
    size = 1.8 + seed * 4.;
    c = mix(blue, amber, seed) * (.023 + .39 * pow(seed, 12.)) *
      (1. - smoothstep(317.,505.,length(p.xy)));
  }

  if (part < 4.5) {
    p.xz = turn(.19 * uTime) * p.xz;
    p.yz = turn(.31 + .17 * sin(uTime * .74)) * p.yz;
    p.xy = turn(-.34 + .14 * sin(.8*uTime)) * p.xy;
    p.y += 33. * sin(phase - 1.68);
  }
  float f = 1860. / (1860. - p.z);
  float blur = abs(p.z - 140.) * .0021;
  float width = size * f + 4.4 * blur * blur;
  float depth = .2 + .8 * smoothstep(-264.,260.,p.z);
  vLight = c * (size * size / (width * width)) * depth * (.88 + .24 * uEnergy);
  gl_Position = vec4(2. * p.xy * f / uRes,0.,1.);
  gl_PointSize = width;
}`;

const swimmer = { vertices: anatomy, shader: veil, exposure: .93 };

export function Jelly({ time, energy }: { time: number; energy?: number }) {
  return <Exposure drawing={swimmer} width={1150} height={1080} time={time} energy={energy}/>;
}
