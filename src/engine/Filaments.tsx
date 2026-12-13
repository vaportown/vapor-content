import React, { useLayoutEffect, useRef } from "react";
import * as THREE from "three";

// Each strand runs along a (2,3) torus knot. The perpendicular frame at
// each sample keeps the cross section round at the back of the knot.
const vertexShader = `
uniform float uTime;
uniform float uEnergy;
varying vec3 vColor;
varying float vAlpha;
const float tau = 6.28318530718;

vec3 knot(float t) {
  float r = 2.45 + cos(3. * t);
  return vec3(r * cos(2.*t), r * sin(2.*t), 1.28 * sin(3.*t));
}

void main() {
  float strand = position.y;
  float seed = position.z;
  float t = position.x * tau;
  vec3 p = knot(t);
  vec3 tangent = normalize(knot(t+.001) - knot(t-.001));
  vec3 b = normalize(cross(tangent, vec3(0.,0.,1.)));
  vec3 n = cross(tangent, b);
  float twist = t * 5. + uTime * .29 + 0.24 * sin(t * 6. - uTime * .9);
  float a = tau * strand + twist;
  float r = 0.59 + 0.117 * sin(tau * strand * 5. + 2.*t) + .085 * sin(t * 3. + uTime);
  bool dust = strand > .84;
  if (dust) {
    a += seed * tau;
    r += 1.14 * seed * seed;
  }
  vec3 normal = cos(a) * n + sin(a) * b;
  p += normal * r * (1. + uEnergy * .11);
  vec4 pos = modelViewMatrix * vec4(p, 1.);
  vec3 N = normalize(normalMatrix * normal);
  vec3 L = normalize(vec3(-.4,.85,1.));
  float light = max(0.,dot(L,N));
  float rim = pow(1.-abs(N.z),2.);
  float flash = pow(max(0.,cos(t*6. - 1.18*uTime)),17.);
  float warmth = .5 + .5 * sin(t * 3. - .26*uTime + 1.5 * sin(a));
  vec3 tint = mix(vec3(.22,.78,.86),vec3(1.,.52,.19),smoothstep(.4,.65,warmth));
  float reach = smoothstep(-17.,-10.,pos.z);
  vColor = tint * (.4 + light*.5 + rim*.75) + vec3(.68,.61,.45)*pow(light,7.);
  vAlpha = (.07 + reach * .26) * (.28 + light + rim + flash * 1.2);
  gl_PointSize = 1.72 + flash * 1.26 + seed * .65;
  if (dust) {
    gl_PointSize = 1.35 + seed*2.7;
    vAlpha *= .3 + .65 * pow(seed, 14.);
  }
  gl_Position = projectionMatrix * pos;
}`;

const fragmentShader = `
varying vec3 vColor;
varying float vAlpha;
void main() {
  float alpha = 1. - smoothstep(.06, .5, length(gl_PointCoord - .5));
  gl_FragColor = vec4(vColor, alpha * vAlpha);
}`;

function makeScene(canvas: HTMLCanvasElement, transparent: boolean) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, preserveDrawingBuffer: true });
  const camera = new THREE.PerspectiveCamera(38, 1, 1, 30);
  camera.position.z = 14;
  const scene = new THREE.Scene();
  const geometry = new THREE.BufferGeometry();
  const rows = 128, cols = 2800;
  const samples = new Float32Array(rows * cols * 3);
  let seed = 41;
  for (let i = 0; i < rows * cols; i++) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    samples[i * 3] = (i % cols) / cols;
    samples[i * 3 + 1] = Math.floor(i / cols) / rows;
    samples[i * 3 + 2] = seed / 4294967296;
  }
  geometry.setAttribute("position", new THREE.BufferAttribute(samples, 3));
  const clock = { value: 0 };
  const amplitude = { value: 0 };
  const material = new THREE.ShaderMaterial({
    uniforms: { uTime: clock, uEnergy: amplitude },
    vertexShader, fragmentShader, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending,
  });
  // In additive mode Three multiplies the coverage by itself. A transparent
  // PNG would lose the faint strands when unpremultiplying that tiny alpha.
  if (transparent) {
    material.blending = THREE.CustomBlending;
    material.blendSrc = THREE.SrcAlphaFactor;
    material.blendDst = THREE.OneFactor;
    material.blendSrcAlpha = THREE.OneFactor;
    material.blendDstAlpha = THREE.OneFactor;
  }
  const points = new THREE.Points(geometry, material);
  scene.add(points);
  return {
    draw(time: number, energy: number) {
      clock.value = time;
      amplitude.value = energy;
      points.rotation.set(.27 + .36 * Math.sin(time * .19), .34 * Math.cos(time * .22), time * .099);
      renderer.render(scene, camera);
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    },
  };
}

export function Filaments({ time, energy = 0, transparent = false }: {
  time: number; energy?: number; transparent?: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const sculpture = useRef<ReturnType<typeof makeScene> | null>(null);
  useLayoutEffect(() => {
    const instance = makeScene(canvas.current!, transparent);
    sculpture.current = instance;
    return () => instance.dispose();
  }, [transparent]);
  useLayoutEffect(() => sculpture.current?.draw(time, energy), [time, energy, transparent]);
  return <canvas ref={canvas} width={1160} height={1160} style={{ mixBlendMode: "screen" }} />;
}
