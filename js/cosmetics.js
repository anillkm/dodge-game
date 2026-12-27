import {TAU,glow,rgba} from './draw.js';
const poly=(c,n,r,a=0)=>{c.beginPath();for(let i=0;i<n;i++)c.lineTo(Math.cos(a+i/n*TAU)*r,Math.sin(a+i/n*TAU)*r);c.closePath()};
const dot=(c,r)=>{c.beginPath();c.arc(0,0,r,0,TAU)};
const core=(c,col)=>{c.fillStyle='#fff';dot(c,5);c.fill()};
// how: ['free'] | ['level',n] | ['coins',n] | ['ach',id]
export const SKINS=[
 {id:'spark',name:'Spark',how:['free'],d(c,col){c.fillStyle=col;dot(c,12);c.fill();core(c)}},
 {id:'halo',name:'Halo',how:['level',2],d(c,col,t){c.strokeStyle=col;c.lineWidth=3;dot(c,13);c.stroke();c.fillStyle=col;dot(c,6);c.fill();c.fillStyle='#fff';dot(c,3);c.fill()}},
 {id:'delta',name:'Delta',how:['coins',120],dir:1,d(c,col){c.fillStyle=col;c.beginPath();c.moveTo(16,0);c.lineTo(-11,12);c.lineTo(-5,0);c.lineTo(-11,-12);c.closePath();c.fill();c.fillStyle='#fff';dot(c,4);c.fill()}},
 {id:'tumbler',name:'Tumbler',how:['level',5],d(c,col,t){c.rotate(t*2);c.fillStyle=col;c.fillRect(-10,-10,20,20);c.fillStyle='#fff';c.fillRect(-4,-4,8,8)}},
 {id:'blossom',name:'Blossom',how:['coins',250],d(c,col,t){c.fillStyle=col;for(let i=0;i<5;i++){const a=t*.9+i/5*TAU;c.beginPath();c.arc(Math.cos(a)*8,Math.sin(a)*8,6.5,0,TAU);c.fill()}core(c)}},
 {id:'atom',name:'Atom',how:['level',8],d(c,col,t){c.strokeStyle=col;c.lineWidth=2;for(let i=0;i<3;i++){c.save();c.rotate(i*Math.PI/3+t*.5);c.beginPath();c.ellipse(0,0,16,6,0,0,TAU);c.stroke();c.fillStyle='#fff';const a=t*4+i*2;c.beginPath();c.arc(Math.cos(a)*16,Math.sin(a)*6,2.4,0,TAU);c.fill();c.restore()}core(c)}},
 {id:'blink',name:'Blink',how:['coins',400],dir:1,d(c,col,t){c.fillStyle='#fff';dot(c,13);c.fill();c.fillStyle=col;c.beginPath();c.arc(4,0,7,0,TAU);c.fill();c.fillStyle='#0b0d1f';c.beginPath();c.arc(6,0,3.4,0,TAU);c.fill();if(t%3.4<.13){c.fillStyle=col;c.fillRect(-13,-13,26,26)}}},
 {id:'comet',name:'Falling Star',how:['ach','perfect500'],d(c,col,t){c.rotate(t);c.fillStyle=col;c.beginPath();for(let i=0;i<10;i++){const r=i%2?6:15,a=i/10*TAU;c.lineTo(Math.cos(a)*r,Math.sin(a)*r)}c.closePath();c.fill();core(c)}},
 {id:'gear',name:'Forge Gear',how:['ach','bossForge'],d(c,col,t){c.rotate(t*1.5);c.fillStyle=col;for(let i=0;i<8;i++){c.save();c.rotate(i/8*TAU);c.fillRect(9,-3,6,6);c.restore()}dot(c,11);c.fill();c.fillStyle='#0b0d1f';dot(c,6);c.fill();c.fillStyle='#fff';dot(c,3);c.fill()}},
 {id:'flake',name:'Black Ice',how:['ach','bossWarden'],d(c,col,t){c.rotate(t*.6);c.strokeStyle=col;c.lineWidth=2.6;for(let i=0;i<6;i++){c.save();c.rotate(i/6*TAU);c.beginPath();c.moveTo(0,0);c.lineTo(15,0);c.moveTo(9,0);c.lineTo(13,4);c.moveTo(9,0);c.lineTo(13,-4);c.stroke();c.restore()}core(c)}},
 {id:'ghost',name:'Leftover',how:['ach','echo250'],d(c,col,t){c.fillStyle=col;c.beginPath();c.arc(0,-2,12,Math.PI,0);for(let i=0;i<=6;i++)c.lineTo(12-i*4,10+(i%2?-4:2)+Math.sin(t*6+i)*1.2);c.closePath();c.fill();c.fillStyle='#0b0d1f';for(const x of[-4,4]){c.beginPath();c.arc(x,-3,2.4,0,TAU);c.fill()}}},
 {id:'cube',name:'Tesseract',how:['level',14],d(c,col,t){c.strokeStyle=col;c.lineWidth=2;const a=t*.8,p=[];for(const q of[14,7]){for(let i=0;i<4;i++)p.push([Math.cos(a*(q>8?1:-1)+i*TAU/4)*q,Math.sin(a*(q>8?1:-1)+i*TAU/4)*q])}c.beginPath();for(let i=0;i<4;i++){c.moveTo(...p[i]);c.lineTo(...p[(i+1)%4]);c.moveTo(...p[i+4]);c.lineTo(...p[4+(i+1)%4]);c.moveTo(...p[i]);c.lineTo(...p[i+4])}c.stroke();c.fillStyle='#fff';dot(c,3);c.fill()}},
 {id:'eclipse',name:'Eclipse',how:['coins',900],d(c,col,t){for(let i=0;i<12;i++){c.save();c.rotate(i/12*TAU+t*.3);c.fillStyle=col;c.fillRect(12,-1,3+3*Math.sin(t*5+i*2),2);c.restore()}c.fillStyle='#07060d';dot(c,11);c.fill();c.strokeStyle='#fff';c.lineWidth=2;c.stroke()}},
 {id:'crown',name:'Hairline Crown',how:['ach','hairline10'],d(c,col,t){c.fillStyle=col;dot(c,11);c.fill();c.fillStyle='#fff';c.beginPath();c.moveTo(-9,-10);c.lineTo(-9,-19);c.lineTo(-4,-14);c.lineTo(0,-21);c.lineTo(4,-14);c.lineTo(9,-19);c.lineTo(9,-10);c.closePath();c.fill();core(c)}},
];
const pts=(c,h,n,f)=>{for(let i=0;i<n;i++){const p=h(i/n);if(p)f(p[0],p[1],1-i/n,i)}};
// h(q) returns the position q (0..1) of the way back along the trail.
export const TRAILS=[
 {id:'line',name:'Ribbon',how:['free'],d(c,h,col){for(let i=0;i<14;i++){const a=h(i/14),b=h((i+1)/14);if(!a||!b)break;c.globalAlpha=(1-i/14)*.7;c.strokeStyle=col;c.lineWidth=11*(1-i/14);c.beginPath();c.moveTo(...a);c.lineTo(...b);c.stroke()}}},
 {id:'none',name:'None',how:['free'],d(){}},
 {id:'dots',name:'Breadcrumbs',how:['level',3],d(c,h,col){c.fillStyle=col;pts(c,h,9,(x,y,f)=>{c.globalAlpha=f*.8;c.beginPath();c.arc(x,y,5*f,0,TAU);c.fill()})}},
 {id:'rings',name:'Ripples',how:['coins',100],d(c,h,col){c.strokeStyle=col;c.lineWidth=2;pts(c,h,7,(x,y,f)=>{c.globalAlpha=f*.7;c.beginPath();c.arc(x,y,4+14*(1-f),0,TAU);c.stroke()})}},
 {id:'squares',name:'Pixels',how:['level',6],d(c,h,col){c.fillStyle=col;pts(c,h,10,(x,y,f,i)=>{c.globalAlpha=f*.75;const s=9*f;c.fillRect(Math.round(x/6)*6-s/2,Math.round(y/6)*6-s/2,s,s)})}},
 {id:'twin',name:'Twin Lanes',how:['coins',220],d(c,h,col){c.strokeStyle=col;c.lineWidth=2.5;for(const s of[-6,6]){c.beginPath();let ok=0;for(let i=0;i<14;i++){const a=h(i/14),b=h((i+1)/14);if(!a||!b)break;const d=Math.hypot(b[0]-a[0],b[1]-a[1])||1;const x=a[0]-(b[1]-a[1])/d*s,y=a[1]+(b[0]-a[0])/d*s;ok?c.lineTo(x,y):c.moveTo(x,y);ok=1}c.globalAlpha=.6;c.stroke()}}},
 {id:'embers',name:'Embers',how:['ach','world2'],d(c,h,col,t){c.fillStyle='#ffb04d';pts(c,h,14,(x,y,f,i)=>{c.globalAlpha=f*.9;c.beginPath();c.arc(x+Math.sin(t*9+i*2)*6*(1-f),y-14*(1-f)+Math.cos(t*7+i)*3,3.6*f,0,TAU);c.fill()})}},
 {id:'zap',name:'Live Wire',how:['level',10],d(c,h,col,t){c.strokeStyle=col;c.lineWidth=2.5;c.beginPath();let k=0;pts(c,h,14,(x,y,f,i)=>{const j=Math.sin(t*50+i*7)*8*(1-f*.6);k++?c.lineTo(x+j,y-j):c.moveTo(x,y)});c.globalAlpha=.8;c.stroke()}},
 {id:'spectrum',name:'Spectrum',how:['coins',600],d(c,h,col,t){for(let i=0;i<16;i++){const a=h(i/16),b=h((i+1)/16);if(!a||!b)break;c.globalAlpha=(1-i/16)*.8;c.strokeStyle=`hsl(${(t*160+i*20)%360} 95% 65%)`;c.lineWidth=10*(1-i/16);c.beginPath();c.moveTo(...a);c.lineTo(...b);c.stroke()}}},
 {id:'afterimage',name:'Afterimages',how:['ach','phase100'],d(c,h,col,t,skin){pts(c,h,5,(x,y,f,i)=>{if(!i)return;c.save();c.translate(x,y);c.globalAlpha=f*.4;skin(c);c.restore()})}},
 {id:'stitch',name:'Stitches',how:['level',18],d(c,h,col){c.strokeStyle=col;c.lineWidth=4;c.lineCap='round';for(let i=0;i<12;i+=2){const a=h(i/12),b=h((i+1)/12);if(!a||!b)break;c.globalAlpha=1-i/12;c.beginPath();c.moveTo(...a);c.lineTo(...b);c.stroke()}}},
];
// Death effects: f runs 0 -> 1, drawn around the origin.
export const BURSTS=[
 {id:'shatter',name:'Shatter',how:['free'],d(c,f,col){c.fillStyle=col;for(let i=0;i<18;i++){const a=i*2.4,r=150*f*(.4+(i%5)/5);c.save();c.translate(Math.cos(a)*r,Math.sin(a)*r);c.rotate(a+f*6);c.globalAlpha=1-f;c.fillRect(-5,-5,10,10);c.restore()}}},
 {id:'nova',name:'Nova',how:['level',4],d(c,f,col){c.globalAlpha=1-f;glow(c,0,0,260*f+20,col,1);c.strokeStyle='#fff';c.lineWidth=12*(1-f)+1;dot(c,200*f);c.stroke()}},
 {id:'implode',name:'Implode',how:['coins',150],d(c,f,col){c.strokeStyle=col;for(let i=0;i<4;i++){const q=(f*1.4-i*.12);if(q<0||q>1)continue;c.globalAlpha=q;c.lineWidth=4;dot(c,170*(1-q));c.stroke()}if(f>.8){c.globalAlpha=(1-f)*5;glow(c,0,0,90,col,1)}}},
 {id:'petals',name:'Petals',how:['level',7],d(c,f,col){c.fillStyle=col;for(let i=0;i<12;i++){c.save();c.rotate(i/12*TAU+f*2);c.globalAlpha=1-f;c.beginPath();c.ellipse(40+110*f,0,20*(1-f*.4),7,0,0,TAU);c.fill();c.restore()}}},
 {id:'glitch',name:'Signal Lost',how:['coins',320],d(c,f,col){for(let i=0;i<14;i++){const w=120*Math.abs(Math.sin(i*7.3+Math.floor(f*14)));c.globalAlpha=(1-f)*.9;c.fillStyle=i%3?col:'#fff';c.fillRect(-w/2+Math.sin(i*3+Math.floor(f*18)*2)*50,-70+i*10,w,5)}}},
 {id:'fireworks',name:'Fireworks',how:['level',12],d(c,f,col){for(let k=0;k<4;k++){const q=f*1.6-k*.2;if(q<0||q>1)continue;const x=[0,-70,65,10][k],y=[0,-40,-55,60][k];for(let i=0;i<12;i++){const a=i/12*TAU;c.globalAlpha=1-q;c.fillStyle=k%2?'#fff':col;c.beginPath();c.arc(x+Math.cos(a)*70*q,y+Math.sin(a)*70*q+30*q*q,4*(1-q)+1,0,TAU);c.fill()}}}},
 {id:'spiralout',name:'Unwind',how:['coins',500],d(c,f,col){c.strokeStyle=col;c.lineWidth=5*(1-f)+1;c.globalAlpha=1-f;for(let k=0;k<3;k++){c.beginPath();for(let i=0;i<30;i++){const a=i*.22+k*TAU/3+f*5,r=i*7*f;c.lineTo(Math.cos(a)*r,Math.sin(a)*r)}c.stroke()}}},
 {id:'echoes',name:'Echo Chamber',how:['ach','bossMirror'],d(c,f,col){c.lineWidth=3;for(let i=0;i<7;i++){c.globalAlpha=(1-f)*(1-i/8);c.strokeStyle=i%2?'#b18cff':col;c.save();c.translate(Math.sin(i)*30*f,-i*20*f);dot(c,12+i*16*f);c.stroke();c.restore()}}},
 {id:'singularity',name:'Swallowed',how:['ach','bossAbyss'],d(c,f,col){c.save();c.rotate(f*8);c.scale(1,.45+.5*f);c.strokeStyle=col;for(let i=1;i<6;i++){c.globalAlpha=(1-f);c.lineWidth=6-i;dot(c,i*34*(1-f));c.stroke()}c.restore();c.globalAlpha=1-f;c.fillStyle='#000';dot(c,34*(1-f));c.fill();c.strokeStyle='#fff';c.lineWidth=2;c.stroke()}},
];
export const COLORS=[
 {id:'sun',name:'Sun',hex:'#ffe14d',how:['free']},{id:'sky',name:'Sky',hex:'#5ce1ff',how:['free']},{id:'white',name:'Paper',hex:'#f4f0ff',how:['free']},
 {id:'mint',name:'Mint',hex:'#5cf2b8',how:['level',2]},{id:'lime',name:'Lime',hex:'#c6ff4d',how:['level',4]},{id:'violet',name:'Violet',hex:'#a98bff',how:['level',6]},
 {id:'tang',name:'Tangerine',hex:'#ff9a4d',how:['coins',80]},{id:'bubble',name:'Bubblegum',hex:'#ff9ae8',how:['coins',80]},{id:'azure',name:'Azure',hex:'#6b9bff',how:['level',9]},{id:'ice',name:'Ice',hex:'#c9f6ff',how:['level',11]},
];
export const COSMETICS={skin:SKINS,trail:TRAILS,burst:BURSTS,color:COLORS};
export const find=(k,id)=>COSMETICS[k].find(x=>x.id===id)||COSMETICS[k][0];
export function drawSkin(c,id,x,y,color,t,ang=0,scale=1){
  const s=find('skin',id);c.save();c.translate(x,y);c.scale(scale,scale);glow(c,0,0,38,color,.8);if(s.dir)c.rotate(ang);s.d(c,color,t);c.restore();
}
