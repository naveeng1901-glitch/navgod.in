/* (2026-12-28, his catch: flicker) thin things seen from far away: a wire narrower than a pixel breaks into dots that crawl as you walk. It is never drawn narrower than about a pixel and a half;
   it widens along its normals and fades by the same amount, so it looks as thin as it is. uPx: half the picture's height in pixels (world.resize sets it). */
import * as THREE from 'three';
export const uPx = { value: 540 };
export const thinWire = (r, color = '#161616') => { const m = new THREE.MeshBasicMaterial({ color, transparent: true });
  m.onBeforeCompile = sh => { sh.uniforms.uPx = uPx; sh.uniforms.uR = { value: r };
    sh.vertexShader = 'varying float vThin; uniform float uPx, uR;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  { float dv = max(.05, -(modelViewMatrix * vec4(position, 1.0)).z), e = max(0.0, .75 * dv / (uPx * projectionMatrix[1][1]) - uR); transformed += normalize(normal) * e; vThin = uR / (uR + e); }');
    sh.fragmentShader = 'varying float vThin;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\n  gl_FragColor.a *= .25 + .75 * vThin;'); };
  m.customProgramCacheKey = () => 'thin-wire'; m.userData.dusk = 'none'; return m; };
