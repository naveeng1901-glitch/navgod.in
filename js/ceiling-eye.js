/* =========================================================
   THE EYE IN THE CEILING
   The NavGod eye lives in the Rotunda's oculus. It watches you as you turn,
   blinks, and is half-lidded while the heart is sealed. When the heart opens
   it looks down at it, wide awake.
   ========================================================= */
import * as THREE from 'three';

const VS = `varying vec2 vUv; varying vec3 vP, vC; void main(){ vUv = uv; vP = position; vC = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
/* (2026-12-28) the eye has depth: every layer lies at its own distance behind the opening and slides against the others as you walk. The bezel stands in front, the lids are
   curved and throw their shade on the ball, the iris is a bowl set back behind a wet dome, and the pupil is a hole in it. One flat disc, no extra draws. */
const FS = `precision highp float;
varying vec2 vUv; varying vec3 vP, vC;
uniform float uT, uDil, uBlink, uLid, uBeat, uWide, uR;
uniform vec2 uLook;
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x), mix(h21(i+vec2(0.,1.)),h21(i+vec2(1.,1.)),f.x), f.y); }
float fbm(vec2 p){ float s=0., a=.5; for(int i=0;i<4;i++){ s+=a*vn(p); p=p*2.03+17.1; a*=.5; } return s; }
void main(){
  vec2 e0 = (vUv-.5)*2.; float de0 = length(e0), a = atan(e0.y,e0.x);
  if (de0 > 1.) discard;
  vec3 V = normalize(vP - vC); vec2 par = clamp(V.xy / max(-V.z, .35), -1.4, 1.4);     // how far the view slides per unit of depth
  vec2 e = e0 + par*.10; float de = length(e);                                       // the lids: a little behind the bezel
  vec2 b = e0 + par*.17;                                                             // the ball's front
  vec2 q0 = b - uLook*.16; float d0 = length(q0);
  float dome = sqrt(max(0., 1.-min(d0*d0,1.)));                                       // the wet dome bends the view onto the iris
  vec2 q = q0 + par*(.05+.13*dome); float d = length(q), ia = atan(q.y,q.x); vec2 u = vec2(cos(ia),sin(ia));
  float IR = .74;
  float pr = mix(.18,.36,uDil)*(1.+.025*sin(uT*.8)+.012*sin(uT*2.3)); pr = mix(pr,.5,uWide);
  float prA = pr*(1.+.012*sin(ia*7.+uT*.6));
  vec3 col = vec3(.020,.004,.004) + vec3(.05,.006,.004)*smoothstep(.55,.8,fbm(b*9.))*smoothstep(1.,.75,de);   // the dark of the ball, faintly veined
  if (d < IR) {
    float t = clamp((d-prA)/(IR-prA),0.,1.);
    float fib = vn(u*46.+vec2(t*2.6,-t*1.4)), fib2 = vn(u*110.+vec2(t*5.,-t*3.5)), fibS = vn(u*46.+vec2(t*2.6,-t*1.4)+vec2(-.22,.26));
    float crypt = smoothstep(.6,.78,fbm(u*7.+vec2(t*3.2)+3.))*smoothstep(.1,.25,t)*(1.-smoothstep(.7,.88,t));
    vec3 deep = vec3(.13,.012,.01), mid = vec3(.6,.045,.028), hot = vec3(1.,.3,.13);
    vec3 ir = mix(mid,deep,smoothstep(.3,1.,t));
    ir = mix(ir,hot,(1.-smoothstep(0.,.3,t))*.6);
    ir *= .5+.75*fib*fib+.3*fib2; ir *= clamp(1.+(fib-fibS)*1.1,.45,1.7);               // fibres stand up: lit on one side, shaded on the other
    float fl = smoothstep(.74,.84, vn(u*34.+vec2(t*7.,t*5.))*vn(u*13.-vec2(t*3.))*1.55)*smoothstep(.1,.28,t)*(1.-smoothstep(.62,.82,t));
    ir = mix(ir, vec3(1.,.72,.3)*(.7+.5*fib2), fl*.65);
    ir *= 1.-crypt*.7;
    ir += hot*.4*exp(-pow((t-.3)*13.,2.))*(.5+.5*fib2);
    ir *= 1.-smoothstep(.8,1.,t)*.9;
    ir *= .62+.75*clamp(dot(u,vec2(.5,-.86))*smoothstep(0.,.9,t)*.6+.5,0.,1.);        // a bowl: the far wall catches the light, the near one is in shade
    ir *= (.75+.45*uBeat)*(1.+.6*uWide);
    col = ir;
  }
  vec2 ph = q + par*.035;                                                              // the pupil's edge has thickness, its hole lies behind
  col = mix(col, vec3(.10,.012,.008), (1.-smoothstep(prA-.004,prA+.010,d))*.9);
  col = mix(col, vec3(.002,0.,0.), 1.-smoothstep(prA-.016,prA-.002,length(ph)*1.015));
  // lids: half closed while the heart is sealed
  float open = .9*uLid*(1.-uBlink), edge = open*sqrt(max(0.,1.-e.x*e.x/.8)), ay = abs(e.y), up = step(0.,e.y);
  float edgeB = open*sqrt(max(0.,1.-b.x*b.x/.8)); col *= mix(1., smoothstep(-.02,mix(.16,.34,step(0.,b.y)),edgeB-abs(b.y)), .86);   // their shade on the ball, deeper under the upper one
  // the wet dome: one window of light and its soft echo, sliding with you
  vec2 cq = b - uLook*.10 - vec2(-.25,.29) - par*.10; cq = mat2(.8,-.6,.6,.8)*cq; vec2 cw = abs(cq*vec2(1.,1.5)); float win = (1.-smoothstep(.075,.105,cw.x))*(1.-smoothstep(.075,.105,cw.y))*(.55+.45*smoothstep(0.,.02,abs(cq.x)))*(.55+.45*smoothstep(0.,.02,abs(cq.y)));
  vec2 c2 = b - uLook*.10 + vec2(-.27,.33) + par*.06;
  col += (win*.62 + exp(-dot(cq*vec2(4.,6.),cq*vec2(4.,6.)))*.10 + exp(-dot(c2*vec2(5.,11.),c2*vec2(5.,11.)))*.10)*vec3(1.,.95,.9)*(1.-uBlink);
  float lidm = smoothstep(edge-.004,edge+.010,ay), g = ay-edge;
  float crease = exp(-pow((g-mix(.10,.14,up))*mix(26.,20.,up),2.)), thick = 1.-smoothstep(.0,.030,g), cn = smoothstep(0.,.22,edge); crease *= cn; thick *= cn;
  vec3 lidc = vec3(.90,.875,.845)*(.90+.12*fbm(e*6.));
  lidc *= .70+.34*smoothstep(-.02,.16,g)*smoothstep(1.15,.45,de);                     // rounded: turning away towards the opening and towards the rim
  lidc *= 1.-crease*.26; lidc += vec3(.10)*exp(-pow((g-.055)*30.,2.));
  lidc = mix(lidc, vec3(.30,.085,.070), thick*.85); lidc += vec3(.55,.42,.38)*exp(-pow((g-.010)*210.,2.))*.5*cn;   // the wet edge of the lid
  lidc = mix(lidc, vec3(.03,.02,.02), exp(-pow((g-.036)*110.,2.))*.75*cn);                // the dark line above it
  col = mix(col, lidc, lidm);
  col *= 1. - .75*smoothstep(.80,.915,de0 + dot(normalize(e0+1e-4),par)*.05)*(1.-smoothstep(.90,.905,de0));   // the bezel's shade on what lies behind it
  // the bezel: a turned black ring with the film marks let into it
  float ring = smoothstep(.9,.906,de0), k = clamp((de0-.9)/.1,0.,1.), slope = cos(k*3.1416)*smoothstep(0.,.08,k);
  float ticks = step(.55, fract(a/6.2832*72.))*smoothstep(.935,.939,de0)*(1.-smoothstep(.972,.976,de0));
  vec2 rd = e0/de0; float lit = pow(clamp(dot(rd,normalize(vec2(-.4,.9)-par*.8))*slope,0.,1.),5.);
  vec3 ringc = mix(vec3(.030)+vec3(.05)*(1.-k), vec3(.90,.88,.84)*(.82+.18*(1.-k)), ticks) + vec3(.85,.80,.75)*lit*.55;
  col = mix(col, ringc, ring);
  gl_FragColor = vec4(col, 1.);
}`;

export class CeilingEye {
  constructor(scene, { y = 11.55, r = 3.6, up = false } = {}) {
    this.u = { uT: { value: 0 }, uDil: { value: .3 }, uBlink: { value: 0 }, uLid: { value: .5 }, uBeat: { value: 0 }, uWide: { value: 0 }, uLook: { value: new THREE.Vector2() }, uR: { value: r } };
    this.mesh = new THREE.Mesh(new THREE.CircleGeometry(r, 96), new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: VS, fragmentShader: FS }));
    this.mesh.rotation.x = up ? -Math.PI / 2 : Math.PI / 2; this.mesh.position.y = y;   // faces down into the Rotunda (or up, as the red room's lid)
    scene.add(this.mesh);
    this.look = new THREE.Vector2(); this.lookT = new THREE.Vector2();
    this.lid = .5; this.wide = 0; this.nextBlink = 2; this.blinkT = -9; this.nextSacc = 0; this.awake = false; this.awakeT = -9;
    this.onBlink = null;
  }
  /* the heart has opened: look down at it, wide awake */
  awaken(t) { this.awake = true; this.awakeT = t; }
  setOpen(open) { this.awake = open; }
  update(dt, t, camera, beat) {
    const u = this.u; u.uT.value = t; u.uBeat.value = beat;
    // gaze: toward the visitor (projected into the oculus), or down at the heart for a while after it opens
    const c = camera.position, sinceAwake = t - this.awakeT;
    if (sinceAwake < 4.5) this.lookT.set(0, 0);
    else {
      const L = Math.hypot(c.x, c.z);
      this.lookT.set(c.x, c.z).multiplyScalar(L > .01 ? Math.min(1, L / 9) / L : 0);
      if (t > this.nextSacc) { this.saccade = new THREE.Vector2((Math.random() - .5) * .25, (Math.random() - .5) * .25); this.nextSacc = t + 1.2 + Math.random() * 2.5; }
      if (this.saccade) this.lookT.add(this.saccade);
    }
    this.look.lerp(this.lookT, 1 - Math.exp(-dt * 7));
    u.uLook.value.copy(this.look);
    this.lid += ((this.awake ? 1 : .5) - this.lid) * (1 - Math.exp(-dt * 2));
    this.wide += ((sinceAwake < 4.5 ? 1 : 0) - this.wide) * (1 - Math.exp(-dt * 3));
    u.uLid.value = this.lid; u.uWide.value = this.wide;
    u.uDil.value = .3 + .1 * Math.sin(t * .3);
    // blinks
    if (t > this.nextBlink) { this.blinkT = t; this.nextBlink = t + 4 + Math.random() * 5; this.onBlink && this.onBlink(); }
    const bt = t - this.blinkT;
    u.uBlink.value = bt < .25 ? Math.sin(bt / .25 * Math.PI) : 0;
  }
}
