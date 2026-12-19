/* (2026-12-20) Hall 05's record player, real: the deck from the vinyl reels (chrome tonearm, counterweight, cartridge with its wires, strobe platter,
   felt mat, controls), a warm lamp with a soft live shadow, and records with grooves and a glossy coat.
   The lamp is NOT a museum light: it lives inside these few materials only, so no other hall's shader or cost changes.
   Its shadow is one small picture, drawn again only while something on the deck moves (arm, records); standing still it costs a few samples.
   Every device gets it; Q.soft / Q.gloss are plain numbers the shader reads, so stepping down on a slow device recompiles nothing. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { fine } from './fine.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function realDeck(world, { tt, sd, arm, T0, wood }) {
  world.makeCaseEnvNow(); const env = world.caseEnv, V3 = THREE.Vector3, mobile = world.isMobile, low = world.gpu.tier === 'low', seg = n => low ? Math.max(8, Math.round(n * .6)) : n;
  const SM = mobile ? 768 : low ? 768 : 1536;
  const rt = new THREE.WebGLRenderTarget(SM, SM, { depthTexture: new THREE.DepthTexture(SM, SM, THREE.UnsignedIntType), generateMipmaps: false });
  rt.depthTexture.compareFunction = THREE.LessEqualCompare; rt.depthTexture.minFilter = rt.depthTexture.magFilter = THREE.LinearFilter;
  const cam = new THREE.PerspectiveCamera(58, 1, .5, 2.6);
  const U = { uLP: { value: new V3() }, uLD: { value: new V3() }, uLC: { value: new THREE.Color('#ffc489') }, uSM: { value: rt.depthTexture }, uSMx: { value: new THREE.Matrix4() }, uSoft: fine(world), uGloss: fine(world), uI: { value: 5.5 }, uStreak: { value: .05 }, uCoat: { value: .0009 }, uSelf: { value: .22 }, uRoom: { value: .14 }, uEnv: { value: .015 } };
  const PARS = `uniform vec3 uLP, uLD, uLC; uniform float uSoft, uGloss, uI, uStreak, uCoat, uSelf, uRoom, uEnv; uniform highp sampler2DShadow uSM; uniform mat4 uSMx; varying vec3 vDW;
    float deckShade(vec3 w) { vec4 q = uSMx * vec4(w, 1.); vec3 p = q.xyz / q.w; if (p.x < 0. || p.y < 0. || p.x > 1. || p.y > 1.) return 1.; p.z -= .0011;
      if (uSoft < .5) return texture(uSM, p);
      float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2832, s = 0.;
      for (int i = 0; i < 10; i++) { float a = float(i) * 2.39996 + n, r = sqrt((float(i) + .5) / 10.) * .0026; s += texture(uSM, vec3(p.xy + vec2(cos(a), sin(a)) * r, p.z)); }
      return s / 10.; }
    float lampAt(vec3 w) { vec3 d = w - uLP; float l = length(d); return uI * pow(l, -1.6) * smoothstep(.8, .97, dot(d / l, uLD)); }`;
  const VERT = s => s.replace('#include <common>', '#include <common>\nvarying vec3 vDW;').replace('#include <project_vertex>', '#include <project_vertex>\nvDW = (modelMatrix * vec4(transformed, 1.)).xyz;');
  const lamp = (m, rec) => { m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U); sh.vertexShader = VERT(sh.vertexShader);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + (rec ? '' : '')).replace('#include <shadowmap_pars_fragment>', '#include <shadowmap_pars_fragment>\n' + PARS)
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
          reflectedLight.directDiffuse *= uRoom; reflectedLight.directSpecular *= uRoom; reflectedLight.indirectDiffuse *= .6; reflectedLight.indirectDiffuse += material.diffuseColor * vec3(.15, .125, .1); vec3 spec0 = reflectedLight.directSpecular;   // the hall's own lamps, turned down on the deck so this one leads
          { vec3 L = normalize((viewMatrix * vec4(uLP, 1.)).xyz - geometryPosition); float lit = lampAt(vDW); if (lit > 0.) lit *= deckShade(vDW);
            directLight.direction = L; directLight.color = uLC * lit; directLight.visible = true;
            RE_Direct(directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);
            ${rec ? `
            reflectedLight.directSpecular = spec0;                                                  // the vinyl's shine is drawn below; the plain one only greyed its blacks
            vec2 q = vMapUv - .5; float r = length(q) * 2.;                                        // where on the record: 0 at the spindle, 1 at the rim
            float band = fract(sin(floor(r * 74.) * 12.9898) * 43758.5453), g1 = smoothstep(.0035, .0015, abs(r - .62)), g2 = smoothstep(.0035, .0015, abs(r - .78)), g3 = smoothstep(.0035, .0015, abs(r - .9)), gap = max(g1, max(g2, g3));
            float px = fwidth(r), fine = .5 + .5 * sin(r * 1100.) * smoothstep(.004, .0015, px);   // the fine grooves, faded where the screen can't carry them (no shimmer)
            totalEmissiveRadiance += diffuseColor.rgb * uSelf;   // a little of its own colour, so the cover still reads in the shade
            float face = smoothstep(.1, .14, r) * smoothstep(1., .985, r), cut = (1. - gap) * face;
            reflectedLight.directDiffuse *= 1. - .16 * fine * face - .3 * gap;
            vec3 Tw = normalize(cross(normal, dFdx(geometryPosition) * dFdy(vMapUv.y) - dFdy(geometryPosition) * dFdx(vMapUv.y)));
            vec3 ex = dFdx(geometryPosition), ey = dFdy(geometryPosition); vec2 ux = dFdx(vMapUv), uy = dFdy(vMapUv); float det = ux.x * uy.y - ux.y * uy.x;
            vec3 Pu = (ex * uy.y - ey * ux.y) / det, Pv = (ey * ux.x - ex * uy.x) / det; vec2 tq = normalize(vec2(-q.y, q.x) + 1e-5); vec3 Tg = normalize(Pu * tq.x + Pv * tq.y);   // along the groove
            vec3 Hh = normalize(L + geometryViewDir); float th = dot(Tg, Hh), streak = pow(max(0., 1. - th * th), 420.) * (.55 + .45 * band) * (.6 + .4 * fine);   // the two streaks that lie still while the record turns
            reflectedLight.directSpecular += uLC * lit * streak * cut * uStreak * (.35 + .65 * uGloss);
            if (uGloss > 0.) { float nv = saturate(dot(normal, geometryViewDir)), F = .04 + .96 * pow(1. - nv, 5.), nh = saturate(dot(normal, Hh));
              reflectedLight.directSpecular += uGloss * uLC * lit * F * D_GGX(.02, nh) * uCoat;
              reflectedLight.indirectSpecular += uGloss * getIBLRadiance(geometryViewDir, normal, .16) * F * uEnv; }` : ''} reflectedLight.directSpecular = min(reflectedLight.directSpecular, vec3(.62)); }`); };
    m.customProgramCacheKey = () => rec ? 'deck-record' : 'deck-part'; return m; };
  const std = (o, i = 1.2) => lamp(new THREE.MeshStandardMaterial({ envMap: env, envMapIntensity: i, ...o }));
  const M = { chrome: std({ color: '#dcdde0', metalness: 1, roughness: .2 }, .7), satin: std({ color: '#8a8c91', metalness: 1, roughness: .36 }, .6), gun: std({ color: '#26272b', metalness: .7, roughness: .34 }, .6), rubber: std({ color: '#0d0d0e', roughness: .9 }, .5),
    gold: std({ color: '#c39a4e', metalness: 1, roughness: .3 }, 1.2), felt: std({ color: '#171616', roughness: 1 }, .4), gloss: std({ color: '#08080a', roughness: .18 }, .8), cart: std({ color: '#7d1c14', roughness: .28, metalness: .2 }, 1),
    rim: std({ color: '#2c2d30', metalness: .85, roughness: .4 }, .6), red: std({ color: '#c8302a', roughness: .5 }, .6), green: std({ color: '#2f8a3a', roughness: .5 }, .6), blue: std({ color: '#2a4fb8', roughness: .5 }, .6), white: std({ color: '#e8e4dc', roughness: .5 }, .6),
    wood: std({ map: wood || null, color: '#5a331d', roughness: .5 }, .4) };

  // ---- the pieces, gathered per finish and merged (about ten draws for the whole deck)
  const bag = () => { const B = new Map(), tmp = new THREE.Object3D();
    const put = (g, m, x = 0, y = 0, z = 0, q = null, par = null) => { tmp.position.set(x, y, z); tmp.quaternion.identity(); if (q) tmp.quaternion.copy(q); tmp.updateMatrix(); let ge = g.index ? g.toNonIndexed() : g; ge.applyMatrix4(tmp.matrix); if (par) ge.applyMatrix4(par); for (const k of Object.keys(ge.attributes)) if (!['position', 'normal', 'uv'].includes(k)) ge.deleteAttribute(k); ge.clearGroups(); if (!B.has(m)) B.set(m, []); B.get(m).push(ge); };
    const K = { put, cyl: (r, h, m, x, y, z, s = 32, par) => put(new THREE.CylinderGeometry(r, r, h, seg(s)), m, x, y, z, null, par), box: (w, h, d, m, x, y, z, par) => put(new THREE.BoxGeometry(w, h, d), m, x, y, z, null, par),
      rb: (w, h, d, r, m, x, y, z, par) => put(new RoundedBoxGeometry(w, h, d, 3, r), m, x, y, z, null, par),
      along: (a, b, r, m, s = 20, par) => { const d = b.clone().sub(a), l = d.length(); put(new THREE.CylinderGeometry(r, r, l, seg(s)), m, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.normalize()), par); },
      tube: (pts, n, r, rs, m, par) => put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg(n), r, seg(rs)), m, 0, 0, 0, null, par),
      build: to => { for (const [m, gs] of B) { const o = new THREE.Mesh(mergeGeometries(gs, false), m); o.raycast = () => {}; to.add(o); } } }; return K; };
  const still = new THREE.Group(); still.name = 'deck'; still.userData.dynamic = true; tt.add(still); const S = bag(), A = bag();
  S.rb(.42, .08, .5, .012, M.wood, 0, .04, 0);
  for (const x of [-.17, .17]) for (const z of [-.21, .21]) S.cyl(.022, .008, M.rubber, x, .002, z, 24);
  S.cyl(.034, .003, M.satin, sd * .19, .0825, .2, 48); S.cyl(.0285, .036, M.gun, sd * .19, .1, .2, 48); S.cyl(.0205, .004, M.satin, sd * .19, .1195, .2, 40);      // the arm's base
  S.cyl(.0046, .02, M.chrome, 0, .1045, 0, 20);                                                                                                                   // the spindle
  S.cyl(.0028, .036, M.chrome, sd * .25, .099, -.02, 12); S.box(.012, .005, .01, M.rubber, sd * .25, .118, -.02); for (const k of [-1, 1]) S.box(.002, .006, .01, M.rubber, sd * (.25 + k * .0055), .1215, -.02);   // the arm's rest
  S.box(.014, .008, .022, M.gun, sd * .232, .084, .262); S.along(new V3(sd * .232, .088, .262), new V3(sd * .238, .1, .248), .0016, M.chrome, 8); S.cyl(.0035, .006, M.satin, sd * .238, .1, .248, 12);              // the cue lever
  S.cyl(.009, .005, M.satin, sd * .232 * .86, .0825, .225 - .07, 32);
  S.rb(.026, .005, .016, .0012, M.satin, -sd * .185, .0825, .225); S.cyl(.0055, .004, M.satin, -sd * .152, .082, .236, 24); S.cyl(.0055, .004, M.satin, -sd * .136, .082, .236, 24);                              // start, 33, 45
  S.cyl(.0095, .006, M.satin, -sd * .185, .083, -.222, 32); S.box(.012, .0015, .085, M.gun, sd * .195, .0808, -.15); S.rb(.016, .006, .007, .001, M.satin, sd * .195, .084, -.14);                                // strobe lamp, pitch slider
  S.cyl(.1756, .0012, M.rim, 0, .0978, 0, 160); S.cyl(.152, .0015, M.felt, 0, .0985, 0, 96); S.cyl(.158, .0012, M.gloss, 0, .0992, 0, 128);                        // platter top, mat, the record's edge (under the picture)
  S.build(still);
  { const w = low ? 1024 : 2048, cv = document.createElement('canvas'); cv.width = w; cv.height = 64; const x = cv.getContext('2d'), gr = x.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, '#8d8f93'); gr.addColorStop(.5, '#c9cbcf'); gr.addColorStop(1, '#77797d'); x.fillStyle = gr; x.fillRect(0, 0, w, 64);
    [[8, 180], [22, 136], [36, 108], [50, 90]].forEach(([y, n]) => { x.fillStyle = '#2a2b2e'; for (let i = 0; i < n; i++) x.fillRect(i * w / n, y, w / n * .45, 6); });
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = THREE.RepeatWrapping;
    const side = new THREE.Mesh(new THREE.CylinderGeometry(.1756, .1756, .0186, seg(160), 1, true), std({ map: t, metalness: .55, roughness: .4 }, .9)); side.position.y = .0885; side.raycast = () => {}; still.add(side); still.userData.strobe = side; }

  const head = new V3(sd * -.042, -.009, -.236), HM = new THREE.Matrix4().makeRotationY(sd * .36).setPosition(head);
  A.tube([new V3(0, 0, 0), new V3(sd * -.012, -.003, -.07), new V3(sd * -.03, -.007, -.16), head.clone().add(new V3(sd * .003, 0, .014))], 60, .0032, 16, M.chrome);
  A.along(new V3(), new V3(sd * .006, .001, .046), .0042, M.chrome); A.along(new V3(sd * .0045, .0008, .031), new V3(sd * .0068, .0012, .053), .0125, M.gun, 40); A.along(new V3(sd * .0047, .0008, .0335), new V3(sd * .0052, .0009, .0365), .0131, M.satin, 40);
  A.cyl(.0085, .015, M.gun, 0, -.004, 0); A.along(new V3(-.012, -.002, 0), new V3(.012, -.002, 0), .0018, M.chrome, 10);
  A.along(new V3(0, 0, .013), new V3(0, 0, .004), .0046, M.satin, 20, HM); A.rb(.014, .0024, .03, .0008, M.satin, 0, 0, -.009, HM); A.rb(.009, .0072, .016, .0012, M.cart, 0, -.0049, -.011, HM); A.rb(.0094, .0024, .0045, .0006, M.gold, 0, -.0062, -.0182, HM);
  for (const z of [-.006, -.016]) for (const x of [-.0035, .0035]) A.cyl(.0011, .0012, M.chrome, x, .0013, z, 12, HM);
  [M.red, M.green, M.blue, M.white].forEach((m, i) => { const x0 = (i - 1.5) * .0018; A.tube([new V3(x0, -.004, -.0025), new V3(x0 * 1.3, -.0015, .002), new V3(x0 * .6, -.0002, .006)], 12, .00045, 6, m, HM); });
  A.along(new V3(0, -.0085, -.0165), new V3(0, -.011, -.0185), .0006, M.chrome, 8, HM); A.tube([new V3(sd * .006, .0005, -.004), new V3(sd * .012, .0025, -.008), new V3(sd * .016, .006, -.011)], 16, .0012, 8, M.satin, HM);
  A.build(arm);

  // the deck's shadow on the marble it stands on: a see-through sheet that only darkens
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(.92 / 1.7, 1.08 / 1.7), new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
    vertexShader: 'varying vec3 vDW; void main(){ vDW = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vDW, 1.); }', fragmentShader: PARS + ' void main(){ gl_FragColor = vec4(.03, .015, .005, (1. - deckShade(vDW)) * .62); }' }));
  sheet.rotation.x = -Math.PI / 2; sheet.position.y = .0012; sheet.raycast = () => {}; sheet.renderOrder = 1; still.add(sheet);

  // ---- the shadow picture
  const depthM = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }); depthM.colorWrite = false;
  const C0 = new V3(), BIAS = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
  const aim = () => { tt.updateWorldMatrix(true, true); tt.localToWorld(C0.set(0, .1, 0)); tt.localToWorld(U.uLP.value.copy(api.lamp)); U.uLD.value.copy(C0).sub(U.uLP.value).normalize(); cam.position.copy(U.uLP.value); cam.lookAt(C0); cam.updateMatrixWorld(); U.uSMx.value.multiplyMatrices(BIAS, cam.projectionMatrix).multiply(cam.matrixWorldInverse); };
  const draw = () => { const r = world.renderer, prev = r.getRenderTarget(), auto = r.shadowMap.autoUpdate, clip = r.clippingPlanes, was = []; aim();
    const vis = []; for (let p = tt.parent; p; p = p.parent) if (!p.visible) { vis.push(p); p.visible = true; }
    tt.traverse(o => { if (!o.isMesh) return; was.push([o, o.material, o.visible]); if (o === sheet || o.material.blending === THREE.AdditiveBlending || (o.material.opacity < .35)) o.visible = false; o.material = depthM; });
    r.shadowMap.autoUpdate = false; r.clippingPlanes = []; r.setRenderTarget(rt); r.clear(); try { r.render(tt, cam); } finally { was.forEach(([o, m, v]) => { o.material = m; o.visible = v; }); vis.forEach(p => (p.visible = false)); r.setRenderTarget(prev); r.shadowMap.autoUpdate = auto; r.clippingPlanes = clip; } };
  let sig = '';
  const api = { lamp: new V3(sd * .44, .62, .3), M, U, draw, record: o => { const m = lamp(new THREE.MeshStandardMaterial({ envMap: env, envMapIntensity: .25, roughness: .8, transparent: true, ...o }), true); m.emissive.set('#000'); return m; },
    tick(moving) {   // (moving: things in flight) draws the shadow again only when the arm or a record has moved
      const s = arm.position.y.toFixed(4) + arm.rotation.y.toFixed(4) + moving; if (s === sig && !moving) return; sig = s; draw(); } };
  return api;
}
