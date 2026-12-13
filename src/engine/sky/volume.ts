import { compile } from "../print";
import { form, illuminate, sky } from "./cloud";

export type Weather = {
  seed: number;
  timeSec: number;
  centre: readonly [number, number];
  zoom: number;
  horizon: number;
  dusk: number;
  /** Absolute screen position, in frame fractions from the upper left. */
  sun?: readonly [number, number];
  sunPower?: number;
};

function grain(seed: number) {
  const data = new Uint8Array(64 * 64 * 64 * 4);
  let x = (seed | 0) || 0x56015;
  for (let i = 0; i < data.length; i++) {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    data[i] = x >>> 24;
  }
  return data;
}

// All state lives on this Remotion worker's context. No worker needs an
// external noise file, a previous frame, or floating-point render targets.
export function createSky(gl: WebGL2RenderingContext) {
  const frame = gl.createFramebuffer()!;
  const texture = (target: number, unit: number, wrap: number) => {
    const t = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(target, t);
    gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(target, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(target, gl.TEXTURE_WRAP_T, wrap);
    if (target === gl.TEXTURE_3D) gl.texParameteri(target, gl.TEXTURE_WRAP_R, wrap);
    return t;
  };
  const volume = gl.TEXTURE_3D;
  const [width, height, layers] = [260, 144, 136];
  const noise = texture(volume, 1, gl.REPEAT);
  const mass = texture(volume, 2, gl.CLAMP_TO_EDGE);
  gl.texStorage3D(volume, 1, gl.R8, width, height, layers);
  const light = texture(volume, 3, gl.CLAMP_TO_EDGE);
  gl.texStorage3D(volume, 1, gl.RGBA8, width, height, layers);
  const view = texture(gl.TEXTURE_2D, 4, gl.CLAMP_TO_EDGE);
  const W = 2304, H = 1296;
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, W, H);
  const shape = compile(gl, form);
  const shade = compile(gl, illuminate);
  const skyPass = compile(gl, sky);
  let seed: number | null = null;

  const begin = (program: WebGLProgram) => {
    gl.useProgram(program);
    const u = (name: string) => gl.getUniformLocation(program, name);
    gl.uniform1i(u("grain"), 1);
    gl.uniform1i(u("matter"), 2);
    gl.uniform1i(u("lit"), 3);
    return u;
  };
  function bake(program: WebGLProgram, output: WebGLTexture) {
    const z = begin(program)("slice");
    gl.viewport(0, 0, width, height);
    for (let i = 0; i < layers; i++) {
      gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, output, 0, i);
      gl.uniform1f(z, (i + .5) / layers);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  }

  function render(final: WebGLProgram, weather: Weather, detail: boolean) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    if (seed !== weather.seed) {
      seed = weather.seed;
      gl.activeTexture(gl.TEXTURE1);
      gl.texImage3D(volume, 0, gl.RGBA8, 64, 64, 64, 0, gl.RGBA, gl.UNSIGNED_BYTE, grain(seed));
      bake(shape, mass);
      bake(shade, light);
    }
    const u = begin(skyPass);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, view, 0);
    const scale = detail ? 1 : .5;
    gl.viewport(0, 0, W * scale, H * scale);
    gl.uniform1f(u("aspect"), gl.drawingBufferWidth / gl.drawingBufferHeight);
    gl.uniform1f(u("time"), weather.timeSec);
    gl.uniform2f(u("centre"), ...weather.centre);
    gl.uniform1f(u("zoom"), weather.zoom);
    gl.uniform1f(u("horizon"), weather.horizon);
    gl.uniform1f(u("dusk"), weather.dusk);
    gl.uniform2f(u("sunPosition"), weather.sun?.[0] ?? -1, weather.sun?.[1] ?? -1);
    gl.uniform1f(u("sunPower"), weather.sunPower ?? 1);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.useProgram(final);
    gl.uniform1i(gl.getUniformLocation(final, "u_sky"), 4);
    gl.uniform1f(gl.getUniformLocation(final, "u_scale"), scale);
  }

  return {
    render,
    dispose() {
      for (const t of [noise, mass, light, view]) gl.deleteTexture(t);
      for (const p of [shape, shade, skyPass]) gl.deleteProgram(p);
      gl.deleteFramebuffer(frame);
    },
  };
}
