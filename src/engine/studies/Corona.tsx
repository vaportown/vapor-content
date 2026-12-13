import React from "react";
import * as THREE from "three";
import { Exposure, noise } from "./Exposure";

// A rim of light, seen through two families of filaments. Prominences
// leave and return to the limb. The faint rays escape along the normal.
// Keeping the centre open lets the editor put a number inside the image.
function limb() {
  const random = noise(761);
  const xyz: number[] = [], strand: number[] = [];
  const tau = 2 * Math.PI;
  const knot = (a: number, radius: number, z: number, u: number, glow: number, width: number, phase: number) => {
    xyz.push(radius * Math.cos(a), radius * Math.sin(a), z);
    strand.push(u, glow, width, phase);
  };
  for (let i = 0; i < 151; i++) {
    const a = i * 2.399963 + .14 * random();
    const hot = .5 + .5 * Math.sin(3 * a + .34);
    const arc = .042 + .54 * random() ** 1.8;
    const length = 22 + (52 + hot * 153) * (random() ** 2);
    const phase = tau * random(), pitch = random() - .5;
    const lines = 2 + Math.floor(random() * 15);
    for (let j = 0; j < lines; j++) {
      const lane = j / lines - .5;
      const height = length * (.94 + .25 * lane + .05 * random());
      const d = 1.1 * (2 * height + arc * 330);
      const f = (.24 + .76 * random() ** 3) / Math.sqrt(lines);
      for (let i = 0; i < d; i++) {
        const u = i / d, s = Math.sin(Math.PI * u);
        const v = Math.cos(Math.PI * u);
        const bend = s * s * (.14 * pitch + .045 * Math.sin(7 * u + 9 * lane + phase));
        const t = a + arc * (.5 * v + bend) + lane * .071 + .002 * random();
        const r = 224 + height * (s + bend) + lane * 3 + 1.1 * random();
        knot(t, r, height * s * (.5 * v + pitch + .18 * lane), u, f, 1.92 + random() * .72, phase);
      }
    }
  }
  for (let i = 0; i < 1250; i++) {
    const a = tau * random(), length = 19 + 255 * random() ** 5;
    const pitch = .15 * Math.sin(4 * a) + .033 * random();
    for (let j = 0; j < length; j += 1.4) {
      const u = j / length;
      knot(a + pitch * u * u, 221 + j, 12 * Math.sin(a + u), u,
        (.085 + .18 * random()) * (1 - u) ** 2, 2.1, a);
    }
  }
  for (let i = 0; i < 27600; i++) {
    const a = random() * tau, r = random() ** 2;
    knot(a, 222 + 13 * r, 0, r, .57 + .9 * (1 - r), 2.7, a);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(xyz, 3));
  geometry.setAttribute("strand", new THREE.Float32BufferAttribute(strand, 4));
  return geometry;
}

const shader = `
attribute vec4 strand;
void main() {
  float t = uTime, u = strand.x, phase = strand.w;
  float advance = t * .035;
  float h = length(position.xy) - 222.;
  vec2 n = normalize(position.xy);
  float plume = (sin(phase + .68*t) + .33*cos(phase*2. - .85*t + 5.*u));
  vec3 p = position + vec3(n, .29) * h * (.065*plume + .019*uEnergy);
  float turn = advance + .00018*h*sin(phase - .33*t);
  p.xy = mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*p.xy;
  float aspect = .54*sin(.29*t);
  p.yz = mat2(cos(.26*aspect),sin(.26*aspect),-sin(.26*aspect),cos(.26*aspect))*p.yz;
  float f = 1780. / (1780. - p.z);
  gl_Position = vec4(2.*p.xy*f/uRes, 0., 1.);
  gl_PointSize = strand.z*f;
  float side = dot(normalize(p.xy), vec2(.836,.549));
  float warmth = smoothstep(-.61,.22,side+.19*plume);
  vec3 blue = mix(vec3(.012,.39,.76),vec3(.035,.9,.82),.5+.5*cos(phase));
  vec3 gold = mix(vec3(1.,.162,.016),vec3(1.,.45,.064),.5+.5*cos(phase));
  vec3 c = mix(blue, gold, warmth);
  float pulse = pow(.5+.5*cos(phase+u*6.28-t*1.89),8.);
  float gain = 1.12 + .43*sin(phase*4.+t*.6) + 3.8*pulse;
  float end = 1. - smoothstep(183., 285., h);
  vLight = c*strand.y*end*gain*(.88+.21*uEnergy);
}`;
const corona = { vertices: limb, shader, exposure: .84 };

export function Corona({ time, energy }: { time: number; energy?: number }) {
  return <Exposure drawing={corona} width={1080} height={1080} time={time} energy={energy}/>;
}
