// Looks a fraction of a second ahead and slides toward the safest reachable spot. Plays the menu backdrop and the tests.
import {S} from './hazards.js';
const D=[[0,0]];for(let i=0;i<16;i++)D.push([Math.cos(i/16*Math.PI*2),Math.sin(i/16*Math.PI*2)]);
const T=[.06,.16,.3,.46,.66,.95,1.3];
export function botInput(g){
  const p=g.player,sp=g.s.speed;let best=-1e9,bi=0;
  const hz=g.echoes.slice();for(const h of g.hazards)if(h.kind!=='bullet'||h.vx===undefined||Math.abs(h.x-p.x)+Math.abs(h.y-p.y)<420)hz.push(h);if(g.boss)hz.push(g.boss);const traps=hz.filter(h=>h.trap);
  for(let i=0;i<D.length;i++){
    const d=D[i];let sc=0;
    for(const a of T){
      const x=Math.min(S-14,Math.max(14,p.x+d[0]*sp*a)),y=Math.min(S-14,Math.max(14,p.y+d[1]*sp*a));let m=60;
      for(const h of hz){const q=h.dist(x,y,a);if(q<m)m=q}
      if(a>.7){sc+=m<9?-(a<1?260:120):0;continue} // far ahead: only a hint
      sc+=m<9?-900+m*4-(1-a)*500:Math.min(m,46);
      sc-=Math.hypot(x-400,y-440)*.022;
    }
    if(traps.length){const x=Math.min(S-14,Math.max(14,p.x+d[0]*sp*.5)),y=Math.min(S-14,Math.max(14,p.y+d[1]*sp*.5));for(const h of traps){const q=h.trap(x,y);if(q>0)sc-=250+q*2}}
    if(i===g._bi)sc+=5;if(sc>best){best=sc;bi=i}
  }
  g._bi=bi;const d=D[bi];return{mx:d[0],my:d[1],focus:false,dash:best<-2600&&g.dashes>0,target:null};
}
