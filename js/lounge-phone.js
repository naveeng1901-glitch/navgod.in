/* (2026-12-27) Two phones for the people in After Hours (strong graphics cards only): dark glass, a lit screen that shows the room, and the small light on the back when somebody films.
   One shader, one draw each, nothing when nobody holds one. lounge-life.js says where they are. */
import * as THREE from 'three';
export function phones(root, u) {
  const V = [], P = [], I = [], w = .0365, h = .0765, d = .0042, r = .0105, n = 5, edge = [];
  for (const [cx, cy, a0] of [[w - r, h - r, 0], [r - w, h - r, 1], [r - w, r - h, 2], [w - r, r - h, 3]]) for (let i = 0; i <= n; i++) { const a = (a0 + i / n) * Math.PI / 2; edge.push([cx + r * Math.cos(a), cy + r * Math.sin(a), Math.cos(a), Math.sin(a)]); }
  const face = (z, s, part, k) => { const o = V.length / 3; V.push(0, 0, z); P.push(0, 0, s, part); for (const e of edge) { V.push(e[0] * k, e[1] * k, z); P.push(0, 0, s, part); } for (let i = 1; i <= edge.length; i++) { const j = i % edge.length + 1; s > 0 ? I.push(o, o + i, o + j) : I.push(o, o + j, o + i); } };
  face(d, 1, 0, 1); face(-d, -1, 0, 1); { const o = V.length / 3; for (const e of edge) { V.push(e[0], e[1], d, e[0], e[1], -d); P.push(e[2], e[3], 0, 1, e[2], e[3], 0, 1); } const m = edge.length; for (let i = 0; i < m; i++) { const a = o + i * 2, b = o + (i + 1) % m * 2; I.push(a, a + 1, b, b, a + 1, b + 1); } }
  face(d + .0003, 1, 2, .955); for (const [x, y] of [[-.021, .060], [-.021, .043]]) { const o = V.length / 3; V.push(x, y, -d - .0008); P.push(0, 0, -1, 3); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; V.push(x + .0072 * Math.cos(a), y + .0072 * Math.sin(a), -d - .0008); P.push(0, 0, -1, 3); } for (let i = 0; i < 12; i++) I.push(o, o + 1 + (i + 1) % 12, o + 1 + i); }
  { const o = V.length / 3; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { V.push(-.006, .052, -d - .002); P.push(x, y, 0, 4); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('aP', new THREE.Float32BufferAttribute(P, 4)); g.setIndex(I);
  return [0, 1].map(k => {
    const mat = new THREE.ShaderMaterial({ uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uOn: { value: 0 }, uT: { value: 0 } }, fog: true, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide,
      vertexShader: `attribute vec4 aP; varying vec3 vL, vN, vW; varying vec2 vQ; flat varying float vK; uniform float uOn;
        #include <fog_pars_vertex>
        void main() { vL = position; vK = aP.w; vQ = aP.xy; vN = normalize(mat3(modelMatrix) * aP.xyz); vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vec4 mvPosition = viewMatrix * w; if (vK > 3.5) mvPosition.xy += aP.xy * .075 * uOn; gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
        }`,
      fragmentShader: `varying vec3 vL, vN, vW; varying vec2 vQ; flat varying float vK; uniform float uOn, uT;
        #include <fog_pars_fragment>
        void main() { vec3 v = normalize(cameraPosition - vW), n = normalize(vN); float f = pow(1. - abs(dot(n, v)), 4.); vec3 c = vec3(.012, .012, .014) + vec3(.30, .20, .13) * f; float a = 1.;
          if (vK > 3.5) { float d = length(vQ), g = max(0., exp(-d * d * 9.) * .55 + exp(-d * d * 160.) * 2.4 - .003) * uOn; vec3 back = normalize(vN); if (g < .004 || uOn < .02) discard; c = vec3(1., .95, .86) * g; a = 0.; }
          else if (vK > 2.5) c = vec3(.02) + vec3(.5) * f;
          else if (vK > 1.5) { vec2 q = vL.xy / vec2(.0349, .0730); float t = uT; vec3 s = vec3(.050, .022, .012); s += vec3(1., .40, .12) * .55 * exp(-dot(q - vec2(.35, .30), q - vec2(.35, .30)) * 9.); s += vec3(.9, .55, .25) * .30 * exp(-dot(q - vec2(-.5, .55), q - vec2(-.5, .55)) * 22.);
            for (int i = 0; i < 4; i++) { float x = -.62 + .42 * float(i) + .03 * sin(t * 3. + float(i) * 2.); vec2 e = (q - vec2(x, -.22 + .04 * sin(t * 5.2 + float(i)))) * vec2(4.8, 2.0); s *= mix(1., .16, smoothstep(1.1, .75, length(e))); s *= mix(1., .16, smoothstep(1.1, .8, length((q - vec2(x, .22 + .04 * sin(t * 5.2 + float(i)))) * vec2(9., 9.)))); }
            float bar = step(abs(q.y + .80), .17); s = mix(s, vec3(.01), bar * .8); s = mix(s, vec3(.85, .06, .05), smoothstep(.115, .095, length((q - vec2(0., -.80)) * vec2(.478, 1.)))); s = mix(s, vec3(.75), smoothstep(.012, .004, abs(length((q - vec2(0., -.80)) * vec2(.478, 1.)) - .135))); c = s * 1.5 + vec3(.25) * f; }
          gl_FragColor = vec4(c, a);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          #ifdef USE_FOG
            
            #ifdef FOG_EXP2
              float fog = 1. - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
            #else
              float fog = smoothstep(fogNear, fogFar, vFogDepth);
            #endif
            gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor * a, fog);
          #endif
        }` });
    const m = new THREE.Mesh(g, mat); m.matrixAutoUpdate = false; m.frustumCulled = false; m.raycast = () => {}; m.renderOrder = 3; m.userData.keep = true; m.name = 'lounge_phone' + k; m.matrix.makeScale(1e-4, 1e-4, 1e-4); root.add(m); const x = new THREE.Vector3(), y = new THREE.Vector3(), z = new THREE.Vector3(), glow = u['uPh' + k].value;
    return { k, m, set(s, t) { if (!s) { m.matrix.makeScale(1e-4, 1e-4, 1e-4); m.matrix.setPosition(0, -5, 0); glow.w *= .8; mat.uniforms.uOn.value = 0; } else { z.fromArray(s.n).normalize(); y.set(s.fing[0] * .35, 1, s.fing[2] * .35); y.addScaledVector(z, -y.dot(z)).normalize(); x.crossVectors(y, z); m.matrix.makeBasis(x, y, z).setPosition(...s.pos); glow.set(s.pos[0] + z.x * .01, s.pos[1], s.pos[2] + z.z * .01, Math.min(1, glow.w + .06)); mat.uniforms.uOn.value += ((s.light ? 1 : 0) - mat.uniforms.uOn.value) * .12; mat.uniforms.uT.value = t; } m.matrixWorldNeedsUpdate = true; } };
  });
}
