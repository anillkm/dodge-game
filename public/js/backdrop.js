import {S} from './hazards.js';
import {TAU,rgba,glow} from './draw.js';
// Each world has its own moving scene, kept darker than any hazard so danger always reads first.
let lx=0,ly=0;
export function backdrop(c,g,t,beat=0){
  const p=g.pal,th=p.theme;if(th&&th.scene){c.globalAlpha=1;c.fillStyle=p.bg;c.fillRect(0,0,S,S);const q=c.createRadialGradient(400,400,30,400,400,600);q.addColorStop(0,rgba(p.bg2,.75+.2*beat));q.addColorStop(1,rgba(p.bg2,.05));c.fillStyle=q;c.fillRect(0,0,S,S);c.save();th.scene(c,g,t,beat);c.restore();c.globalAlpha=1;return}
  const id=g.world.id,m=(g.mult-1)/9;lx+=((g.player.x-400)*-.05-lx)*.08;ly+=((g.player.y-400)*-.05-ly)*.08;
  c.globalAlpha=1;c.fillStyle=p.bg;c.fillRect(0,0,S,S);
  const gr=c.createRadialGradient(400+lx,400+ly,30,400+lx,400+ly,600);gr.addColorStop(0,rgba(p.bg2,Math.min(1,.72+.16*m+.22*beat)));gr.addColorStop(1,rgba(p.bg2,.08));c.fillStyle=gr;c.fillRect(0,0,S,S);
  // depth dust, moves against the player
  c.fillStyle=p.accent;for(let i=0;i<46;i++){const z=1+i%3,x=((i*173.7+lx*z*1.6)%S+S)%S,y=((i*287.1+ly*z*1.6+t*4*z)%S+S)%S;c.globalAlpha=.10+.09*z;c.fillRect(x,y,z,z)}
  c.save();c.translate(lx,ly);c.strokeStyle=p.accent;c.lineWidth=2;
  if(id==='driftline'){
    c.globalAlpha=.13;c.beginPath();for(let i=-1;i<=10;i++){const y=400+Math.pow(i/10,2)*420,o=((t*.12)%1);const q=400+Math.pow((i+o)/10,2)*440;if(q>400){c.moveTo(-60,q);c.lineTo(860,q)}}for(let i=-9;i<=9;i++){c.moveTo(400+i*22,400);c.lineTo(400+i*150,860)}c.stroke();
    c.globalAlpha=.10+.06*m;c.fillStyle=p.accent;c.beginPath();c.arc(400,398,150,Math.PI,0);c.fill();c.fillStyle=p.bg;c.globalAlpha=1;for(let i=0;i<5;i++)c.fillRect(230,300+i*22,340,3+i*1.6);
    for(let i=0;i<14;i++){const z=1+i%3,y=(i*97.3)%370,l=40+z*46,x=S+l-((t*46*z+i*211)%(S+l*2));c.globalAlpha=.07*z;c.beginPath();c.moveTo(x,y);c.lineTo(x+l,y);c.stroke()}
  }else if(id==='cinder'){
    for(let k=0;k<4;k++){c.globalAlpha=.10+.045*k;c.fillStyle=k%2?p.bg2:p.accent;c.beginPath();c.moveTo(-60,900);for(let x=-60;x<=860;x+=46)c.lineTo(x,690+k*46-Math.abs(Math.sin(x*.009+k*2.1))*70+Math.sin(t*.7+x*.01+k)*9);c.lineTo(860,900);c.closePath();c.fill()}
    c.globalAlpha=.12;for(let i=0;i<3;i++){c.beginPath();const a=t*(i%2?-.12:.1);for(let j=0;j<=48;j++){const r=(120+i*82)+(j%4<2?14:0),q=a+j/48*TAU;c.lineTo(400+Math.cos(q)*r,360+Math.sin(q)*r)}c.stroke()}
    c.fillStyle=p.accent;for(let i=0;i<30;i++){const y=860-((t*(30+i%5*16)+i*83)%900),x=(i*137+Math.sin(t+i)*22)%S;c.globalAlpha=.4*Math.min(1,y/500);c.fillRect(x,y,3+i%2*2,3+i%2*2)}
  }else if(id==='glasswater'){
    for(let k=0;k<5;k++){c.globalAlpha=.05+.02*k;c.fillStyle=p.accent;c.beginPath();c.moveTo(-60,-60);for(let y=-60;y<=860;y+=40)c.lineTo(60+k*165+Math.sin(y*.008+t*.4+k)*46,y);for(let y=860;y>=-60;y-=40)c.lineTo(130+k*165+Math.sin(y*.008+t*.4+k)*46+Math.sin(y*.013+t*.6)*18,y);c.closePath();c.fill()}
    for(let i=0;i<6;i++){const q=(t*.11+i*.17)%1,x=130+i*137%560,y=110+i*251%600;for(const o of[0,22]){c.globalAlpha=(1-q)*.3;c.beginPath();c.ellipse(x,y,220*q+o,(220*q+o)*.5,-.25,0,TAU);c.stroke()}}
  }else if(id==='undertow'){
    const w=g.well||{x:400,y:400};for(let k=0;k<9;k++){c.globalAlpha=k%3?.10:.2;c.lineWidth=k%3?1.5:4;c.beginPath();for(let i=1;i<40;i++){const a=i*.15+k*TAU/9-t*.4,r=i*17;c.lineTo(w.x+Math.cos(a)*r,w.y+Math.sin(a)*r)}c.stroke()}
    c.globalAlpha=.9;const h=c.createRadialGradient(w.x,w.y,6,w.x,w.y,120);h.addColorStop(0,p.bg);h.addColorStop(1,rgba(p.bg,0));c.fillStyle=h;c.fillRect(w.x-120,w.y-120,240,240);
  }else{
    for(let i=0;i<9;i++){const q=((i+t*.2)%9)/9,s=860*q*q*1.15+16,a=Math.sin(t*.14)*.35*(1-q);c.save();c.translate(400,400);c.rotate(a);c.globalAlpha=q*.3;c.lineWidth=1+3*q;c.strokeRect(-s/2,-s/2,s,s);c.restore()}
    c.globalAlpha=.10;for(const s of[-1,1])for(let i=0;i<3;i++){c.beginPath();c.arc(400+s*(210+i*26*Math.sin(t*.5)),400,56+i*9,0,TAU);c.stroke()}
  }
  c.restore();c.globalAlpha=1;
}
// Mythic themes fill the screen around the arena too.
export function outer(c,g,t,beat=0){const th=g.pal.theme;if(th&&th.outer){c.save();th.outer(c,g,t,beat);c.restore();c.globalAlpha=1}}
export function frame(c,g,t,beat=0){
  if(g.pal.theme&&g.pal.theme.trim){c.save();g.pal.theme.trim(c,g,t,beat);c.restore();c.globalAlpha=1}
  const p=g.pal,th=p.theme,m=(g.mult-1)/9,b=g.boss?1:0,q=.6+.4*m,col=b?p.hz:p.accent;c.lineJoin='miter';
  c.strokeStyle=rgba(col,.10+.14*m);c.lineWidth=12+14*m+10*beat;c.strokeRect(-4,-4,S+8,S+8);c.strokeStyle=rgba(col,q);c.lineWidth=3+3*m;c.strokeRect(-1,-1,S+2,S+2);
  c.strokeStyle=th&&th.light?th.ui.text:'#fff';c.lineWidth=5+2*beat;c.globalAlpha=.9;for(const[x,y]of[[0,0],[1,0],[0,1],[1,1]]){const X=x*S+(x?2:-2),Y=y*S+(y?2:-2),l=22+34*m;c.beginPath();c.moveTo(X+(x?-l:l),Y);c.lineTo(X,Y);c.lineTo(X,Y+(y?-l:l));c.stroke()}c.globalAlpha=1;
}

// Midnight to one: moonlight over the theme's own scene. Dark stays dark, light stays light, and the scene steps back a little, so hazards read even better.
export function moon(c,g,w,h){
  const l=g.pal.theme.light,R=Math.max(w,h);c.globalAlpha=1;c.fillStyle=l?'rgba(226,225,246,.36)':'rgba(8,8,32,.36)';c.fillRect(0,0,w,h);
  const q=c.createRadialGradient(w/2,h/2,0,w/2,h/2,R*.62);q.addColorStop(0,l?'rgba(255,255,255,.4)':'rgba(146,160,255,.13)');q.addColorStop(.55,l?'rgba(255,255,255,.1)':'rgba(120,128,255,.04)');q.addColorStop(1,l?'rgba(120,112,190,.16)':'rgba(2,2,14,.42)');c.fillStyle=q;c.fillRect(0,0,w,h)}
export function hourClock(c,g,t){
  const a=c.globalAlpha;c.save();c.translate(400,400);c.strokeStyle=c.fillStyle=g.pal.theme.light?'#2b2358':'#d6dcff';c.lineCap='round';c.globalAlpha=.16;c.lineWidth=5;c.beginPath();c.arc(0,0,318,.35,TAU*.93);c.stroke();c.lineWidth=2;c.beginPath();c.arc(0,0,296,0,TAU);c.stroke();
  for(let i=0;i<60;i++){if(i>21&&i<25)continue;c.save();c.rotate(i/60*TAU);if(i===20||i===26)c.translate(9,-6);const h=i%5===0;c.fillRect(h?-4:-1.5,-290,h?8:3,h?34:14);c.restore()}
  const hand=(A,l,w,snap,o)=>{c.save();c.rotate(A);c.lineWidth=w;c.beginPath();c.moveTo(0,22);c.lineTo(0,-l*snap);c.lineTo(w*.7,-l*snap-9);c.stroke();c.translate(o,-l*snap-26+Math.sin(t*.8+l)*5);c.rotate(.5+Math.sin(t*.5+l)*.1);c.beginPath();c.moveTo(0,0);c.lineTo(0,-l*(1-snap)+14);c.lineTo(-5,-l*(1-snap)+4);c.stroke();c.restore()};
  hand(.18,165,15,.62,20);hand(-.1,250,9,.55,-26);const n=Math.floor(t);c.save();c.rotate(-.5+(n%2?.105:0)*Math.exp(-(t-n)*3)*Math.cos((t-n)*26));c.lineWidth=2.5;c.beginPath();c.moveTo(0,46);c.lineTo(0,-262);c.stroke();c.restore();
  c.beginPath();c.arc(0,0,13,0,TAU);c.fill();c.lineWidth=2;for(const[x,y,r]of[[-96,150,0],[150,-60,2.1],[60,205,4]]){c.save();c.translate(x,y);c.rotate(r);c.beginPath();c.moveTo(0,0);c.lineTo(34,14);c.lineTo(52,2);c.lineTo(96,30);c.moveTo(34,14);c.lineTo(40,44);c.stroke();c.restore()}
  // the crack that runs out through the gap in the rim, and the splinters that never quite reach the floor
  c.globalAlpha=.2;c.lineWidth=2;c.beginPath();c.moveTo(8,-6);for(const[x,y]of[[58,-22],[104,4],[150,-14],[206,14],[262,2],[330,26]])c.lineTo(x,y);c.moveTo(104,4);c.lineTo(132,52);c.lineTo(178,74);c.moveTo(206,14);c.lineTo(232,-46);c.lineTo(286,-70);c.stroke();
  for(let i=0;i<9;i++){const k=(i*.37+t*.018)%1,r=150+(i*67)%210,A=i*2.4+t*.02,z=7+i%4*5;c.save();c.translate(Math.cos(A)*r,Math.sin(A)*r*.8+(k-.5)*120);c.rotate(i+t*.12*(i%2?1:-1));c.globalAlpha=.16*Math.sin(k*Math.PI);c.beginPath();c.moveTo(0,-z);c.lineTo(z*.7,z*.5);c.lineTo(-z*.5,z*.8);c.closePath();c.fill();c.restore()}
  c.restore();c.globalAlpha=a;
}
