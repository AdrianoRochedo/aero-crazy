/** Programa de shader com uniformes acessados por nome. */
export class Shader {
  constructor(gl, vertex, fragment) {
    this.gl = gl;
    this.program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, '#version 300 es\nprecision highp float;\n' + source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
      gl.attachShader(this.program, shader);
    }
    gl.linkProgram(this.program);
    if (!gl.getProgramParameter(this.program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(this.program));
    this.uniforms = new Map();
    const count = gl.getProgramParameter(this.program, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < count; i++) {
      const info = gl.getActiveUniform(this.program, i);
      this.uniforms.set(info.name, { type: info.type, at: gl.getUniformLocation(this.program, info.name) });
    }
  }

  use(values) {
    const { gl } = this;
    gl.useProgram(this.program);
    for (const [name, value] of Object.entries(values)) this.set(name, value);
  }

  set(name, value) {
    const { gl } = this, u = this.uniforms.get(name);
    if (!u) return;
    if (u.type === gl.FLOAT_MAT4) gl.uniformMatrix4fv(u.at, false, value);
    else if (u.type === gl.FLOAT_VEC3) gl.uniform3fv(u.at, value);
    else if (u.type === gl.FLOAT_VEC2) gl.uniform2fv(u.at, value);
    else if (u.type === gl.SAMPLER_2D) gl.uniform1i(u.at, value);
    else gl.uniform1f(u.at, value);
  }
}

/** Malha na GPU. `layout` lista o tamanho de cada atributo; `instances` é opcional. */
export class Mesh {
  constructor(gl, data, layout, { indices, instances, instanceLayout } = {}) {
    this.gl = gl;
    this.vao = gl.createVertexArray();
    this.buffers = [];
    gl.bindVertexArray(this.vao);
    const next = this.#attach(data, layout, 0, 0);
    const stride = layout.reduce((a, b) => a + b, 0);
    this.count = data.length / stride;
    this.instanceCount = 0;
    if (instances) {
      this.#attach(instances, instanceLayout, next, 1);
      this.instanceCount = instances.length / instanceLayout.reduce((a, b) => a + b, 0);
    }
    this.instanced = Boolean(instances);
    this.indices = indices;
    if (indices) gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices.buffer);
    gl.bindVertexArray(null);
  }

  #attach(data, layout, first, divisor) {
    const { gl } = this, buffer = gl.createBuffer();
    this.buffers.push(buffer);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    const stride = layout.reduce((a, b) => a + b, 0) * 4;
    let offset = 0;
    layout.forEach((size, i) => {
      gl.enableVertexAttribArray(first + i);
      gl.vertexAttribPointer(first + i, size, gl.FLOAT, false, stride, offset);
      gl.vertexAttribDivisor(first + i, divisor);
      offset += size * 4;
    });
    return first + layout.length;
  }

  draw() {
    const { gl } = this;
    gl.bindVertexArray(this.vao);
    if (this.indices) gl.drawElements(gl.TRIANGLES, this.indices.count, gl.UNSIGNED_SHORT, 0);
    else if (this.instanced) gl.drawArraysInstanced(gl.TRIANGLES, 0, this.count, this.instanceCount);
    else gl.drawArrays(gl.TRIANGLES, 0, this.count);
  }

  dispose() {
    this.buffers.forEach((b) => this.gl.deleteBuffer(b));
    this.gl.deleteVertexArray(this.vao);
  }
}

/** Índices de uma grade, compartilhados por todos os trechos. */
export class GridIndices {
  constructor(gl, cols, rows) {
    const list = new Uint16Array(cols * rows * 6);
    let k = 0;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const a = r * (cols + 1) + c, b = a + cols + 1;
      list.set([a, a + 1, b + 1, a, b + 1, b], k);
      k += 6;
    }
    this.count = list.length;
    this.buffer = gl.createBuffer();
    gl.bindVertexArray(null);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.buffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, list, gl.STATIC_DRAW);
  }
}

/** Textura em que a cena espelhada é desenhada. */
export class ReflectionTarget {
  constructor(gl) { this.gl = gl; this.width = this.height = 0; }

  resize(width, height) {
    if (width === this.width && height === this.height) return;
    const { gl } = this;
    if (this.texture) { gl.deleteTexture(this.texture); gl.deleteRenderbuffer(this.depth); gl.deleteFramebuffer(this.framebuffer); }
    this.width = width; this.height = height;
    this.texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, width, height);
    for (const [key, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, key, value);
    this.depth = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, this.depth);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, width, height);
    this.framebuffer = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.framebuffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.texture, 0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.depth);
  }
}
