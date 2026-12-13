import { useLayoutEffect, useRef } from "react";
import { cancelRender, continueRender, delayRender, staticFile } from "remotion";
import { ensureOpenMonoNerdLoaded } from "./fonts";

const vertex = `#version 300 es
out vec2 v_uv;
void main() {
  v_uv = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(2. * v_uv - 1., 0., 1.);
}
`;

type Plane = HTMLImageElement | HTMLCanvasElement;
export type Plate = { color: Plane; depth: Plane };
export type PlateSource =
  | { imagePath: string; depthPath: string }
  | { paint: () => Plate };

async function image(src: string) {
  const el = new Image();
  el.src = staticFile(src);
  await el.decode();
  return el;
}

function atlas(ramp: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 24 * ramp.length;
  canvas.height = 38;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "black";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "white";
  ctx.font = '700 33px "OpenMono Nerd"';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (let i = 0; i < ramp.length; i++) ctx.fillText(ramp[i]!, i * 24 + 12, 19);
  return canvas;
}

export function compile(gl: WebGL2RenderingContext, fragment: string) {
  const program = gl.createProgram()!;
  for (const [type, text] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, text);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) ?? "Shader failed");
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? "Link failed");
  return program;
}

function createPrint(canvas: HTMLCanvasElement, fragment: string) {
  const gl = canvas.getContext("webgl2", {
    alpha: true, antialias: false, depth: false, premultipliedAlpha: false,
    preserveDrawingBuffer: true,
  });
  if (!gl) throw new Error("The ASCII renderer needs WebGL 2.");
  const program = compile(gl, fragment);
  const textures: WebGLTexture[] = [];
  const passes = new Map<unknown, { dispose: () => void }>();
  function pass<T extends { dispose: () => void }>(create: (gl: WebGL2RenderingContext) => T): T {
    if (!passes.has(create)) passes.set(create, create(gl!));
    return passes.get(create) as T;
  }
  gl.useProgram(program);
  const location = (key: string) => gl.getUniformLocation(program, "u_" + key);
  const texture = (key: string, source: Plane) => {
    const index = textures.length;
    const tex = gl.createTexture()!;
    textures.push(tex);
    gl.activeTexture(gl.TEXTURE0 + index);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.uniform1i(location(key), index);
  };
  const dispose = () => {
    passes.forEach(p => p.dispose());
    textures.forEach(t => gl.deleteTexture(t));
    gl.deleteProgram(program);
  };
  return { gl, program, location, texture, pass, dispose };
}

type Print = ReturnType<typeof createPrint>;

async function preload(ramp: string, source?: PlateSource) {
  await ensureOpenMonoNerdLoaded();
  const glyphs = atlas(ramp);
  if (!source) return { glyphs };
  if ("paint" in source) return { glyphs, ...source.paint() };
  const [color, depth] = await Promise.all([image(source.imagePath), image(source.depthPath)]);
  return { glyphs, color, depth };
}

// A Remotion worker can seek to any frame. Hold that frame through the
// first draw and reuse the textures when only camera uniforms change.
export function usePrint(
  fragment: string, ramp: string, draw: (surface: Print) => void, source?: PlateSource,
) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const ready = useRef<Promise<Print | null> | null>(null);
  const paint = source && "paint" in source ? source.paint : undefined;
  const color = source && "imagePath" in source ? source.imagePath : undefined;
  const depth = source && "depthPath" in source ? source.depthPath : undefined;
  useLayoutEffect(() => {
    let active = true;
    let surface: Print | undefined;
    ready.current = preload(ramp, source).then(planes => {
      if (!active) return null;
      surface = createPrint(canvas.current!, fragment);
      const { gl, texture, location } = surface;
      texture("atlas", planes.glyphs);
      gl.uniform1f(location("atlasChars"), ramp.length);
      if ("color" in planes) {
        if (planes.color.width !== planes.depth.width || planes.color.height !== planes.depth.height) {
          throw new Error("The colour and depth images must have matching dimensions.");
        }
        texture("colorTex", planes.color);
        texture("depthTex", planes.depth);
        gl.uniform2f(location("imgRes"), planes.color.width, planes.color.height);
      }
      return surface;
    });
    return () => {
      active = false;
      surface?.dispose();
    };
  }, [fragment, ramp, paint, color, depth]);

  useLayoutEffect(() => {
    const ticket = delayRender("Drawing ASCII frame");
    let pending = true;
    const release = () => {
      if (pending) continueRender(ticket);
      pending = false;
    };
    ready.current!.then(surface => {
      if (pending && surface) {
        const { gl, location } = surface;
        gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
        gl.uniform2f(location("res"), gl.drawingBufferWidth, gl.drawingBufferHeight);
        draw(surface);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        if (gl.getError() !== gl.NO_ERROR) throw new Error("Failed to draw ASCII frame.");
      }
      release();
    }).catch(error => { if (pending) cancelRender(error); });
    return release;
  });
  return canvas;
}
