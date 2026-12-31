/* (2026-12-29) the navgod butterflies, laid down by the graphics card in one go. As a thousand and more little drawings on an ordinary
   canvas they cost 50-60 ms a frame on built-in graphics; like this they cost almost nothing. Same pictures, same places, same order:
   shadows, then the ones sitting in the word (trimmed to its letters), then the ones in the air.
   (the last page) in the dark their wings light up from inside, like embers, a slow breath running through the word; inside the torch's circle they are themselves again.
   It draws on its own see-through canvas lying exactly over the one it is given, and follows it (size, place, turning, fading). */
const VS = `#version 300 es
in vec2 q; in vec4 a, b; uniform vec2 uR; uniform vec2 uN; uniform vec4 uB; out vec2 u, m, w; flat out float k; flat out float o;
void main() { k = b.z; o = b.w; vec2 p = q * a.w; if (k == 1.) p.y *= .76; float c = cos(a.z), s = sin(a.z); p = a.xy + vec2(c * p.x - s * p.y, s * p.x + c * p.y);
  w = p; u = k == 1. || k == 3. ? q + .5 : (b.xy + q + .5) / uN; m = (p - uB.xy) / uB.zw; gl_Position = vec4(p.x / uR.x * 2. - 1., 1. - p.y / uR.y * 2., 0., 1.); }`;
const FS = `#version 300 es
precision mediump float; in highp vec2 u, m, w; uniform highp vec4 uT; uniform highp float uC; flat in float k; flat in float o; uniform sampler2D tA, tS, tM; out vec4 c;
void main() { vec4 A = texture(tA, u, -.7), S = texture(tS, u); float M = texture(tM, m).a; 
  float g = uT.w * smoothstep(uT.z * .72, uT.z * 1.08, distance(w, uT.xy)), b = .8 + .2 * sin(uC * 1.7 - w.x * .0052 + w.y * .003);
  if (k == 3.) { float s = S.a * S.a; c = vec4(vec3(1., .2, .05) * s * b * g * o, 0.); return; }   // light on the air round them: added, never covering
  float l = dot(A.rgb, vec3(.62, .3, .08)); vec3 e = mix(vec3(.42, .02, .01), vec3(1., .36, .1), smoothstep(.1, .62, l)) + vec3(.3, .3, .2) * smoothstep(.6, .95, l);
  A.rgb = mix(A.rgb, e * A.a * b, g); c = (k == 1. ? S * (1. - g) : k == 2. ? A * M : A) * o; }`;
let spare = null;   // the drawing surface used on the start page, kept for the ending: opening a new one stops a weak laptop for half a second
const OPT = { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' };
// a visit that skips the start page has no such surface yet: open it while the page is loading
export function primeFlock() { if (spare) return; try { const cv = document.createElement('canvas'); cv.width = cv.height = 1; const gl = cv.getContext('webgl2', OPT); if (gl) spare = { cv, gl, pr: null }; } catch (e) {} }
export function createFlockGL({ canvas, atlas, cols, rows, shade, mask, box, max }) {
  const old = spare; spare = null; const cv = old?.cv || document.createElement('canvas'); cv.style.cssText = ''; cv.width = canvas.width; cv.height = canvas.height; cv.setAttribute('aria-hidden', 'true');
  let gl = old?.gl || null; if (!gl) try { gl = cv.getContext('webgl2', OPT); } catch (e) {} if (!gl) return null;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }, pr = old?.pr || gl.createProgram(), own = [];
  if (!old?.pr) { gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); }
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.warn('[NavGod] flock', gl.getProgramInfoLog(pr)); return null; } gl.useProgram(pr);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  [atlas, shade, mask].forEach((im, i) => { gl.activeTexture(gl.TEXTURE0 + i); const tx = gl.createTexture(); own.push(() => gl.deleteTexture(tx)); gl.bindTexture(gl.TEXTURE_2D, tx); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, i ? gl.LINEAR : gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); if (!i) gl.generateMipmap(gl.TEXTURE_2D); });
  const U = n => gl.getUniformLocation(pr, n); gl.uniform1i(U('tA'), 0); gl.uniform1i(U('tS'), 1); gl.uniform1i(U('tM'), 2); gl.uniform2f(U('uR'), cv.width, cv.height); gl.uniform2f(U('uN'), cols, rows); gl.uniform4f(U('uB'), ...box); const uT = U('uT'), uC = U('uC'); gl.uniform4f(uT, 0, 0, 1, 0);
  const buf = () => { const b = gl.createBuffer(); own.push(() => gl.deleteBuffer(b)); return b; }, D = new Float32Array(max * 8), at = (n, size, stride, off, div) => { const l = gl.getAttribLocation(pr, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, stride, off); gl.vertexAttribDivisor(l, div); };
  gl.bindBuffer(gl.ARRAY_BUFFER, buf()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-.5, -.5, .5, -.5, -.5, .5, .5, .5]), gl.STATIC_DRAW); at('q', 2, 0, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, buf()); gl.bufferData(gl.ARRAY_BUFFER, D.byteLength, gl.DYNAMIC_DRAW); at('a', 4, 32, 0, 1); at('b', 4, 32, 16, 1);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 1);   // (an empty one now, so the first flying frame compiles nothing)
  let n = 0, css = null, dead = false;
  const L = {
    canvas: cv, get ok() { return !dead; },
    begin() { n = 0; },
    // k: how far they glow (0 = as they are); x, y, r: the torch, where they do not
    glow(k, x, y, r, now) { if (dead) return; gl.uniform4f(uT, x, y, Math.max(1, r), k); gl.uniform1f(uC, now); },
    // kind: 0 whole, 1 a shadow, 2 trimmed to the word, 3 the light round a glowing one
    put(x, y, ang, s, col, row, kind, alpha) { if (n >= max || s <= 0) return; const j = n++ * 8; D[j] = x; D[j + 1] = y; D[j + 2] = ang; D[j + 3] = s; D[j + 4] = col; D[j + 5] = row; D[j + 6] = kind; D[j + 7] = alpha; },
    end() { if (dead) return; if (!cv.isConnected) { if (!canvas.isConnected) return; canvas.after(cv); }
      const c = canvas.style.cssText; if (c !== css) { css = c; cv.style.cssText = c; cv.style.pointerEvents = 'none'; }
      gl.clear(gl.COLOR_BUFFER_BIT); if (n) { gl.bufferSubData(gl.ARRAY_BUFFER, 0, D.subarray(0, n * 8)); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); } },
    dispose() { if (dead) return; dead = true; ob.disconnect(); cv.remove(); cv.removeEventListener('webglcontextlost', lost);
      try { own.forEach(f => f()); if (!spare && !gl.isContextLost()) { cv.width = cv.height = 1; spare = { cv, gl, pr }; } else gl.getExtension('WEBGL_lose_context')?.loseContext(); } catch (e) {} },
  };
  const lost = e => { e.preventDefault(); if (!dead) { dead = true; ob.disconnect(); cv.remove(); } };
  cv.className = canvas.className; cv.addEventListener('webglcontextlost', lost);   // (lost: the ordinary drawing takes over)
  const ob = new MutationObserver(() => { if (cv.isConnected && !canvas.isConnected) L.dispose(); }); ob.observe(document.body, { childList: true });
  return L;
}
