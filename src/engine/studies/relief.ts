import { compile } from "../print";

// A generated plate is a live alternative to loading an image pair.
// Render colour and depth at once. WebGL and the input image reader
// share a top-left origin in this pass. White is nearest the camera.
export function relief(shader: string, width: number, height: number,
  pose?: (gl: WebGL2RenderingContext, program: WebGLProgram, time: number) => void) {
  return function setup(gl: WebGL2RenderingContext) {
    const program = compile(gl, shader);
    const frame = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    const slots = [gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1];
    const textures = slots.map((slot, i) => {
      const texture = gl.createTexture();
      gl.activeTexture(gl.TEXTURE1 + i);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texStorage2D(gl.TEXTURE_2D, 1, i ? gl.R8 : gl.RGBA8, width, height);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, slot, gl.TEXTURE_2D, texture, 0);
      return texture;
    });
    gl.drawBuffers(slots);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
      throw new Error("Could not allocate the colour and depth surfaces.");
    }
    return {
      render(print: WebGLProgram, time: number) {
        gl.useProgram(program);
        gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
        gl.viewport(0, 0, width, height);
        gl.uniform1f(gl.getUniformLocation(program, "u_time"), time);
        gl.uniform2f(gl.getUniformLocation(program, "u_res"), width, height);
        pose?.(gl, program, time);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.useProgram(print);
        textures.forEach((texture, i) => {
          gl.activeTexture(gl.TEXTURE1 + i);
          gl.bindTexture(gl.TEXTURE_2D, texture);
        });
        gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
        gl.uniform1i(gl.getUniformLocation(print, "u_colorTex"), 1);
        gl.uniform1i(gl.getUniformLocation(print, "u_depthTex"), 2);
        gl.uniform2f(gl.getUniformLocation(print, "u_imgRes"), width, height);
      },
      dispose() {
        textures.forEach(texture => gl.deleteTexture(texture));
        gl.deleteFramebuffer(frame);
        gl.deleteProgram(program);
      },
    };
  };
}
