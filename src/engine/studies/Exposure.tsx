import React, { useLayoutEffect, useRef } from "react";
import * as THREE from "three";

// Accumulate the light of individual strands before compressing highlights.
// A mip pyramid lets the same particle cast a pin-sharp core and a broad
// halo. Only the final pass encodes the colour for the canvas.
const plate = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position, 1.);
}`;
const develop = `
uniform sampler2D light;
uniform float exposure;
varying vec2 vUv;

vec3 scatter(float lod) {
  vec2 pitch = 1. / vec2(textureSize(light, 0) >> int(lod));
  vec2 r = vec2(1., 0.);
  vec3 c = textureLod(light, vUv, lod).rgb;
  for (int i=0; i<12; ++i) {
    r = mat2(-.73737, .67549, -.67549, -.73737) * r;
    float a = float(i + 1) / 13.;
    c += (1. - a) * textureLod(light, vUv + r * pitch * 1.84 * sqrt(a), lod).rgb;
  }
  return c / 7.;
}

void main() {
  vec3 hdr = exposure * (textureLod(light, vUv, 0.).rgb
    + .144 * scatter(2.) + .102 * scatter(4.) + .044 * scatter(5.));
  vec3 c = hdr / (1. + hdr);
  vec3 rgb = mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055,
                 step(.0031308, c));
  gl_FragColor = vec4(rgb, max(max(rgb.r, rgb.g), rgb.b));
}`;

const points = `
varying vec3 vLight;
void main() {
  vec2 q = gl_PointCoord * 2. - 1.;
  float k = max(0., 1. - dot(q, q));
  gl_FragColor = vec4(vLight * k * k, 1.);
}`;

export type Drawing = {
  vertices: () => THREE.BufferGeometry;
  shader: string;
  exposure: number;
};

export function noise(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function setup(canvas: HTMLCanvasElement, drawing: Drawing) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, preserveDrawingBuffer: true });
  renderer.debug.onShaderError = (gl, program, vs, fs) => {
    throw new Error([gl.getProgramInfoLog(program), gl.getShaderInfoLog(vs), gl.getShaderInfoLog(fs)].join("\n"));
  };
  const camera = new THREE.Camera();
  const { width, height } = canvas;
  const target = new THREE.WebGLRenderTarget(width, height, {
    type: renderer.extensions.has("EXT_color_buffer_float") ? THREE.HalfFloatType : THREE.UnsignedByteType,
    generateMipmaps: true, minFilter: THREE.LinearMipMapLinearFilter, depthBuffer: false,
  });
  const scene = new THREE.Scene();
  const clock = { value: 0 }, energy = { value: 0 };
  const geometry = drawing.vertices();
  const pigment = new THREE.ShaderMaterial({
    uniforms: { uTime: clock, uEnergy: energy, uRes: { value: new THREE.Vector2(width, height) } },
    vertexShader: `
      uniform float uTime;
      uniform float uEnergy;
      uniform vec2 uRes;
      varying vec3 vLight;
      ${drawing.shader}`,
    fragmentShader: points, depthWrite: false, depthTest: false,
    blending: THREE.AdditiveBlending, transparent: true,
  });
  const subject = new THREE.Points(geometry, pigment);
  subject.frustumCulled = false;
  scene.add(subject);
  const output = new THREE.Scene();
  const plane = new THREE.PlaneGeometry(2, 2);
  const film = new THREE.ShaderMaterial({
    uniforms: { light: { value: target.texture }, exposure: { value: drawing.exposure } },
    vertexShader: plate, fragmentShader: develop, depthTest: false, depthWrite: false,
  });
  output.add(new THREE.Mesh(plane, film));
  return {
    draw(time: number, rms: number) {
      clock.value = time;
      energy.value = rms;
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      renderer.render(output, camera);
    },
    dispose() {
      target.dispose();
      plane.dispose();
      film.dispose();
      geometry.dispose();
      pigment.dispose();
      renderer.dispose();
    },
  };
}

export function Exposure({ drawing, width, height, time, energy = 0 }: {
  drawing: Drawing; width: number; height: number; time: number; energy?: number;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const camera = useRef<ReturnType<typeof setup> | null>(null);
  useLayoutEffect(() => {
    const rig = setup(canvas.current!, drawing);
    camera.current = rig;
    return () => rig.dispose();
  }, [drawing, width, height]);
  useLayoutEffect(() => camera.current?.draw(time, energy), [drawing, width, height, time, energy]);
  return <canvas ref={canvas} width={width} height={height} style={{ display: "block", mixBlendMode: "screen" }}/>;
}
