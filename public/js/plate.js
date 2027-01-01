// A player's name with the title they wear. The Chosen stands in flames: gold letters, fire rising behind them and a few sparks.
import {TITLES,MAKER,RARE} from './titles.js';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const W=224,N=32,TAU=Math.PI*2; // one tile, side by side as often as the name is long; N pictures, one below the other
// The Chosen burns orange. The maker's fire is half as tall again: violet at the edge, white gold at the heart, with many more sparks.
export const FIRE={W,H:84,N,ramp:[[0,120,8,6,0],[.16,176,28,8,150],[.42,232,84,12,215],[.72,255,142,30,235],[1,255,196,84,245]]};
export const NOVA={W,H:132,N,n:26,ramp:[[0,70,10,150,0],[.14,104,28,214,170],[.38,206,54,232,225],[.68,255,150,70,240],[1,255,226,130,250]]};
let lit=false,shone=false;
// The fire is drawn once, on the first name that needs it: tongues that sway and stretch in whole turns, so tile and loop are seamless.
export function fire({H,ramp,n=9}=FIRE){
  let r=11;const rnd=()=>(r=(r*16807)%2147483647)/2147483647,d=new Uint8ClampedArray(W*H*N*4),v=new Float32Array(W*H);
  const tongue=(n,h0,h1,w)=>Array.from({length:n},(_,i)=>({x:(i+.2+rnd()*.6)*W/n,h:h0+rnd()*(h1-h0),w:w*(.8+rnd()*.5),a:rnd(),b:rnd(),k:1+(rnd()*2|0),s:4+rnd()*6})),L=[...tongue(9,.55,.98,17),...tongue(13,.35,.62,12)];
  const sparks=Array.from({length:n},()=>({x:rnd()*W,t:rnd(),s:5+rnd()*9}));
  for(let f=0;f<N;f++){v.fill(0);const q=f/N;
    for(const o of L){const hh=H*o.h*(.8+.2*Math.sin(TAU*(q*o.k+o.a)));for(let u=0;u<hh;u++){const k=u/hh,y=H-1-u,w=o.w*Math.pow(1-k,.8)*(.75+.6*Math.sin(Math.min(1,k*1.6)*Math.PI)),cx=o.x+Math.sin(TAU*(o.b+q-u/H*.9))*o.s*k+Math.sin(TAU*(o.a+q*2-u/H*1.7))*2.5*k,foot=Math.min(1,u/16);
      for(let x=Math.ceil(cx-w);x<=cx+w;x++){const e=1-Math.abs(x-cx)/w,z=Math.min(1,e*1.5)*(1-k*.62)*foot,p=y*W+((x%W)+W)%W;v[p]=v[p]+z-v[p]*z*.75}}}
    for(let p=0;p<W*H;p++){const m=Math.min(1,v[p]*.86);if(!m)continue;let i=0;while(i<ramp.length-2&&m>ramp[i+1][0])i++;const a=ramp[i],b=ramp[i+1],k=(m-a[0])/(b[0]-a[0]),g=f*W*H+p<<2;for(let c=0;c<4;c++)d[g+c]=a[c+1]+(b[c+1]-a[c+1])*k}
    for(const s of sparks){const k=(s.t+q)%1,cx=s.x+Math.sin(k*TAU)*s.s,cy=(H-22)*(1-k)+3,al=Math.sin(k*Math.PI);for(let y=-3;y<4;y++)for(let x=-3;x<4;x++){const e=al*Math.max(0,1-Math.hypot(x,y)/2.8)*255,X=((Math.round(cx)+x)%W+W)%W,Y=Math.round(cy)+y;if(Y<0||Y>=H)continue;const g=(f*H+Y)*W+X<<2;if(e>d[g+3]*.5){d[g]=255;d[g+1]=214;d[g+2]=120;d[g+3]=Math.max(d[g+3],e)}}}}
  return d}
function light(K=FIRE,v='--fire'){
  const{H}=K;try{const c=document.createElement('canvas');c.width=W;c.height=H*N;c.getContext('2d').putImageData(new ImageData(fire(K),W,H*N),0,0);document.documentElement.style.setProperty(v,`url(${c.toDataURL()})`)}catch(e){} // without it the letters still are gold
}
const once=()=>{if(!lit){lit=true;light()}},shine=()=>{if(!shone){shone=true;light(NOVA,'--nova')}};
// The maker's name shines wherever it is written, also where no title stands. The server says which name that is.
let mk='';try{mk=localStorage.getItem('echoskim.maker')||''}catch(e){}
export function setMaker(n){n=typeof n==='string'?n:'';if(n===mk)return;mk=n;try{n?localStorage.setItem('echoskim.maker',n):localStorage.removeItem('echoskim.maker')}catch(e){}}
export const isMaker=n=>!!mk&&n===mk;
const star=name=>{shine();return`<span class="pn maker"><span data-raw>${esc(name)}</span></span>`};
export const who=name=>isMaker(name)?`<span class="plate mini">${star(name)}</span>`:`<span data-raw>${esc(name)}</span>`;
export function plate(name,title,after=''){
  if(title===MAKER)setMaker(name);const t=Object.hasOwn(TITLES,title||'')?TITLES[title]:'',c=title==='chosen',m=title===MAKER||isMaker(name),r=t&&!m&&RARE.includes(title)?' rare t-'+title:'';if(c&&!m)once();
  return`<span class="plate">${m?star(name):`<span class="pn${c?' lit':r}"><span data-raw>${esc(name)}</span></span>`}${after}${t?` <em class="pt${m?' pmk':c?' plit':r}">${t}</em>`:''}</span>`}
// A name inside the arena, under every hazard.
export function label(c,name,x,y,px,font,plain){
  if(!isMaker(name)){c.fillText(name,x,y);return}
  px*=1.45;c.globalAlpha=Math.max(c.globalAlpha,.85);c.font=`900 ${px}px ${font}`;const w=c.measureText(name).width/2,q=plain?.5:(performance.now()/2600)%1,g=c.createLinearGradient(x-w,0,x+w,0);
  for(let i=0;i<=6;i++)g.addColorStop(i/6,['#ffd04a','#fffbe8','#c9a2ff'][Math.floor((i/6+1-q)*3)%3]);
  c.lineJoin='round';c.lineWidth=px*.28;c.strokeStyle='#1c0638';if(!plain){c.shadowColor='#b04dff';c.shadowBlur=px*.9}c.strokeText(name,x,y);c.shadowBlur=0;c.fillStyle=g;c.fillText(name,x,y)}
