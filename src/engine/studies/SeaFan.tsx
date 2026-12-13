import React from "react";
import * as THREE from "three";
import { Exposure, noise } from "./Exposure";

function grow() {
  const random = noise(809);
  const xyz: number[] = [], ink: number[] = [];
  function point(x: number, y: number, z: number, age: number, radius: number, glow: number) {
    xyz.push(x, y, z);
    ink.push(age, radius, glow, random());
  }

  // Each branch carries a small bundle of fibres. Its daughters inherit
  // the tangent and the depth of their junction. The tips bear single
  // bright polyps, which light up as the growth front reaches them.
  function fork(x: number, y: number, z: number, angle: number, pitch: number,
    length: number, level: number, born: number) {
    const turn = .74 * (random() - .5) - .108 * angle;
    const lift = .45 * (random() - .5);
    const thick = .18 + 4.8 * Math.pow(.66, level);
    const strands = Math.ceil(thick * 2.3);
    const duration = .96 * Math.pow(.824, level) * (.83 + random() * .34);
    const steps = Math.ceil(length * 1.23);
    const light = (.76 + .54 * random()) / Math.sqrt(strands);
    const phi = random() * Math.PI * 2;
    for (let i = 0; i < steps; i++) {
      const u = (i + .5) / steps;
      const bend = .14 * Math.sin(phi) * Math.sin(Math.PI * u);
      const sweep = level === 0 ? .48 * angle * (u - 1) : 0;
      const a = angle + turn * u + bend + sweep, b = pitch + lift * u;
      const l = length / steps;
      x += l * Math.sin(a) * Math.cos(b);
      y += l * Math.cos(a) * Math.cos(b);
      z += l * Math.sin(b);
      for (let j = 0; j < strands; j++) {
        const theta = j * 2.39996 + phi + u * 2.7;
        const offset = thick * Math.sin(theta) * (1. - .29 * u);
        point(x + offset * Math.cos(a), y - offset * Math.sin(a), z + thick * Math.cos(theta),
          born + duration * u, 2.23 + thick * .23, light * (.59 + .38 * Math.cos(theta)));
      }
    }
    const end = born + duration;
    if (level < 9) {
      const divergence = .147 + random() * .272;
      const bend = angle + turn;
      const twist = .28 * (random() - .5);
      for (const side of [-1, 1]) {
        fork(x, y, z, bend + side * divergence, (pitch + lift) * .83 + side * twist,
          length * (.702 + random() * .199), level + 1, end);
      }
    } else {
      point(x, y, z, end, 2.6 + 4.8 * random() ** 3, 2.2 + random() * 6);
      if (random() < .28) {
        point(x + 32 * (random() - .5), y + 20 * random(), z, end, 2 + 3 * random(), -.54);
      }
    }
  }

  for (let i = 0; i < 11; i++) {
    const angle = (i - 4.4) * .226;
    fork(0, 0, 0, angle, .62 * Math.sin(i * 2.68), 164 + Math.cos(i * 2.53) * 21, 0, 0);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(xyz, 3));
  geometry.setAttribute("ink", new THREE.Float32BufferAttribute(ink, 4));
  geometry.computeBoundingBox();
  const box = geometry.boundingBox!;
  const size = box.getSize(new THREE.Vector3());
  const centre = box.getCenter(new THREE.Vector3());
  geometry.translate(-centre.x, -centre.y, -centre.z);
  geometry.scale(883 / size.x, 701 / size.y, 360 / size.z);
  geometry.rotateZ(.189);
  geometry.translate(-59, -31, 0);
  return geometry;
}

const fronds = `
attribute vec4 ink;
void main() {
  float t = uTime, seed = ink.w;
  vec3 p = position;
  float height = (p.y + 382.) / 701.;
  float sway = .008 * p.x + .006 * p.y + .014 * p.z - t * 1.23;
  p.x += height * (16. * sin(sway) + 30. * sin(.71 * t));
  p.z += height * (14. * cos(sway) + 28. * cos(.81 * t));
  bool plankton = ink.z < 0.;
  if (plankton) p += vec3(24. * sin(seed * 41. + t), 9. * t, 23.) * (1. + seed);
  float yaw = .41 * sin(t * .63 - .91);
  p.xz = mat2(cos(yaw), sin(yaw), -sin(yaw), cos(yaw)) * p.xz;
  float f = 1830. / (1830. - p.z);
  float near = smoothstep(-168., 151., p.z);
  float blur = clamp(abs(p.z - 26.) / 232., 0., 1.);
  float size = ink.y * f;
  float width = size + 7. * pow(blur, 3.);
  float age = ink.x / 4.74;
  float onset = t * .541 + .085 - age;
  float reveal = smoothstep(-.064, .03, onset);
  float pulse = exp(-245. * onset * onset) + pow(.5 + .5 * sin(17. * age - 4. * t), 9.);
  float heat = smoothstep(.75, .975, age + .067 * sin(sway) + .074 * seed);
  vec3 ice = vec3(.115, .645, .738), gold = vec3(1., .33, .056);
  vec3 colour = mix(ice, gold, heat);
  float brightness = (.032 + near * .94) * (.36 + .83 * pulse + uEnergy * .34);
  brightness *= (.56 + seed * .8) * abs(ink.z);
  if (ink.z > 1.8) colour += vec3(.62,.32,.13) * pow(max(0., sin(4. * t + seed * 143.)), 3.);
  vLight = reveal * colour * brightness * (size * size / (width * width));
  gl_Position = vec4(2. * p.xy * f / uRes, 0., 1.);
  gl_PointSize = width;
}`;

const fan = { vertices: grow, shader: fronds, exposure: .72 };

export function SeaFan({ time, energy }: { time: number; energy?: number }) {
  return <Exposure drawing={fan} width={1150} height={1080} time={time} energy={energy}/>;
}
