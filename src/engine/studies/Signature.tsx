import React from "react";
import * as THREE from "three";
import { VaporMark } from "../brand";
import { markPaths } from "../mark";
import { ease } from "../edit";
import { signatureInk } from "../closing";
import { At } from "../Scene";
import { INK, Label } from "../SplitEditorialScene";
import { Exposure, noise } from "./Exposure";

// Print one colour channel per wisp, with the same mask as VaporMark.
// Each illuminated sample becomes the endpoint of a path through space.
function sample() {
  const field = document.createElement("canvas");
  const size = field.width = field.height = 900;
  const pen = field.getContext("2d")!;
  pen.scale(size / 100, size / 100);
  const centre = new Path2D(markPaths.middle);
  pen.fillStyle = "red";
  pen.fill(new Path2D(markPaths.left));
  pen.fillStyle = "blue";
  pen.fill(new Path2D(markPaths.right));
  pen.globalCompositeOperation = "destination-out";
  pen.lineWidth = markPaths.knockout;
  pen.lineJoin = pen.lineCap = "round";
  pen.stroke(centre);
  pen.fill(centre);
  pen.globalCompositeOperation = "source-over";
  pen.fillStyle = "lime";
  pen.fill(centre);
  const data = pen.getImageData(0, 0, size, size).data;
  const random = noise(17), xyz: number[] = [], seeds: number[] = [];
  for (let i = 0; i < size * size; i++) {
    if (data[i * 4 + 3]! < 128) continue;
    const path = data[4 * i]! ? -1 : data[4 * i + 1]! ? 0 : 1;
    xyz.push(((i % size + .5) / size - .5) * 231, (.5 - (Math.floor(i / size) + .5) / size) * 231, path);
    seeds.push(random(), random());
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(xyz, 3));
  geometry.setAttribute("seed", new THREE.Float32BufferAttribute(seeds, 2));
  return geometry;
}

const shader = `
attribute vec2 seed;
void main() {
  float t = uTime;
  float lane = position.z;
  float age = t - seed.x * .93 - lane * .085;
  float p = 1. - smoothstep(-.69, .81, age);
  float u = position.y / 170.;
  float distance = (768. + 71. * u) * p;
  float theta = lane * 2.0944 + 4.68 * p + .38 * t - .9;
  float a = 4.3 * u + p * 8. + lane;
  vec3 spiral = vec3(cos(theta), sin(theta), sin(theta + .8)) * vec3(1.,.387,.32);
  spiral += vec3(.06 * sin(a), .165 * sin(a + theta), .175 * cos(a)) * (.69 + seed.y * .13);
  vec3 pos = spiral * distance;
  pos.xy += position.xy * (1. - p);
  float dust = pow(seed.y, 7.);
  pos += dust * p * 82. * vec3(sin(seed.x * 413.), sin(seed.y * 611.), cos(seed.x * 876.));
  float f = 1960. / (1960. - pos.z);
  gl_Position = vec4(2. * pos.xy * f / uRes, 0., 1.);
  float size = 1.7 + dust * 2.9;
  gl_PointSize = size * f;
  float warmth = smoothstep(-.49, .54, lane * .64 + .52 * sin(a + 1.4));
  vec3 pigment = mix(vec3(.037,.63,.84), vec3(1.,.38,.09), warmth);
  vec3 colour = mix(vec3(1.,.82,.60), pigment, smoothstep(.0,.16,p));
  float pulse = pow(.5 + .5 * cos(4.2 * a - 6. * t), 6.);
  float reach = (1. - smoothstep(.83, 1., p)) * (1. - smoothstep(385., 470., abs(pos.y * f)));
  vLight = colour * reach * (.43 + 1.12 * pulse + .19 * uEnergy) * (.54 + .8 * seed.y);
}`;

const wisps = { shader, vertices: sample, exposure: .68 };

export function Signature({ time, energy = 0 }: { time: number; energy?: number }) {
  const { symbol, address } = signatureInk(time);
  const settle = ease(time, 1.47, .43);
  return <>
    {settle < 1 && <At x={960} y={480} opacity={(1 - settle) * ease(time, 0, .32)}>
      <Exposure drawing={wisps} width={1920} height={960} time={time} energy={energy}/>
    </At>}
    <React.Fragment key={time}>
      <At x={960} y={480} opacity={symbol}><VaporMark size={231} color={INK}/></At>
      <At x={960} y={643} opacity={address}>
        <Label color={INK} size={44}>vapor.town</Label>
      </At>
    </React.Fragment>
  </>;
}
