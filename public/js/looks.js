// How hazards are dressed by a theme. A theme is a small data entry: colours, a motif for shots, and a few options.
// Only the paint changes here. Hitboxes, speed and warnings belong to hazards.js and hazards2.js.
import {TAU,rgba,glow,mix} from './draw.js';
const PI=Math.PI,sin=Math.sin,cos=Math.cos;
const disc=(c,x,y,r,f)=>{c.fillStyle=f;c.beginPath();c.arc(x,y,Math.max(0,r),0,TAU);c.fill()};
const petals=(c,n,r,w,f,o=0)=>{c.fillStyle=f;for(let i=0;i<n;i++){c.save();c.rotate(i/n*TAU+o);c.beginPath();c.ellipse(r*.58,0,r*.44,r*w,0,0,TAU);c.fill();c.restore()}};
const shape=(c,p,r,f)=>{c.fillStyle=f;c.beginPath();for(const[x,y]of p)c.lineTo(x*r,y*r);c.closePath();c.fill()};
// Every motif fills a circle of radius r, so what you see is what hits you. a = bright main colour, b = second colour, k = dark ink.
export const MOTIF={
 ball(c,r,a,b,k){disc(c,0,0,r,'#ffffff');const pent=(x,y,q,o)=>{c.beginPath();for(let i=0;i<5;i++)c.lineTo(x+cos(i/5*TAU+o)*q,y+sin(i/5*TAU+o)*q);c.closePath();c.fill()};c.save();c.beginPath();c.arc(0,0,r,0,TAU);c.clip();c.fillStyle=k;c.strokeStyle=k;c.lineWidth=r*.09;pent(0,0,r*.36,-PI/2);for(let i=0;i<5;i++){const q=i/5*TAU-PI/2;c.beginPath();c.moveTo(cos(q)*r*.36,sin(q)*r*.36);c.lineTo(cos(q)*r*.72,sin(q)*r*.72);c.stroke();pent(cos(q)*r*.98,sin(q)*r*.98,r*.3,q+PI)}c.restore()},
 baseball(c,r,a,b,k){disc(c,0,0,r,'#ffffff');c.strokeStyle=b;c.lineWidth=r*.13;for(const s of[-1,1]){c.beginPath();c.arc(s*r*1.15,0,r*.8,s>0?PI-.75:-.75,s>0?PI+.75:.75);c.stroke()}},
 tulip(c,r,a,b,k){disc(c,0,0,r,rgba(k,.55));shape(c,[[-.62,-.5],[-.3,-.12],[0,-.86],[.3,-.12],[.62,-.5],[.66,.2],[.3,.62],[-.3,.62],[-.66,.2]],r*1.08,a);shape(c,[[0,-.86],[.26,-.1],[.2,.5],[-.2,.5],[-.26,-.1]],r*1.0,b);c.fillStyle=a;c.fillRect(-r*.07,r*.5,r*.14,r*.5)},
 petal(c,r,a,b){petals(c,5,r*1.02,.36,a,-PI/2);disc(c,0,0,r*.3,b);disc(c,0,0,r*.13,'#fff')},
 diamond(c,r,a,b,k){shape(c,[[0,-1.12],[.95,0],[0,1.12],[-.95,0]],r,a);shape(c,[[0,-.66],[.55,0],[0,.66],[-.55,0]],r,b);shape(c,[[0,-.3],[.25,0],[0,.3],[-.25,0]],r,'#fff')},
 flame(c,r,a,b){for(const[q,f]of[[1.05,a],[.66,b],[.36,'#fff']]){c.fillStyle=f;c.beginPath();c.moveTo(0,-r*q*1.1);c.bezierCurveTo(r*q*.35,-r*q*.4,r*q,-r*q*.1,r*q*.8,r*q*.45);c.bezierCurveTo(r*q*.6,r*q*1.1,-r*q*.6,r*q*1.1,-r*q*.8,r*q*.45);c.bezierCurveTo(-r*q,-r*q*.05,-r*q*.4,-r*q*.2,0,-r*q*1.1);c.fill()}},
 gear(c,r,a,b,k){c.fillStyle=a;c.beginPath();for(let i=0;i<32;i++){const q=i/32*TAU,z=i%4<2?r*1.06:r*.8;c.lineTo(cos(q)*z,sin(q)*z)}c.closePath();c.fill();disc(c,0,0,r*.5,b);disc(c,0,0,r*.24,k)},
 croissant(c,r,a,b,k){disc(c,0,0,r,rgba(k,.6));c.strokeStyle=a;c.lineCap='round';c.lineWidth=r*.62;c.beginPath();c.arc(0,r*.38,r*.72,PI*1.08,PI*1.92);c.stroke();c.strokeStyle=b;c.lineWidth=r*.1;for(let i=-2;i<3;i++){const q=-PI/2+i*.42;c.beginPath();c.moveTo(cos(q)*r*.44,r*.38+sin(q)*r*.44);c.lineTo(cos(q+.12)*r*1.0,r*.38+sin(q+.12)*r*1.0);c.stroke()}},
 drop(c,r,a,b){c.fillStyle=a;c.beginPath();c.moveTo(0,-r*1.2);c.bezierCurveTo(r*.4,-r*.5,r*.95,-r*.1,r*.85,r*.4);c.arc(0,r*.25,r*.86,.18,PI-.18);c.bezierCurveTo(-r*.95,-r*.1,-r*.4,-r*.5,0,-r*1.2);c.fill();disc(c,0,r*.3,r*.46,b);disc(c,-r*.2,r*.1,r*.16,'#fff')},
 pizza(c,r,a,b,k){disc(c,0,0,r,a);disc(c,0,0,r*.76,'#ffd66b');for(let i=0;i<5;i++)disc(c,cos(i*1.257)*r*.44,sin(i*1.257)*r*.44,r*.17,b);disc(c,0,0,r*.12,'#2e8b45')},
 orange(c,r,a,b){disc(c,0,0,r,a);disc(c,0,0,r*.82,'#fff3d0');c.fillStyle=b;for(let i=0;i<8;i++){c.save();c.rotate(i/8*TAU);c.beginPath();c.moveTo(r*.12,0);c.lineTo(r*.72,-r*.22);c.quadraticCurveTo(r*.82,0,r*.72,r*.22);c.closePath();c.fill();c.restore()}},
 leaf(c,r,a,b){c.fillStyle=a;c.beginPath();c.moveTo(-r*1.05,0);c.quadraticCurveTo(-r*.1,-r*1.25,r*1.1,0);c.quadraticCurveTo(-r*.1,r*1.25,-r*1.05,0);c.fill();c.strokeStyle=b;c.lineWidth=r*.13;c.beginPath();c.moveTo(-r,0);c.lineTo(r*.9,0);for(const x of[-.4,0,.4]){c.moveTo(x*r,0);c.lineTo((x+.24)*r,-r*.38);c.moveTo(x*r,0);c.lineTo((x+.24)*r,r*.38)}c.stroke()},
 lantern(c,r,a,b,k){c.fillStyle=b;c.fillRect(-r*.4,-r*1.05,r*.8,r*.24);c.fillRect(-r*.4,r*.8,r*.8,r*.24);c.fillStyle=a;c.beginPath();c.ellipse(0,0,r*.98,r*.86,0,0,TAU);c.fill();c.strokeStyle=b;c.lineWidth=r*.1;for(const q of[.32,.68]){c.beginPath();c.ellipse(0,0,r*q,r*.84,0,0,TAU);c.stroke()}},
 chili(c,r,a,b){c.fillStyle=a;c.beginPath();c.moveTo(-r*1.05,-r*.34);c.bezierCurveTo(-r*.3,-r*.95,r*.6,-r*.5,r*1.15,r*.5);c.bezierCurveTo(r*.3,r*.5,-r*.6,r*.75,-r*1.05,-r*.34);c.fill();c.strokeStyle=b;c.lineWidth=r*.28;c.lineCap='round';c.beginPath();c.moveTo(-r*.9,-r*.35);c.lineTo(-r*1.15,-r*.75);c.stroke();disc(c,-r*.1,-r*.12,r*.13,'#fff')},
 tile(c,r,a,b){shape(c,[[-.84,-.84],[.84,-.84],[.84,.84],[-.84,.84]],r,a);shape(c,[[0,-.84],[.84,0],[0,.84],[-.84,0]],r,b);petals(c,4,r*.62,.3,a,PI/4);disc(c,0,0,r*.2,'#fff')},
 olive(c,r,a,b,k){c.fillStyle=a;c.beginPath();c.ellipse(0,0,r*1.08,r*.86,0,0,TAU);c.fill();disc(c,r*.5,0,r*.3,b);disc(c,-r*.35,-r*.3,r*.16,'#fff')},
 snow(c,r,a,b,k){disc(c,0,0,r,rgba(k,.6));c.strokeStyle=a;c.lineCap='round';c.lineWidth=r*.2;for(let i=0;i<6;i++){c.save();c.rotate(i*PI/3);c.beginPath();c.moveTo(0,0);c.lineTo(r*.98,0);c.moveTo(r*.55,0);c.lineTo(r*.8,-r*.28);c.moveTo(r*.55,0);c.lineTo(r*.8,r*.28);c.stroke();c.restore()}disc(c,0,0,r*.26,b)},
 berry(c,r,a,b){for(const[x,y]of[[0,-.5],[.45,-.22],[-.45,-.22],[0,.02],[.42,.32],[-.42,.32],[0,.56]]){disc(c,x*r,y*r,r*.42,b);disc(c,x*r,y*r,r*.34,a);disc(c,(x-.1)*r,(y-.1)*r,r*.1,'#fff')}},
 cheese(c,r,a,b,k){c.save();c.beginPath();c.arc(0,0,r,0,TAU);c.clip();disc(c,0,0,r,a);for(const[x,y,q]of[[-.35,-.3,.26],[.4,-.1,.2],[-.05,.45,.24],[.55,.55,.16],[-.75,.3,.15]])disc(c,x*r,y*r,q*r,b);c.restore()},
 lotus(c,r,a,b){petals(c,8,r*1.04,.24,a);petals(c,8,r*.74,.22,b,PI/8);disc(c,0,0,r*.24,'#fff')},
 sunflower(c,r,a,b,k){petals(c,12,r*1.06,.18,a);disc(c,0,0,r*.5,b);disc(c,0,0,r*.26,k)},
};
const cache=new Map();
// Shots are drawn once and stamped. A dark rim and a soft halo keep them readable on any background.
function stamp(m,r,a,b,k){
  const id=[m,r,a,b,k].join();let s=cache.get(id);if(s)return s;if(cache.size>240)cache.clear();const z=3,R=r*2.4;s=document.createElement('canvas');s.width=s.height=Math.ceil(R*2*z);s.R=R;const c=s.getContext('2d');c.scale(z,z);c.translate(R,R);
  const q=c.createRadialGradient(0,0,r*.7,0,0,R);q.addColorStop(0,rgba(a,.6));q.addColorStop(.5,rgba(a,.16));q.addColorStop(1,rgba(a,0));c.fillStyle=q;c.fillRect(-R,-R,R*2,R*2);disc(c,0,0,r*1.3,k);c.strokeStyle=a;c.lineWidth=r*.16;c.beginPath();c.arc(0,0,r*1.06,0,TAU);c.stroke();c.save();MOTIF[m](c,r*.97,a,b,k);c.restore();cache.set(id,s);return s;
}
export const put=(c,m,x,y,r,rot,a,b,k)=>{const s=stamp(m,Math.round(r),a,b,k),R=s.R*r/Math.round(r);c.save();c.translate(x,y);if(rot)c.rotate(rot);c.drawImage(s,-R,-R,R*2,R*2);c.restore()};
// A two-colour band: dark edge, bright body, dashes of the second colour, white thread.
function band(c,p,w,a,b,k,al=1,d=34,off=0,butt){
  const ga=c.globalAlpha;c.lineCap=butt?'butt':'round';c.lineJoin='round';c.globalAlpha=ga*al*.16;c.strokeStyle=a;c.lineWidth=w*2.4;c.stroke(p);c.globalAlpha=ga*al;c.strokeStyle=k;c.lineWidth=w+5;c.stroke(p);c.strokeStyle=a;c.lineWidth=w;c.stroke(p);
  c.lineCap='butt';c.strokeStyle=b;c.lineWidth=w*.62;c.setLineDash([d,d]);c.lineDashOffset=off;c.stroke(p);c.setLineDash([]);c.strokeStyle='#ffffff';c.lineWidth=Math.max(1.5,w*.12);c.stroke(p);c.globalAlpha=ga}
const seg=(x1,y1,x2,y2)=>{const p=new Path2D();p.moveTo(x1,y1);p.lineTo(x2,y2);return p};
const poly=l=>{const p=new Path2D();for(const q of l)p.lineTo(q[0],q[1]);return p};
// o: m motif, big motif for large balls, b second colour, k ink, kit true for football.
export function makeLook(o){
  const K=o.k,m=o.m,big=o.big||m,kit=o.kit,A=g=>g.pal.hz,B=g=>g.pal.cb?'#ffffff':o.b;
  const rocket=(c,h,g)=>{const a=A(g),b=B(g);glow(c,h.x,h.y,40,a,.8);c.translate(h.x,h.y);c.rotate(h.ang);const blink=h.warn+h.life-h.t<1&&sin(h.t*40)>0;
    if(kit){disc(c,-1,0,h.r+3,K);disc(c,-1,0,h.r,a);c.fillStyle=K;c.fillRect(2,-h.r-4,h.r*1.5+3,h.r*.9+3);c.fillStyle=blink?'#fff':a;c.fillRect(2,-h.r-2,h.r*1.5,h.r*.9-1);disc(c,-1,0,h.r*.45,b);disc(c,-1,0,h.r*.2,'#fff');return}
    shape(c,[[20,0],[-12,13],[-7,0],[-12,-13]],1,K);shape(c,[[16,0],[-9,10],[-5,0],[-9,-10]],1,blink?'#fff':a);shape(c,[[9,0],[-5,4.5],[-3,0],[-5,-4.5]],1,b)};
  return{
    laser(c,h,g,f,x1,y1,x2,y2){const p=seg(x1,y1,x2,y2),w=h.w*f;if(kit){const ga=c.globalAlpha,a=A(g);c.lineCap='butt';for(const[q,al,s]of[[2.6,.12,a],[1.5,.25,a],[1,.95,a],[.6,1,'#ffffff']]){c.globalAlpha=ga*al*f;c.strokeStyle=s;c.lineWidth=w*q;c.stroke(p)}c.globalAlpha=ga*f;c.strokeStyle=B(g);c.lineWidth=w*.2;c.setLineDash([26,26]);c.stroke(p);c.setLineDash([]);c.globalAlpha=ga}else band(c,p,w,A(g),B(g),K,f,34,0,1)},
    bullet(c,h,g){put(c,h.shape==='shard'?o.shard||m:m,h.x,h.y,h.r,kit||o.spin?h.t*5+h.x*.01:0,A(g),B(g),K)},
    orbiter(c,h,g,u,v){put(c,m,u,v,h.r,kit||o.spin?h.t*4:0,A(g),B(g),K)},
    comet(c,h,g){put(c,big,h.x,h.y,h.r,h.t*3,A(g),B(g),K)},
    missile:rocket,
    shockwave(c,h,g,R){for(const[s,e]of h.arcs()){const p=new Path2D();p.arc(h.x,h.y,R,s,e);band(c,p,h.th,A(g),B(g),K,1,30)}},
    wall(c,h,g){const a=A(g),b=B(g);for(const[x,y,w,t]of h.rects()){c.fillStyle=rgba(a,.16);c.fillRect(x-10,y-10,w+20,t+20);c.fillStyle=K;c.fillRect(x-3,y-3,w+6,t+6);c.fillStyle=a;c.fillRect(x,y,w,t);c.fillStyle=b;const v=t>w,L=v?t:w;for(let q=0;q<L;q+=56){const n=Math.min(28,L-q);v?c.fillRect(x+4,y+q,w-8,n):c.fillRect(x+q,y+4,n,t-8)}c.fillStyle='#fff';v?(c.fillRect(x,y,2.5,t),c.fillRect(x+w-2.5,y,2.5,t)):(c.fillRect(x,y,w,2.5),c.fillRect(x,y+t-2.5,w,2.5))}},
    spinner(c,h,g,L){for(let i=0;i<h.arms;i++){const q=h.ang+i*TAU/h.arms;band(c,seg(h.x,h.y,h.x+cos(q)*L,h.y+sin(q)*L),h.w,A(g),B(g),K,1,30)}put(c,big,h.x,h.y,h.hub,h.ang,A(g),B(g),K)},
    blast(c,h,g,f,R){const a=A(g),b=B(g);glow(c,h.x,h.y,h.r*1.8,a,f);c.globalAlpha*=f;disc(c,h.x,h.y,R+3,K);disc(c,h.x,h.y,R,a);c.strokeStyle='#fff';c.lineWidth=4;c.beginPath();c.arc(h.x,h.y,Math.max(1,R-6),0,TAU);c.stroke();c.translate(h.x,h.y);if(kit){c.rotate(.18);const s=R/100;c.fillStyle=K;c.fillRect(-38*s,-54*s,76*s,108*s);c.fillStyle=(h.x|0)%3?'#ffd400':'#e3141c';c.fillRect(-33*s,-49*s,66*s,98*s);c.fillStyle='rgba(255,255,255,.35)';c.fillRect(-33*s,-49*s,18*s,98*s)}else{c.save();/ball/.test(big)?MOTIF[big](c,R*.55,a,b,K):MOTIF[big](c,R*.55,b,a,K);c.restore()}},
    tiles(c,h,g,f,x,y,z,i){const a=A(g);c.globalAlpha*=f;c.fillStyle=K;c.fillRect(x,y,z,z);c.fillStyle=a;c.fillRect(x+3,y+3,z-6,z-6);c.fillStyle=B(g);const q=z/4;for(let u=0;u<4;u++)for(let v=0;v<4;v++)if((u+v)%2)c.fillRect(x+3+u*(q-1.5),y+3+v*(q-1.5),q-1.5,q-1.5);c.strokeStyle='#fff';c.lineWidth=3;c.strokeRect(x+3,y+3,z-6,z-6);c.globalAlpha/=f||1},
    collapse(c,h,g,R){const p=new Path2D();p.arc(h.x,h.y,R+7,0,TAU);band(c,p,14,A(g),B(g),K,1,26)},
    pendulum(c,h,g){const[u,v]=h.tip();band(c,seg(h.x,h.y,u,v),h.w,A(g),B(g),K,1,26);put(c,big,u,v,h.r,h.angle(),A(g),B(g),K)},
    lattice(c,h,g){const p=new Path2D(),a=kit?'#ffffff':A(g);for(const[x,y,u,v]of h.L){p.moveTo(x,y);p.lineTo(u,v)}band(c,p,h.w,a,kit?A(g):B(g),K,1,20)},
    boomerang(c,h,g){const[u,v]=h.at();if(kit){glow(c,u,v,h.r*2.4,A(g),.8);c.translate(u,v);c.rotate(h.t*11);disc(c,0,0,h.r+1,rgba(K,.7));c.strokeStyle='#fff';c.lineWidth=5;c.lineCap='round';c.beginPath();c.moveTo(-6,h.r-2);c.lineTo(-6,-h.r+2);c.stroke();shape(c,[[-4,-18],[18,-9],[-4,2]],1,A(g));shape(c,[[-4,-12],[8,-8],[-4,-3]],1,B(g))}else{glow(c,u,v,h.r*2.4,A(g),.8);c.translate(u,v);c.rotate(h.t*13);c.lineCap=c.lineJoin='round';for(const[w,s]of[[18,K],[13,A(g)],[5,B(g)]]){c.lineWidth=w;c.strokeStyle=s;c.beginPath();c.moveTo(-14,11);c.lineTo(0,-12);c.lineTo(14,11);c.stroke()}}},
    shears(c,h,g){const q=h.half();for(const s of[-1,1])band(c,seg(h.x,h.y,h.x+cos(h.ang+s*q)*h.len,h.y+sin(h.ang+s*q)*h.len),h.w,s>0?A(g):A(g),B(g),K,1,44);put(c,big,h.x,h.y,28,h.t,A(g),B(g),K)},
    fuse(c,h,g){band(c,poly(h.P),h.w,A(g),B(g),K,1,24,-h.t*160);if(h.span()[1]<h.L)put(c,big,h.H[0],h.H[1],h.w*.75,h.t*6,A(g),B(g),K)},
    tide(c,h,g){const a=A(g),b=B(g),lv=h.level();h.path(c,lv);c.fillStyle=mix(a,K,.35);c.globalAlpha*=.72;c.fill();c.globalAlpha/=.72;for(let i=1;i<4;i++){if(lv-i*46<-10)break;h.path(c,lv-i*46);c.strokeStyle=rgba(i%2?b:a,.55);c.lineWidth=14;c.stroke()}h.path(c,lv);c.strokeStyle=K;c.lineWidth=15;c.stroke();c.strokeStyle=a;c.lineWidth=10;c.stroke();c.strokeStyle='#fff';c.lineWidth=3;c.stroke()},
  };
}
