/* (2026-12-26) true colours for his work: the film curve at the end of the picture (ACES) washed out strong colours (the green notes read a third
   paler than his files). The art is sent in already corrected for it: the same brightness as before, the hue and strength of the file itself.
   Never above 1.04, so nothing here can start to glow (the bloom begins at 1.05). */
export const TRUE_COLOUR = `
      const mat3 tIn=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777), tOut=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);
      const mat3 tInI=mat3(1.764741,-.147028,-.036337,-.675778,1.160252,-.162436,-.088963,-.013224,1.198773), tOutI=mat3(.643038,.059269,.005962,.311187,.931436,.063929,.045775,.009295,.930118);
      vec3 trueColour(vec3 a){
        const vec3 W=vec3(.2126,.7152,.0722);
        vec3 v=tIn*(a/.6), now=clamp(tOut*((v*(v+.0245786)-.000090537)/(v*(.983729*v+.4329510)+.238081)),0.,1.);
        float L=dot(now,W); vec3 t=a*(L/max(dot(a,W),1e-4));
        float m=max(t.r,max(t.g,t.b)); if(m>1.) t=mix(vec3(L),t,clamp((1.-L)/max(m-L,1e-4),0.,1.));
        vec3 y=clamp(tOutI*t,0.,.96), A=1.-.983729*y, B=.0245786-.432951*y, D=-.000090537-.238081*y;
        return clamp(tInI*((-B+sqrt(max(B*B-4.*A*D,vec3(0.))))/(2.*A))*.6,0.,1.04); }`;

/* a plain unlit picture (a framed print, printed board) shown in its file's own colours */
export const trueBasic = m => { m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + TRUE_COLOUR).replace('#include <opaque_fragment>', 'outgoingLight = trueColour(min(outgoingLight, vec3(1.)));\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'true-basic'; return m; };
