// Two themes with a subject. Laws of Nature: every curve on screen follows the real equation. New Year's Eve: snow, warm lights, fireworks.
import {TAU,glow,rgba,style} from './draw.js';
const S=800,PI=Math.PI,cos=Math.cos,sin=Math.sin,L=n=>['coins',n],U=(ink,panel,panel2,line,text,dim,sun,echo,on)=>({ink,panel,panel2,line,text,dim,sun,echo,on:on||ink});
const H=(i,k)=>{const x=Math.sin(i*127.1+k*311.7)*43758.5453;return x-Math.floor(x)},RE=g=>g.react||{graze:0,dash:0,beat:0,mult:((g.mult||1)-1)/9},cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const dot=(c,x,y,r)=>{c.beginPath();c.arc(x,y,Math.max(0,r),0,TAU);c.fill()},side=(c,f)=>{for(const[x,y,a,k]of[[0,0,0,0],[S,0,PI/2,1],[S,S,PI,2],[0,S,-PI/2,3]]){c.save();c.translate(x,y);c.rotate(a);f(k);c.restore()}};
// ---------- physics ----------
const LAWS=['F = ma','E = mc²','∇·B = 0','λ = h / p','Δx Δp ≥ ħ / 2','iħ ∂ψ/∂t = Ĥψ','S = k ln W','F = G m₁m₂ / r²','n₁ sin θ₁ = n₂ sin θ₂','T² ∝ a³','E = hf','pV = nRT','∇×E = −∂B/∂t','dS ≥ 0','∇·E = ρ / ε₀','F = q(E + v×B)'];
const MATH='italic 600 ',FONT='px "Cambria Math","STIX Two Math","Times New Roman",serif';
// Planets on real ellipses: the star sits in one focus, a year goes with a^1.5, and Kepler's equation gives the speed along the way.
const PL=[[92,.32,.4,'#8fd8ff',5],[150,.22,2.1,'#ffd27a',7],[214,.38,3.6,'#9dffcf',6],[292,.16,5.2,'#c9b0ff',9]];
const kepler=(a,e,t)=>{const M=t*260/Math.pow(a,1.5)*14;let E=M;for(let i=0;i<4;i++)E-=(E-e*sin(E)-M)/(1-e*cos(E));return[a*(cos(E)-e),a*Math.sqrt(1-e*e)*sin(E)]};
// A dipole's field line: r = R sin²θ.
const dipole=(c,x,y,R,s)=>{c.beginPath();for(let i=1;i<24;i++){const q=i/24*PI,r=R*sin(q)*sin(q);c.lineTo(x+s*r*sin(q),y-r*cos(q))}c.stroke()};
// Two slits: a cos² pattern inside the sinc² envelope of one slit.
const slits=u=>{const a=u*4.2,b=u*21,s=Math.abs(a)<1e-3?1:sin(a)/a;return cos(b)*cos(b)*s*s};
const physics={id:'physics',name:'Laws of Nature',how:L(75000),ui:U('#050b16','#0c1a30','#14294a','#3f78b8','#eef7ff','#a3bddb','#ffd76a','#7de8ff'),bg:'#040912',bg2:'#123a66',ac:['#7de8ff','#ffd76a','#a8b8ff','#9dffcf','#ffb0e0'],hz:'#ff2d55',safe:'#b8ff8a',voice:{lead:'tri',graze:'tri',bright:1.1},
  law(c,i,x,y,z,a,col){c.save();c.translate(x,y);c.rotate(a);c.globalAlpha*=1;c.font=MATH+z+FONT;c.textAlign='center';c.fillStyle=col;c.fillText(LAWS[i%LAWS.length],0,0);c.restore()},
  // Space-time around the mass: every point of the grid is drawn towards it, more when the multiplier is high.
  grid(c,k,t){const f=(x,y)=>{const dx=x-400,dy=y-400,r=Math.hypot(dx,dy)||1,p=Math.min(r*.72,k/(r+30));return[x-dx/r*p,y-dy/r*p]};for(let j=0;j<2;j++)for(let i=-1;i<=17;i++){c.beginPath();for(let q=0;q<=26;q++){const u=i*50,v=q*S/26,[X,Y]=j?f(v,u):f(u,v);c.lineTo(X,Y)}c.stroke()}},
  outer(c,g,t,b){const m=RE(g).mult;
    c.strokeStyle='#4f9fe0';c.lineWidth=2;for(const s of[-1,1])for(let i=0;i<9;i++){c.globalAlpha=.3+.12*b;dipole(c,400+s*430,400,160+i*150,s)}
    for(let i=0;i<34;i++){const s=i%2?1:-1,R=260+(i%8)*150,q=((t*.07*(1+m)+H(i,1))%1)*PI,r=R*sin(q)*sin(q),w=9*sin(t*9+i);c.globalAlpha=.75*sin(q);c.fillStyle=i%3?'#7de8ff':'#ffd76a';dot(c,400+s*(430+r*sin(q))+w*cos(q),400-r*cos(q)+w*sin(q),2.6)}
    for(let i=0;i<14;i++){const q=(H(i,2)+t*.012*(1+H(i,3)))%1;c.globalAlpha=.62*sin(q*PI);this.law(c,i,400+(i%2?1:-1)*(560+H(i,4)*300),1500-q*2300,26+H(i,5)*16,(H(i,6)-.5)*.2,i%4?'#a9cdf2':'#ffd76a')}
    for(let i=0;i<8;i++){const q=(H(i,7)+t*.014)%1;c.globalAlpha=.55*sin(q*PI);this.law(c,i+7,-60+q*920,(i%2?-150-H(i,8)*260:960+H(i,8)*420),28,0,'#a9cdf2')}},
  scene(c,g,t,b){const r=RE(g),m=r.mult,s2=cl((m-.28)*6),s3=cl((m-.6)*6);
    c.strokeStyle='#4a90d8';c.lineWidth=1.4;c.globalAlpha=.2+.08*b;this.grid(c,3200+5200*m+1500*b,t);
    // waves from two sources: bright where the paths differ by whole wavelengths
    if(s2>0){c.fillStyle='#7de8ff';for(let y=0;y<24;y++)for(let x=0;x<24;x++){const X=x*35,Y=y*35,d1=Math.hypot(X-250,Y+30),d2=Math.hypot(X-550,Y+30),a=(cos(d1*.085-t*5)+cos(d2*.085-t*5))/2;if(a>.25){c.globalAlpha=.16*s2*a;c.fillRect(X-3,Y-3,6,6)}}}
    // light passing a heavy mass bends by an angle that goes with 1/b
    if(s3>0){c.lineWidth=2.5;for(let i=0;i<10;i++){const y=(i-4.5)*74,k=-Math.sign(y)*Math.min(1.1,62/Math.abs(y)),h=(t*.35+H(i,9))%1;c.globalAlpha=.2*s3;c.strokeStyle='#ffd76a';c.beginPath();c.moveTo(0,400+y);c.lineTo(300,400+y);c.quadraticCurveTo(400,400+y,500,400+y+100*k);c.lineTo(S,400+y+400*k);c.stroke();c.globalAlpha=.5*s3;c.fillStyle='#fff0b8';const X=h*S,Y=X<300?y:X>500?y+(X-400)*k:y+k*100*Math.pow((X-300)/200,2);dot(c,X,400+Y,2.5)}}
    c.save();c.translate(400,400);for(const[a,e,o,col,z]of PL){c.save();c.rotate(o+t*.01);c.globalAlpha=.24;c.strokeStyle=col;c.lineWidth=1.5;c.beginPath();c.ellipse(-a*e,0,a,a*Math.sqrt(1-e*e),0,0,TAU);c.stroke();const tm=t*(.5+.25*m)+o*9,[x,y]=kepler(a,e,tm);c.globalAlpha=.06;c.fillStyle=col;c.beginPath();c.moveTo(0,0);for(let i=0;i<9;i++){const[u,v]=kepler(a,e,tm-i*.16);c.lineTo(u,v)}c.fill();c.globalAlpha=.5;dot(c,x,y,z);c.restore()}c.restore();
    glow(c,400,400,70+26*b,s3>.5?'#7de8ff':'#ffd76a',.42);c.globalAlpha=.55;c.fillStyle=s3>.5?'#02040a':'#b8913a';dot(c,400,400,20+3*b);if(s3>0){c.globalAlpha=.6*s3;c.strokeStyle='#ffe9b0';c.lineWidth=3;c.beginPath();c.arc(400,400,31+3*b,0,TAU);c.stroke()}
    // charged particles in a magnetic field: tighter circles as they lose energy
    if(r.graze>.02||m>.45){const q=Math.max(r.graze,.3*m);for(let i=0;i<4;i++){const n=Math.floor(t*.5)+i*7,X=120+H(n,1)*560,Y=120+H(n,2)*560,s=i%2?1:-1,u=(t*.5)%1;c.globalAlpha=.4*q*(1-u);c.strokeStyle=i%2?'#9dffcf':'#ffb0e0';c.lineWidth=1.8;c.beginPath();let x=X,y=Y,a=H(n,3)*TAU;for(let k=0;k<54*Math.min(1,u*3);k++){const R=70*Math.exp(-k*.045);a+=s*7/R;x+=cos(a)*7;y+=sin(a)*7;c.lineTo(x,y)}c.stroke()}}
    for(let i=0;i<5;i++){const q=(i/5+t*.011)%1;c.globalAlpha=.3*sin(q*PI);this.law(c,i*3+Math.floor(t*.011+i/5)*5,110+H(i,11)*580,800-q*800,24,0,'#cfe6ff')}},
  trim(c,g,t,b){const m=RE(g).mult;side(c,e=>{for(let i=0;i<100;i++){const u=(i-49.5)/50,I=slits(u*(1.15-.35*m));c.globalAlpha=.25+.75*I;c.fillStyle=e%2?'#ffd76a':'#7de8ff';c.fillRect(i*8+1,-9-I*(22+10*b),6,3+I*(18+10*b))}});c.globalAlpha=1}};
// ---------- New Year ----------
const LIGHTS=['#ffd35c','#7dffb2','#8fd0ff','#fff3d6','#ffb35c'],FIRE=['#ffd35c','#8fe8ff','#9dffb8','#e0b8ff','#fff3d6'];
const newyear={id:'newyear',name:"New Year's Eve",how:L(6000),ui:U('#071428','#0f2442','#19375f','#4f86b8','#fffaf0','#b3c8dc','#ffd35c','#9de0ff'),bg:'#061022',bg2:'#1c4270',ac:['#ffd35c','#9de0ff','#9dffb8','#ffc08a','#e0c8ff'],hz:'#ff2b4a',safe:'#b0ffc0',voice:{lead:'tri',graze:'tri',bright:1.2},
  snow(c,t,n,x0,y0,w,h,a){c.fillStyle='#fff';for(let i=0;i<n;i++){const z=1+H(i,1)*2.4,q=(H(i,2)+t*(.018+.016*z))%1;c.globalAlpha=a*(.45+.55*H(i,3));dot(c,x0+((H(i,4)*w+sin(t*.6+i)*22*z)%w+w)%w,y0+q*h,z)}},
  // One shell: a quick rise, then a ball of sparks that slows down in the air and sinks.
  shell(c,i,t,every,x,y,R,a){const k=t/every+H(i,5),n=Math.floor(k),q=k-n,col=FIRE[(n+i)%5],X=x+(H(n,i+2)-.5)*R*2.2,Y=y+(H(n,i+3)-.5)*R;if(q<.18){c.globalAlpha=a;c.fillStyle=col;dot(c,X,Y+(1-q/.18)*R*1.6,2.5);return}
    const u=(q-.18)/.82;if(u>.8)return;const d=R*(1-Math.exp(-u*5)),f=1-u/.8;c.fillStyle=col;for(let j=0;j<30;j++){const g=j/30*TAU+n,s=j%3?1:.62;c.globalAlpha=a*f*(j%2?1:.7);dot(c,X+cos(g)*d*s,Y+sin(g)*d*s+R*.55*u*u,1.2+3*f)}if(u<.12)glow(c,X,Y,R*.7,col,a*.4*(1-u/.12))},
  outer(c,g,t,b){const r=RE(g),m=r.mult,big=g.state==='clear'||g.boss&&g.boss.dead?1:0;
    for(let i=0;i<5+Math.round(m*5)+big*6;i++)this.shell(c,i,t,2.6+H(i,6)*1.6,[-330,1130,400,-560,1360][i%5],[120,60,-300,420,360][i%5],150+40*(i%3),.55+.35*m);
    c.globalAlpha=1;for(let i=0;i<26;i++){const x=-900+i*102,h=150+H(i,7)*260,y=1060-h;c.fillStyle='#081a33';c.fillRect(x,y,88,900);c.fillStyle='#dcebfa';c.globalAlpha=.75;c.fillRect(x-4,y-9,96,11);c.fillStyle='#ffcf6a';for(let k=0;k<Math.floor(h/46);k++)for(let j=0;j<3;j++)if(H(i*31+k*7+j,8)>.42){c.globalAlpha=.55+.2*sin(t*.5+i+k*j);c.fillRect(x+13+j*25,y+18+k*42,13,18)}c.globalAlpha=1}
    this.snow(c,t,110,-900,-700,2600,2200,.75)},
  scene(c,g,t,b){const r=RE(g),m=r.mult,big=g.state==='clear'||g.boss&&g.boss.dead?1:0;
    glow(c,620,150,150,'#dfeeff',.28);c.globalAlpha=.3;c.fillStyle='#e6f0fa';dot(c,620,150,40);
    for(let i=0;i<2+Math.round(m*2)+big*5;i++)this.shell(c,i+20,t,3.4+H(i,9),170+i*150%560,190+(i%3)*70,120,.24+.10*m+.2*big);
    for(let k=0;k<3;k++){c.globalAlpha=.55;c.fillStyle=['#17365c','#1d4570','#275582'][k];c.beginPath();c.moveTo(0,S);for(let i=0;i<=20;i++)c.lineTo(i*40,600+k*62+sin(i*.5+k*2.1)*(34-k*7));c.lineTo(S,S);c.fill()}
    for(let i=0;i<7;i++){const x=50+i*118,z=.7+H(i,10)*.6,y=690+(i%3)*28;c.globalAlpha=.5;for(let k=0;k<3;k++){c.fillStyle=k%2?'#14503f':'#114536';c.beginPath();c.moveTo(x,y-(110-k*26)*z);c.lineTo(x+(26+k*11)*z,y-(58-k*29)*z);c.lineTo(x-(26+k*11)*z,y-(58-k*29)*z);c.fill()}for(let k=0;k<6;k++){c.globalAlpha=.28+.3*Math.abs(sin(t*1.6+k*2+i))*(.6+.4*b);c.fillStyle=LIGHTS[(k+i)%5];dot(c,x+(H(k,i+11)-.5)*(20+k*8)*z,y-(84-k*15)*z,2.4)}}
    this.snow(c,t,54,0,-10,S,S+20,.36)},
  trim(c,g,t,b){side(c,e=>{c.strokeStyle='#2f5f4a';c.lineWidth=3;c.globalAlpha=.9;c.beginPath();for(let k=0;k<4;k++){c.moveTo(k*200,-34);c.quadraticCurveTo(k*200+100,-34+34+3*sin(t+k),k*200+200,-34)}c.stroke();for(let i=0;i<24;i++){const k=i%6,u=(k+.5)/6,x=Math.floor(i/6)*200+u*200,y=-34+4*u*(1-u)*17+2*u*(1-u)*3*sin(t+Math.floor(i/6)),col=LIGHTS[(i+e)%5],on=.45+.55*(i%2===Math.floor(g.bt||t*2)%2?1:.35);glow(c,x,y+6,24+8*b,col,.55*on);c.globalAlpha=.5+.5*on;c.fillStyle=col;c.beginPath();c.ellipse(x,y+7,4.5,6.5,0,0,TAU);c.fill()}});c.globalAlpha=1}};
export const THEMES=[physics,newyear];

// ---------- trails nobody can buy ----------
const run=(h,n,f)=>{let a=h(0);for(let i=1;i<=n&&a;i++){const b=h(i/n);if(!b)break;f(a,b,1-i/n,i);a=b}},K=(k,v)=>['fate',k];
export const TRAILS=[
 {id:'fated',name:'Ink of Fate',how:K('death'),rar:6,d(c,h,col,t){c.lineCap='round';for(const[w,s,a]of[[25,'#f1ecff',.34],[19,'#8d7bd8',.75],[15,'#000',1]])run(h,20,(p,q,f)=>{c.globalAlpha=a*f;c.strokeStyle=s;c.lineWidth=w*f+(w>15?2:0);c.beginPath();c.moveTo(...p);c.lineTo(...q);c.stroke()});run(h,9,(p,q,f,i)=>{const x=q[0]+sin(t*2+i*2)*14*(1-f),y=q[1]+cos(t*1.7+i)*14*(1-f);c.globalAlpha=f;c.fillStyle='#000';c.strokeStyle='#cfc4ff';c.lineWidth=1.4;c.beginPath();c.arc(x,y,2+4*f,0,TAU);c.fill();c.stroke()})}},
 {id:'rewound',name:'Golden Rewind',how:K('life'),rar:6,d(c,h,col,t){c.lineCap='round';for(const[w,s,a]of[[20,'#b9791c',.4],[11,'#ffd35c',.85],[4,'#fffbe8',1]])run(h,20,(p,q,f)=>{c.globalAlpha=a*f;c.strokeStyle=s;c.lineWidth=w*f+1;c.beginPath();c.moveTo(...p);c.lineTo(...q);c.stroke()});run(h,5,(p,q,f,i)=>{c.save();c.translate(...q);c.rotate(-t*2.4+i);c.globalAlpha=f;c.strokeStyle='#ffe9ad';c.lineWidth=2;c.beginPath();c.arc(0,0,8+7*f,0,TAU);c.moveTo(0,0);c.lineTo(0,-6-6*f);c.moveTo(0,0);c.lineTo(5,3);c.stroke();c.restore()})}},
 {id:'titanash',name:'Ash of the Fallen',how:K('rival'),rar:6,d(c,h,col,t){c.lineCap='round';for(const[w,s,a]of[[22,'#39424f',.6],[13,'#7de8ff',.5],[4,'#e8fbff',.95]])run(h,18,(p,q,f)=>{c.globalAlpha=a*f;c.strokeStyle=s;c.lineWidth=w*f+1;c.beginPath();c.moveTo(...p);c.lineTo(...q);c.stroke()});run(h,10,(p,q,f,i)=>{c.save();c.translate(q[0]+sin(i*5)*12,q[1]+cos(i*3)*12);c.rotate(t*(i%2?1:-1)+i);c.globalAlpha=f;c.fillStyle='#aab6c4';c.strokeStyle='#7de8ff';c.lineWidth=1.5;const z=4+6*f;c.beginPath();c.moveTo(-z,-z*.5);c.lineTo(z*.6,-z);c.lineTo(z,z*.6);c.lineTo(-z*.4,z);c.closePath();c.fill();c.stroke();c.restore()})}},
];
