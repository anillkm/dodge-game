// The numbers of "The Bond", shared by the page, the room and the referee. Nothing here needs a browser.
// Two players, one elastic bond, one core in the middle. Ticks are 1/120 s from the start of the round.
const S=800;
export const BOND='bond',LIVES=3;
export const REST=270,PULL=150;              // up to REST apart nothing pulls. Beyond it the pull grows softly, and it always stays under half the walking speed
export const LAG=30,HANG=36,CORE=10;         // the core follows the middle a quarter of a second late, so both screens can show the same one in spite of the line between them. HANG: with the softening
export const START=300,SAFE=300;             // nobody is hurt in the first 2.5 seconds, and after a hit nothing touches the core for as long
export const HELP=600,REACH=72,LIFT=36;      // a fallen player waits 5 seconds. The partner has to be this near for three tenths of a second
export const UP=264,REST2=150;               // nothing hurts whoever was lifted for 2.2 seconds. The core wakes up again after 1.25
export const QUIET=180,BACK=1e4;             // no word from a player for a second and a half: the bond hangs loose and nobody can be hurt. After ten seconds the round ends where it broke
export const LONGEST=120*60*30;              // half an hour. The referee plays no longer rounds
export const MARK=110;                       // shots come from marked places. Nobody can stay this close to one, and the page shows how close that is
export const pull=d=>{const x=Math.max(0,Math.min(1,(d-REST)/220));return PULL*x*x*(3-2*x)};
// The waves follow the clock alone, so the room knows them too. A wave, then a breath.
const LULL=138,lenOf=w=>Math.round(120*(16+Math.min(8,w*.6)));
export function waveAt(t){let w=1,a=0;for(;;w++){const n=lenOf(w);if(t<a+n)return{w,rest:false,from:a,to:a+n};a+=n;if(t<a+LULL)return{w,rest:true,from:a,to:a+LULL};a+=LULL}}
export const hardOf=w=>({k:Math.min(7,.3+(w-1)*.38),warn:Math.max(1.2,1.6-(w-1)*.035),spd:Math.min(1.2,1+Math.max(0,w-6)*.02)});
export const verdict=won=>({core:'The core broke',both:'You both fell',time:'Nobody could help in time',left:'The bond broke',long:'Nobody ever lasted longer'})[won]||'The round is over';
// ---- what the room has said, for the referee ----
// log: [{i, k: crack|fall|up|slack|tight, tick, slot, at}]. Was the core asleep, or the whole round, at tick t? slop: the line between them.
export function asleep(log,t,slop=300){
  if(t<START)return true;let fall=null,slack=null;
  for(const e of log){if(e.k==='crack'&&t>=e.tick-slop&&t<=e.tick+SAFE+slop)return true;
    if(e.k==='fall')fall??=Math.min(e.at,e.tick);else if(e.k==='up'){if(fall!==null&&t>=fall-slop&&t<=e.tick+REST2+slop)return true;fall=null}
    if(e.k==='slack')slack??=e.tick;else if(e.k==='tight'){if(slack!==null&&t>=slack-slop&&t<=e.tick+REST2+slop)return true;slack=null}}
  return fall!==null&&t>=fall-slop||slack!==null&&t>=slack-slop}
// ---- is there a way out for two? ----
// The attacks of this mode depend on the seed alone, so both screens and the server see the same ones. They cannot know where the two stand, so the question is a harder one than in
// reach.js: an attack comes in only if it leaves a way out to EVERY pair that had one, wherever the two are, with the core hanging behind them.
// The search goes in steps of BEAT ticks, and attacks come in on exactly these ticks, so what it promises holds from one attack to the next.
// A pair is a middle on a grid of 40 and half the way between the two. Each step both walk the same way, or one this way and one that way. Rows of the grid are bits, so all pairs are followed at once.
export const beat=world=>world.ice?20:world.well?18:15;
const C=40,N=S/C,FULL=(1<<N)-1,R=CORE+3,U=[],HALF=4;
for(let y=-HALF;y<=HALF;y++)for(let x=-HALF;x<=HALF;x++)if(x*x+y*y<=HALF*HALF&&(x||y))U.push([x,y]); // from 80 to 320 apart
const at=new Map(U.map(([x,y],i)=>[x+','+y,i])),NEXT=U.map(([x,y])=>[[1,0],[-1,0],[0,1],[0,-1]].map(([a,b])=>at.get((x+a)+','+(y+b))).filter(i=>i!==undefined)),M=U.length;
const sh=(v,n)=>n>=0?v>>n:(v<<-n)&FULL,shot=h=>h.kind==='bullet'&&h.vx!==undefined;
// The cells nothing touches a seconds from now, one number for a row.
// h: half a step of the search. What sweeps or flies fast is looked at in between as well.
function free(list,a,out,o,h2=0,m=5){
  for(let j=0;j<N;j++)out[o+j]=FULL;const slow=[];
  const disc=(x,y,q)=>{const x0=Math.max(0,Math.ceil((x-q)/C-.5)),x1=Math.min(N-1,Math.floor((x+q)/C-.5)),y0=Math.max(0,Math.ceil((y-q)/C-.5)),y1=Math.min(N-1,Math.floor((y+q)/C-.5));for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){const dx=(i+.5)*C-x,dy=(j+.5)*C-y;if(dx*dx+dy*dy<q*q)out[o+j]&=~(1<<i)}};
  for(const h of list)if(shot(h))disc(h.x+h.vx*a,h.y+h.vy*a,h.r+R+m);else for(const b of!h2?[a]:h.disc?[a,a+h2/4,a+h2/2,a+h2*.75]:[a,a+h2/2])if(h.dist(400,400,b)!==Infinity){if(h.disc){const[x,y]=h.disc(b);disc(x,y,h.r+R+m-1)}else slow.push([h,b])}
  for(const[h,b]of slow)for(let j=0;j<N;j++){let v=out[o+j];if(!v)continue;const y=(j+.5)*C;for(let i=0;i<N;i++)if(v>>i&1&&h.dist((i+.5)*C,y,b)<R+m)v&=~(1<<i);out[o+j]=v}}
// How long something can still hurt. The search looks at least as far as the last of it, so no way out ends in a dead end later.
const span=h=>shot(h)?Math.min(h.vx>0?(S+20-h.x)/h.vx:h.vx<0?(-20-h.x)/h.vx:99,h.vy>0?(S+20-h.y)/h.vy:h.vy<0?(-20-h.y)/h.vy:99):(h.warn||0)-h.t+(h.active??(h.kind==='wall'?Math.min(4.2,840/h.v):h.kind==='shockwave'?Math.min(5.2,1060/h.v):h.life??h.time??(h.rise?h.rise+h.hold+h.fall:h.close?h.close+h.hold:h.shrink?h.shrink+h.hold:3)))+.1;
// Every pair that gets through, going back from the end. F: free cells of each half step, K: steps, L: how many half steps the core is behind.
function alive(F,K,L){
  let V=null;const g=new Int32Array(M*N),y=new Int32Array(M*N),z=new Int32Array(M*N);
  for(let k=K-1;k>=0;k--){
    const a=2*k*N,b=a+N,e=b+N,c=(2*k+L)*N,d=c+N,f=d+N;
    for(let u=0;u<M;u++){const[ux,uy]=U[u];for(let j=0;j<N;j++){const p=j+uy,q=j-uy,i=u*N+j;if(p<0||q<0||p>=N||q>=N){g[i]=z[i]=0;continue}g[i]=sh(F[a+p]&F[b+p],ux)&sh(F[a+q]&F[b+q],-ux)&F[c+j]&F[d+j];z[i]=g[i]&sh(F[e+p],ux)&sh(F[e+q],-ux)&F[f+j]}}
    if(!V){V=g.slice();continue}
    // Both the place somebody leaves and the one they go to have to stay free for the whole step.
    for(let i=0;i<y.length;i++)y[i]=g[i]&V[i];
    for(let u=0;u<M;u++)for(let j=0;j<N;j++){const i=u*N+j,w=z[i];let r=y[i];if(w){let v=y[i]>>1|(y[i]<<1&FULL)|(j?y[i-1]:0)|(j<N-1?y[i+1]:0);for(const n of NEXT[u])v|=y[n*N+j];r|=w&v}V[i]=r}}
  // Where the core goes in the first moments was decided before. Nothing new can be there so early: an attack warns for longer than that, and shots leave from marks the core keeps away from too.
  return V}
// A marked place is dangerous from just before the shots leave it. Nobody who can read the marks is there then.
export class Zone{constructor(h){this.kind='mark';this.x=h.x;this.y=h.y;this.r=MARK-R;this.t=h.t||0;this.warn=h.warn-.15;this.active=(h.hold||0)+.5}
  live(a){const t=this.t+a;return t>=this.warn&&t<this.warn+this.active}disc(){return[this.x,this.y]}dist(x,y,a=0){return this.live(a)?Math.hypot(x-this.x,y-this.y)-this.r:Infinity}}
const frame=(T,speed)=>{const H=C/speed/2,K=Math.max(1,Math.ceil(T/H/2)),L=Math.round(HANG/120/H);return{H,K,L,n:2*K+L+1}};
// One question: may `extra` come in `ticks` from now? The work is spread over the steps until then, so no picture waits for it. Every step does a fixed share, so a replay gets the same answer.
export class Ask{
  constructor(list,extra,ticks){let T=0;for(const h of list)T=Math.max(T,span(h));for(const h of extra)T=Math.max(T,span(h));Object.assign(this,frame(Math.min(9,T),C*120/ticks));this.ticks=ticks;this.list=list;this.extra=extra;this.A=new Int32Array(this.n*N);this.B=new Int32Array(this.n*N);this.s=0}
  // e: how many of the steps have passed.
  run(e){const to=Math.ceil(this.n*e/(this.ticks-1)),l=this.list.filter(h=>!h.dead),q=(this.ticks-e)/120;for(;this.s<Math.min(this.n,to);this.s++){const a=this.s*this.H,o=this.s*N;free(l,q+a,this.A,o,this.H);free(this.extra,a,this.B,o,this.H);for(let j=0;j<N;j++)this.B[o+j]&=this.A[o+j]}}
  get ok(){const a=alive(this.A,this.K,this.L),b=alive(this.B,this.K,this.L);for(let i=0;i<a.length;i++)if(a[i]&~b[i])return false;return true}}
// For the test, with a little less distance than an attack has to leave when it comes in (a turning arm is foreseen to a few units, not to the last digit): every pair that can get through the next T seconds, and who stands where.
export function open(list,T,ticks){const speed=C*120/ticks;const{H,K,L,n}=frame(T,speed),F=new Int32Array(n*N);for(let s=0;s<n;s++)free(list,s*H,F,s*N,H,2);const V=alive(F,K,L);return{U,NEXT,V,has:(u,x,y)=>y>=0&&y<N&&x>=0&&x<N&&!!(V[u*N+y]>>x&1)}}
