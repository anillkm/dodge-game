// Fairness check. Before anything dangerous is let into the arena, the game floods a coarse grid with every place the
// player could walk to, without a dash or an upgrade, and looks a few seconds ahead. No way out: the newcomer waits or is dropped.
import {S} from './hazards.js';
const C=40,N=S/C,SPEED=330;
let cur=new Uint8Array(N*N),nxt=new Uint8Array(N*N),blk=new Uint8Array(N*N);
export const drift=g=>{let p=0;if(g.well)p+=62;if(g.has('wind'))p+=105;if(g.has('gusts'))p+=120;if(g.has('whirl'))p+=80;if(g.has('conveyor'))p+=80;return p};
// How fast a careful player gets around, after wind, currents and slippery ground take their share.
export const pace=g=>Math.max(120,(SPEED-drift(g))*(g.has('zerog')?.6:g.world.ice?.75:1));
const isShot=h=>h.kind==='bullet'&&h.vx!==undefined;
function block(list,shots,g,a,R,edge){
  blk.fill(0);
  for(const h of shots){const q=h.r+R+3,x=h.x+h.vx*a,y=h.y+h.vy*a,x0=Math.max(0,Math.ceil((x-q)/C-.5)),x1=Math.min(N-1,Math.floor((x+q)/C-.5)),y0=Math.max(0,Math.ceil((y-q)/C-.5)),y1=Math.min(N-1,Math.floor((y+q)/C-.5));for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){const dx=(i+.5)*C-x,dy=(j+.5)*C-y;if(dx*dx+dy*dy<q*q)blk[j*N+i]=1}}
  const now=[];for(const h of list)if(h.dist(400,400,a)!==Infinity){
    if(!h.disc){now.push(h);continue} // a round thing says where it will be: only the cells around it have to be looked at
    const[x,y]=h.disc(a),q=h.r+R+2,x0=Math.max(0,Math.ceil((x-q)/C-.5)),x1=Math.min(N-1,Math.floor((x+q)/C-.5)),y0=Math.max(0,Math.ceil((y-q)/C-.5)),y1=Math.min(N-1,Math.floor((y+q)/C-.5));for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){const dx=(i+.5)*C-x,dy=(j+.5)*C-y;if(nxt[j*N+i]&&dx*dx+dy*dy<q*q)blk[j*N+i]=1}}
  if(!now.length&&!edge)return; // most hazards are only live for a moment
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=j*N+i;if(!nxt[k]||blk[k])continue;const x=(i+.5)*C,y=(j+.5)*C;if(edge&&(x<edge||y<edge||x>S-edge||y>S-edge)){blk[k]=1;continue}for(const h of now)if(h.dist(x,y,a)<R+2){blk[k]=1;break}}
}
export function canEscape(g,extra=[],far=6){
  const p=g.player,ts=g.s.haz*(g.has('overdrive')?1.27:1)*(g.has('warp')?1.25:1),dt=C/pace(g)*ts,R=g.s.hit<7?7:g.hitR,list=[],shots=[];
  for(const h of g.hazards.concat(extra)){if(h.dead||h.kind==='marker')continue;isShot(h)?shots.push(h):list.push(h)}if(g.boss&&!g.boss.dead)list.push(g.boss);for(const e of g.echoes)list.push(e);
  let T=0;for(const h of extra)T=Math.max(T,isShot(h)?2:(h.warn||0)-h.t+(h.active??(h.kind==='wall'?Math.min(4.2,840/h.v):h.kind==='shockwave'?Math.min(4.8,1040/h.v):2.4))+.3);T=Math.min(far,T);
  const edge=g.has('shrink')?164:0;cur.fill(0);const cx=p.x/C-.5,cy=p.y/C-.5;for(const j of[Math.floor(cy),Math.ceil(cy)])for(const i of[Math.floor(cx),Math.ceil(cx)])if(i>=0&&j>=0&&i<N&&j<N)cur[j*N+i]=1;
  for(let a=0;a<T;a+=dt){
    const eg=a>1.4?edge:0;nxt.fill(0);for(let j=0;j<N;j++)for(let i=0;i<N;i++)if(cur[j*N+i]){const k=j*N+i;nxt[k]=1;if(i)nxt[k-1]=1;if(i<N-1)nxt[k+1]=1;if(j)nxt[k-N]=1;if(j<N-1)nxt[k+N]=1}
    if(a>0){block(list,shots,g,a,R,eg);for(let k=0;k<N*N;k++)if(nxt[k]&&!cur[k]&&blk[k])nxt[k]=0} // a thin wave must not slip between two cells
    block(list,shots,g,a+dt/2,R,eg); // halfway: neither the cell you leave nor the one you enter may be covered
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=j*N+i;if(!nxt[k])continue;if(blk[k]){nxt[k]=0;continue}}
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=j*N+i;if(!nxt[k]||cur[k])continue;if(!(i&&cur[k-1]&&!blk[k-1]||i<N-1&&cur[k+1]&&!blk[k+1]||j&&cur[k-N]&&!blk[k-N]||j<N-1&&cur[k+N]&&!blk[k+N]))nxt[k]=0}
    block(list,shots,g,a+dt,R,eg);let n=0;for(let k=0;k<N*N;k++){if(nxt[k]&&blk[k])nxt[k]=0;n+=nxt[k]}if(!n)return false;const s=cur;cur=nxt;nxt=s;
  }return true;
}
