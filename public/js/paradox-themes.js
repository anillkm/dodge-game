// Paradox themes: six places for the six skins above Eternal. Each is one idea that moves in its own way, grows with the multiplier in three steps and answers near misses and dashes.
// scene = under the hazards, always dimmer than they are. outer = the world around the arena. trim = along its edge, outside the playing field.
import {TAU,glow} from './draw.js';
const S=800,PI=Math.PI,cos=Math.cos,sin=Math.sin,abs=Math.abs,flr=Math.floor,L=n=>['coins',n],U=(ink,panel,panel2,line,text,dim,sun,echo,on)=>({ink,panel,panel2,line,text,dim,sun,echo,on:on||ink});
const H=(i,k)=>{const x=sin(i*127.1+k*311.7)*43758.5453;return x-flr(x)},cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),RE=g=>g.react||{graze:0,dash:0,beat:0,mult:((g.mult||1)-1)/9};
const two=m=>cl((m-.28)*7),three=m=>cl((m-.62)*7); // the second and the third step
const dot=(c,x,y,r,f)=>{if(f)c.fillStyle=f;c.beginPath();c.arc(x,y,Math.max(0,r),0,TAU);c.fill()},ring=(c,x,y,r,w,s)=>{if(s)c.strokeStyle=s;c.lineWidth=w;c.beginPath();c.arc(x,y,Math.max(0,r),0,TAU);c.stroke()};
const path=(c,p,f)=>{c.beginPath();for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.closePath();if(f){c.fillStyle=f;c.fill()}},at=(c,x,y,a,f)=>{c.save();c.translate(x,y);if(a)c.rotate(a);f();c.restore()};
const side=(c,f)=>{for(const[x,y,a,k]of[[0,0,0,0],[S,0,PI/2,1],[S,S,PI,2],[0,S,-PI/2,3]])at(c,x,y,a,()=>f(k))};

// ---- a hall where three weavers make a cloth out of the run ----
const YARN=['#a8743c','#8a3a62','#2f7f86','#5a4a9c'];
const twill=(x,y)=>{const a=abs((x%12)-6),b=abs((y%12)-6),d=a+b;return d===6||d===1?0:d===3?1:(x+y)%4===0?2:d>8?3:-1};
const weavers={id:'weavershall',name:"Weavers' Hall",how:L(150000),ui:U('#150d14','#2a1a26','#3f2838','#8a5a58','#fff3e2','#d3b3a6','#ffcf8a','#5de8dc'),bg:'#140b12',bg2:'#4a2436',ac:['#ffcf8a','#5de8dc','#ffe9c4','#c9b2ff','#ffb08a'],hz:'#ff2b50',safe:'#9dffb4',voice:{lead:'tri',graze:'tri',bright:.9},
  wheel(c,x,y,r,a){at(c,x,y,a,()=>{c.strokeStyle='#7c4a2c';c.lineWidth=r*.09;ring(c,0,0,r,r*.09);c.lineWidth=r*.045;c.beginPath();for(let i=0;i<12;i++){const q=i/12*TAU;c.moveTo(cos(q)*r*.16,sin(q)*r*.16);c.lineTo(cos(q)*r*.95,sin(q)*r*.95)}c.stroke();ring(c,0,0,r*.9,r*.02,'#ffcf8a');dot(c,0,0,r*.17,'#a8743c')})},
  outer(c,g,t,b){const m=RE(g).mult,W=[[-250,210,210],[1050,210,210],[400,-330,190],[-250,760,150],[1050,760,150],[400,1120,190]];
    c.lineWidth=1.6;for(let k=0;k<W.length;k++){const[x,y,r]=W[k];c.strokeStyle=['#ffcf8a','#ff8fb0','#5de8dc'][k%3];c.globalAlpha=.3+.15*b;c.beginPath();for(let i=0;i<9;i++){const e=i*100;c.moveTo(x+cos(i)*r,y+sin(i)*r);if(abs(x-400)<9)c.lineTo(e,y<400?0:S);else c.lineTo(x<0?0:S,y>600?400+e/2:e/2)}c.stroke()}
    c.globalAlpha=.75;for(let k=0;k<W.length;k++)this.wheel(c,...W[k],t*(.25+.7*m)*(k%2?-1:1));
    for(let i=0;i<40;i++){const q=(H(i,1)+t*.02*(1+H(i,2)))%1;c.globalAlpha=.5*sin(q*PI);dot(c,-700+H(i,3)*2200+30*sin(t*.5+i),1500-2200*q,1.5+H(i,4)*2,'#ffe2b0')}},
  scene(c,g,t,b){const r=RE(g),m=r.mult,top=S-(130+600*m),z=32;
    // the cloth grows from below; every colour is one path
    for(let k=0;k<4;k++){c.fillStyle=YARN[k];c.globalAlpha=.3+.05*b;c.beginPath();for(let y=flr(top/z);y<25;y++)for(let x=0;x<25;x++)if(twill(x,y)===k)c.rect(x*z+1,y*z+1,z-2,z-2);c.fill()}
    // the warp: every second thread lifts, then the others
    for(const o of[0,1]){c.globalAlpha=.16+.1*(o?b:1-b);c.strokeStyle=o?'#ffcf8a':'#c98a8a';c.lineWidth=1.4;c.beginPath();for(let i=o;i<40;i+=2){const w=5*sin(t*1.5+o*PI)*(1+r.graze);c.moveTo(i*20+10,0);c.quadraticCurveTo(i*20+10+w,top*.55,i*20+10,Math.max(0,top)+10)}c.stroke()}
    // the shuttle and the thread behind it
    const u=t*(.32+.4*m),n=flr(u),q=u-n,e=q*q*(3-2*q),x=(n%2?1-e:e)*680+60,y=cl(top-26,40,760);c.globalAlpha=.4;c.strokeStyle='#5de8dc';c.lineWidth=2;c.beginPath();c.moveTo(n%2?S:0,y+14);c.quadraticCurveTo((n%2?S+x:x)/2,y+14+10*sin(t*5),x,y);c.stroke();
    c.globalAlpha=.5;path(c,[x-46,y,x-18,y-11,x+18,y-11,x+46,y,x+18,y+11,x-18,y+11],'#8a5230');path(c,[x-20,y-4,x+20,y-4,x+20,y+4,x-20,y+4],'#3f9c98');
    // three lives are measured out at the top; at the highest step their threads meet
    const s2=two(m),s3=three(m);for(let k=0;k<3;k++){const X=200+k*200,Y=120;c.globalAlpha=.2+.14*s2;this.wheel(c,X,Y,44+4*b,t*(.5+m)*(k%2?-1:1));if(s3>0){c.globalAlpha=.28*s3;c.strokeStyle=['#ffcf8a','#ff8fb0','#5de8dc'][k];c.lineWidth=3;c.beginPath();c.moveTo(X,Y+44);c.bezierCurveTo(X,260,400+(k-1)*90*sin(t*.8),300,400,400);c.stroke()}}if(s3>0)glow(c,400,400,90+20*b,'#ffcf8a',.3*s3)},
  trim(c,g,t,b){const m=RE(g).mult;side(c,k=>{c.globalAlpha=.95;c.fillStyle='#5c3622';c.fillRect(0,-34,S,12);c.fillStyle='#8a5632';c.fillRect(0,-34,S,3);for(let i=0;i<40;i++){const x=i*20+10,on=(i+flr(t*(3+5*m)))%5===0;c.globalAlpha=on?1:.55;c.strokeStyle=['#ffcf8a','#ff8fb0','#5de8dc'][i%3];c.lineWidth=2;c.beginPath();c.moveTo(x,-22);c.lineTo(x+(i%2?3:-3)*b,-6);c.stroke();dot(c,x,-25,2.6+(on?1.6:0),'#ffe9c4')}});c.globalAlpha=1}};

// ---- a sea of metal: drops that swallow each other ----
const sheen=(c,y0,y1)=>{const g=c.createLinearGradient(0,y0,0,y1);g.addColorStop(0,'#dfe9f7');g.addColorStop(.32,'#5f7191');g.addColorStop(.5,'#18202f');g.addColorStop(.66,'#8fa3c2');g.addColorStop(1,'#26324a');return g};
const mercury={id:'mercurysea',name:'Mercury Sea',how:L(175000),ui:U('#0a0e16','#172030','#25324a','#6a82a8','#f6faff','#b2c0d6','#9ff0ff','#d8c2ff'),bg:'#080b12',bg2:'#2c3b58',ac:['#bfe9ff','#ffd9a0','#dfe9f7','#cdb8ff','#ffc2d8'],hz:'#ff2e4e',safe:'#c8ff7a',voice:{lead:'tri',graze:'sq',bright:1.2},
  drops(t,n,R,m){const l=[];for(let i=0;i<n;i++)l.push([400+cos(t*(.11+.05*H(i,1))*(1+m)+i*2.4)*R*(.45+.55*H(i,2)),400+sin(t*(.13+.05*H(i,3))*(1+m)+i*1.7)*R*(.45+.55*H(i,4)),40+H(i,5)*46]);return l},
  // Drops that come near grow a neck, and then they are one: the line where their pull adds up to one, found on a coarse grid.
  melt(c,l,line){const z=25,n=S/z+1,V=this.v||=new Float32Array(n*n);if(!line)for(let j=0;j<n;j++)for(let i=0;i<n;i++){let q=0;for(const[x,y,r]of l){const dx=i*z-x,dy=j*z-y;q+=r*r/(dx*dx+dy*dy+1)}V[j*n+i]=q}
    c.beginPath();for(let j=0;j<n-1;j++)for(let i=0;i<n-1;i++){const k=j*n+i,a=V[k],b=V[k+1],d=V[k+n+1],e=V[k+n],t=(a>1)+(b>1)+(d>1)+(e>1);if(!t)continue;const X=i*z,Y=j*z;if(t===4){if(!line)c.rect(X,Y,z,z);continue}
      const P=[[X,Y,a],[X+z,Y,b],[X+z,Y+z,d],[X,Y+z,e]];let on=false,cut=[];for(let q=0;q<4;q++){const u=P[q],v=P[(q+1)%4];if(!line&&u[2]>1)on?c.lineTo(u[0],u[1]):(c.moveTo(u[0],u[1]),on=true);if(u[2]>1!==v[2]>1){const f=(1-u[2])/(v[2]-u[2]),x=u[0]+(v[0]-u[0])*f,y=u[1]+(v[1]-u[1])*f;if(line)cut.push(x,y);else on?c.lineTo(x,y):(c.moveTo(x,y),on=true)}}
      if(line)for(let q=0;q+3<cut.length;q+=4){c.moveTo(cut[q],cut[q+1]);c.lineTo(cut[q+2],cut[q+3])}else c.closePath()}},
  outer(c,g,t,b){const m=RE(g).mult;c.globalAlpha=.6;c.fillStyle=sheen(c,-500,1300);for(let k=0;k<12;k++){const r=0,x=400+cos(k/12*TAU+t*.05)*(780+90*sin(t*.3+k*2)),y=400+sin(k/12*TAU+t*.05)*(700+90*cos(t*.27+k)),z=70+60*H(k,6)+12*b;c.beginPath();for(let i=0;i<=40;i++){const a=i/40*TAU,q=z*(1+.13*sin(a*3+t+k)+.08*sin(a*5-t*1.3)*(1+2*m));c.lineTo(x+cos(a)*q,y+sin(a)*q)}c.fill()}
    c.strokeStyle='#9fb6d8';for(let i=0;i<8;i++){c.globalAlpha=.16;ring(c,400,400,600+((i*90+t*24)%720),2)}},
  scene(c,g,t,b){const r=RE(g),m=r.mult,s2=two(m),s3=three(m);
    // the surface: lines of light that bend around three slow swells
    c.strokeStyle='#8fa9cf';c.lineWidth=1.6;for(let j=0;j<21;j++){const y=j*40;c.globalAlpha=.13+.08*abs(sin(j*.5+t*.6))+.05*b;c.beginPath();for(let x=-20;x<=820;x+=28){let h=0;for(let k=0;k<3;k++){const dx=x-(400+cos(t*.2+k*2.1)*250),dy=y-(400+sin(t*.24+k*2.1)*230),d=Math.sqrt(dx*dx+dy*dy);h+=sin(d*.035-t*1.6)*900/(d+70)}c.lineTo(x,y+h*(1+1.3*m))}c.stroke()}
    const l=this.drops(t,6+Math.round(4*s2),330,m);c.globalAlpha=.34;c.fillStyle=sheen(c,60,740);this.melt(c,l);c.fill();c.globalAlpha=.3+.1*b;c.strokeStyle='#dfe9f7';c.lineWidth=2+2*r.dash;this.melt(c,l,1);c.stroke();
    c.globalAlpha=.34;for(const[x,y,z]of l){c.fillStyle='#eef5ff';c.beginPath();c.ellipse(x-z*.34,y-z*.42,z*.28,z*.13,-.5,0,TAU);c.fill()}
    // at the top step the metal stands up in spikes, as if something called it
    if(s3>0){c.globalAlpha=.3*s3;c.fillStyle=sheen(c,250,550);c.beginPath();for(let i=0;i<=120;i++){const a=i/120*TAU,q=70+74*Math.pow(.5+.5*cos(a*15+t),3)*(.7+.3*sin(a*3-t*2))+14*b;c.lineTo(400+cos(a)*q,400+sin(a)*q)}c.fill()}
    for(let i=0;i<3;i++){const q=(t*.3+i/3)%1,n=flr(t*.3+i/3)+i*9;c.globalAlpha=.24*(1-q);ring(c,90+H(n,7)*620,90+H(n,8)*620,150*q+20*r.graze,2.5*(1-q)+.5,'#bfe9ff')}},
  trim(c,g,t,b){const m=RE(g).mult;side(c,k=>{c.globalAlpha=.9;c.fillStyle=sheen(c,-40,0);c.beginPath();c.moveTo(0,-34);c.lineTo(S,-34);for(let i=40;i>=0;i--)c.lineTo(i*20,-15-7*sin(i*.7+t*1.4+k)*(1+m)-4*b);c.closePath();c.fill();for(let i=0;i<7;i++){const q=(t*.35+H(i,k+9))%1,x=60+i*113;c.globalAlpha=.9*(1-q);dot(c,x,-17+12*q*q,4.5*(1-q*.6),'#dfe9f7')}});c.globalAlpha=1}};

// ---- a city from far above, lights going on as the run gets good ----
const NEON=['#59f0ff','#ffd35c','#b58cff','#7dffb0'];
const city={id:'sleeplesscity',name:'Sleepless City',how:L(200000),ui:U('#070b1e','#111a3a','#1c2a5c','#4d64c4','#f2f6ff','#aab8e6','#ffd35c','#59f0ff'),bg:'#060919',bg2:'#1c2c66',ac:['#59f0ff','#ffd35c','#9db4ff','#b58cff','#ffb07a'],hz:'#ff2a4a',safe:'#a8ff7d',voice:{lead:'sq',graze:'sq',bright:1.1},
  car(c,x,y,a,i){at(c,x,y,a,()=>{c.fillStyle='#fff2c4';c.fillRect(5,-4,4,3);c.fillRect(5,1,4,3);c.fillStyle='#c9607a';c.fillRect(-8,-4,3,2.6);c.fillRect(-8,1.4,3,2.6);c.fillStyle=['#7f92cc','#c8cfe6','#8a7ad0','#5f9cb0'][i%4];c.fillRect(-7,-4.5,13,9)})},
  // A tower seen from above leans away from the middle.
  tower(c,x,y,w,h,i,t,lit,k){const dx=(x-400)*k,dy=(y-400)*k,a=x-w/2,b=y-h/2,A=a+dx,B=b+dy;c.fillStyle='#131d4a';path(c,[a,b,a+w,b,A+w,B,A+w,B+h,A,B+h,a,b+h]);c.fill();path(c,dx>0?[a+w,b,A+w,B,A+w,B+h,a+w,b+h]:[a,b,A,B,A,B+h,a,b+h],'#22317a');path(c,dy>0?[a,b+h,A,B+h,A+w,B+h,a+w,b+h]:[a,b,A,B,A+w,B,a+w,b],'#1a2666');
    c.fillStyle='#ffdf94';for(let q=1;q<7;q++)for(let j=0;j<4;j++)if(H(i*13+q*5+j,1)<lit){const f=q/7,u=(j+.5)/4;if(dy!==0)c.fillRect(a+w*u+dx*f-3,(dy>0?b+h:b)+dy*f-3,6,5);if(dx!==0)c.fillRect((dx>0?a+w:a)+dx*f-3,b+h*u+dy*f-3,5,6)}
    c.fillStyle='#31449a';c.fillRect(A,B,w,h);c.strokeStyle=NEON[i%4];c.lineWidth=2.5;c.strokeRect(A+4,B+4,w-8,h-8);if(i%3===0)dot(c,A+w/2,B+h/2,4+2*sin(t*3+i),'#ffdf94')},
  outer(c,g,t,b){const m=RE(g).mult;let i=0;c.globalAlpha=.85;for(const[x,y]of[[-130,80],[-130,310],[-130,540],[-130,760],[930,80],[930,310],[930,540],[930,760],[60,-150],[290,-150],[520,-150],[750,-150],[60,950],[290,950],[520,950],[750,950],[-170,-170],[970,-170],[-170,970],[970,970],[-400,200],[-400,600],[1200,200],[1200,600]])this.tower(c,x,y,110+30*H(i,2),110+30*H(i,3),i++,t,.35+.55*m+.1*b,.32)},
  scene(c,g,t,b){const r=RE(g),m=r.mult,s2=two(m),s3=three(m),lit=.1+.8*m;
    // blocks of houses with their windows, all of one light in one path
    c.globalAlpha=.55;c.fillStyle='#1b2a68';c.beginPath();for(let y=0;y<5;y++)for(let x=0;x<5;x++)c.rect(x*160+18,y*160+18,124,124);c.fill();c.globalAlpha=.5;c.fillStyle='#2c3f8c';c.beginPath();for(let k=0;k<50;k++){const x=k%5,y=flr(k/5)%5,o=k>24?62:0;c.rect(x*160+24+o,y*160+24+H(k,4)*20,50,38+H(k,5)*50)}c.fill();
    for(let q=0;q<2;q++){c.globalAlpha=(q?.5:.36)+.08*b;c.fillStyle=q?'#ffdf94':'#8fc4ff';c.beginPath();for(let i=0;i<225;i++){if(i%3===q*2||H(i,6)>lit)continue;const k=i%25,j=flr(i/25);c.rect((k%5)*160+32+(j%3)*40,flr(k/5)*160+32+flr(j/3)*38,9,7)}c.fill()}
    c.globalAlpha=.3;c.fillStyle='#8fa3e6';c.beginPath();for(let i=1;i<5;i++)for(let k=0;k<20;k++){c.rect(i*160-1,k*40+8,2,16);c.rect(k*40+8,i*160-1,16,2)}c.fill();
    // traffic keeps to its side and never touches: one way has green while the other waits
    const go=u=>{const n=flr(u),f=u-n;return n+f*f*(3-2*f)};for(let i=0;i<24;i++){const ln=1+i%4,d=i&4?1:-1,v=i>11,u=go(t*(.28+.3*m)+(v?.5:0))*160+flr(i/8)*320+H(i,7)*60,p=((u*d)%960+960)%960-80,o=ln*160+8*d*(v?-1:1);c.globalAlpha=.6;v?this.car(c,o,p,d*PI/2,i):this.car(c,p,o,d>0?0:PI,i)}
    // neon on the roofs, then a search light over everything
    if(s2>0)for(let i=0;i<7;i++){const k=[2,6,8,12,16,18,22][i],x=(k%5)*160+80,y=flr(k/5)*160+80,f=.6+.4*sin(t*1.3+i);c.globalAlpha=.42*s2*f;c.strokeStyle=NEON[i%4];c.lineWidth=5;c.beginPath();i%3===0?c.arc(x,y,30,0,TAU):i%3===1?(c.moveTo(x-30,y+24),c.lineTo(x,y-28),c.lineTo(x+30,y+24),c.closePath()):c.rect(x-28,y-20,56,40);c.stroke();glow(c,x,y,70,NEON[i%4],.16*s2*f)}
    if(s3>0)for(const k of[0,1]){const a=sin(t*.35+k*2)*.7+(k?PI*.75:PI*.25),x=k?S:0;c.globalAlpha=.1*s3;path(c,[x,0,x+cos(a-.09)*1100,sin(a-.09)*1100,x+cos(a+.09)*1100,sin(a+.09)*1100],'#cfe0ff')}
    {const q=(t*.045)%1,x=-120+q*1040,y=620-q*420;c.globalAlpha=.3;at(c,x,y,-.38,()=>{path(c,[34,0,8,6,-6,34,-14,34,-6,5,-28,4,-36,14,-40,14,-36,0,-40,-14,-36,-14,-28,-4,-6,-5,-14,-34,-6,-34,8,-6],'#05070f');if(t%1<.3)dot(c,-10,34,3,'#9dffb0')})}},
  // the line round the arena: one train, always on time
  trim(c,g,t,b){const m=RE(g).mult,len=S*4,u=t*(90+150*m);side(c,k=>{c.globalAlpha=.95;c.fillStyle='#1b2654';c.fillRect(-34,-32,S+34,24);c.strokeStyle='#6f84d6';c.lineWidth=2;c.beginPath();c.moveTo(-34,-27);c.lineTo(S,-27);c.moveTo(-34,-13);c.lineTo(S,-13);c.stroke();c.fillStyle='#35489a';for(let i=0;i<41;i++)c.fillRect(i*20-6,-30,3,20);for(let i=0;i<14;i++){const p=((u-i*46+(i>6?S*2+322:0))%len+len)%len-k*S;if(p<0||p>=S-34)continue;c.fillStyle=i>6?'#b58cff':'#59f0ff';c.fillRect(p-8,-30,42,20);c.fillStyle='#fff5d0';for(let q=0;q<4;q++)c.fillRect(p-4+q*9,-25,6,9)}});c.globalAlpha=1}};

// ---- stairs that go up for ever and arrive where they began ----
const SHADE=[['#5a4a8c','#2c2450','#40356c'],['#40356c','#5a4a8c','#2c2450'],['#2c2450','#40356c','#5a4a8c']];
const cube=(c,x,y,z,C)=>{const h=z*.866;path(c,[x,y-z,x+h,y-z/2,x,y,x-h,y-z/2],C[0]);path(c,[x-h,y-z/2,x,y,x,y+z,x-h,y+z/2],C[1]);path(c,[x+h,y-z/2,x,y,x,y+z,x+h,y+z/2],C[2])};
const cross=(n,k,p,l,q)=>{const a=k*TAU/n,b=l*TAU/n,s=sin(b-a);return[(p*sin(b)-q*sin(a))/s,(q*cos(a)-p*cos(b))/s]};
const never=(c,n,a,b,d,C)=>{for(let k=0;k<n;k++){path(c,[...cross(n,k-1,b,k,d),...cross(n,k,d,k+1,d),...cross(n,k+1,d,k,b),...cross(n,k,b,k-1,a),...cross(n,k-1,a,k-2,a),...cross(n,k-2,a,k-1,b)],C[k%C.length]);c.stroke()}};
const stairs={id:'stairstonowhere',name:'Stairs to Nowhere',how:L(225000),ui:U('#120e24','#211a40','#332a60','#7a68bc','#f8f3ff','#bdb0e0','#ffd98a','#8df0d8'),bg:'#0f0b20',bg2:'#3d2f74',ac:['#ffd98a','#8df0d8','#c9b8ff','#9ad0ff','#ffb89a'],hz:'#ff2c48',safe:'#b0ff8a',voice:{lead:'sq',graze:'tri',bright:.95},
  walker(c,x,y,a,t,i,z=1){at(c,x,y,a,()=>{c.scale(z,z);const s=sin(t*7+i);c.strokeStyle=c.fillStyle=i%2?'#ffe3ad':'#a8f5e2';c.lineWidth=2.6;c.lineCap='round';c.beginPath();c.moveTo(0,-9);c.lineTo(4*s,0);c.moveTo(0,-9);c.lineTo(-4*s,0);c.moveTo(0,-9);c.lineTo(0,-17);c.stroke();dot(c,0,-21,3.4)})},
  // A flight of stairs with people on it. Which way is down depends on who walks there.
  flight(c,x,y,a,n,w,h,t,i){at(c,x,y,a,()=>{const q=(t*.5)%1;c.fillStyle='#40356c';c.beginPath();c.moveTo(0,60);for(let k=0;k<n;k++){c.lineTo(k*w,-k*h);c.lineTo((k+1)*w,-k*h)}c.lineTo(n*w,60);c.fill();c.strokeStyle='#8f7cd6';c.lineWidth=2;c.beginPath();for(let k=0;k<n;k++){c.moveTo(k*w,-k*h);c.lineTo((k+1)*w,-k*h);c.lineTo((k+1)*w,-(k+1)*h)}c.stroke();for(let k=0;k<2;k++){const u=((t*.09+k*.5+H(i,1))%1)*n,s=flr(u);this.walker(c,(u)*w,-s*h,0,t,i+k,1.4)}})},
  arch(c,x,y,a,z,lit){at(c,x,y,a,()=>{c.scale(z,z);c.fillStyle='#332a60';c.fillRect(-46,-70,92,140);c.beginPath();c.arc(0,-70,46,PI,0);c.fill();c.fillStyle=lit?'#ffd98a':'#0a0718';c.fillRect(-28,-52,56,122);c.beginPath();c.arc(0,-52,28,PI,0);c.fill()})},
  outer(c,g,t,b){const m=RE(g).mult;c.globalAlpha=.55;for(let i=0;i<8;i++){const[x,y,a]=[[-420,560,0],[1240,240,PI],[640,-120,-PI/2],[160,920,PI/2],[1180,980,-.0],[-380,-60,PI],[-120,1180,-PI/2],[920,-380,PI/2]][i];this.flight(c,x,y+6*sin(t*.4+i),a,10,30,22,t*(1+m),i)}c.globalAlpha=.7;for(let i=0;i<7;i++)this.arch(c,[-170,980,980,-190,300,560,-430][i],[170,620,60,860,-200,1010,420][i]+8*sin(t*.5+i*2),[0,PI,PI/2,-PI/2,PI,0,PI/2][i],.9,(flr(t*.4)+i)%3===0||m>.62)},
  scene(c,g,t,b){const r=RE(g),m=r.mult,s2=two(m),s3=three(m),z=58,h=z*.866*2;
    // cubes that turn inside out while nobody looks: only the light changes its side
    for(let j=-1;j<10;j++)for(let i=-1;i<9;i++){const x=i*h+(j&1?h/2:0),y=j*z*1.5,p=t*(.16+.3*m)+x*.0021+y*.0016,k=(flr(p)%3+3)%3,f=p-flr(p);c.globalAlpha=.2+.05*b*(i+j&1);cube(c,x,y,z,SHADE[k]);if(f>.75){c.globalAlpha=.24*(f-.75)*4;cube(c,x,y,z,SHADE[(k+1)%3])}}
    // the figure with three, four, five corners that closes although it cannot
    const n=m>=.62?5:m>=.28?4:3,w=34+5*r.dash,a=n===3?62:n===4?112:136;c.save();c.translate(400,n===3?420:400);c.rotate(t*.06+(n===3?PI/2+PI/3:0));c.globalAlpha=.34+.08*b;c.strokeStyle='#0c081a';c.lineWidth=3;c.lineJoin='round';never(c,n,a,a+w,a+2*w,n===4?['#6f5db0','#3a3068']:n===5?['#6f5db0','#3a3068','#8a6f9c','#2f6f78','#54468c']:['#6f5db0','#3a3068','#8d7a5c']);c.restore();
    // people on the endless flight: every corner is a step up
    for(let i=0;i<4+Math.round(6*m);i++){const u=(t*.05*(1+m)+i/(4+Math.round(6*m)))%1*4,q=flr(u),f=u-q,R=300+8*sin(u*PI),P=[[-R,-R],[R,-R],[R,R],[-R,R]],A=P[q],B=P[(q+1)%4],st=flr(f*12)/12;c.globalAlpha=.42;this.walker(c,400+A[0]+(B[0]-A[0])*f,400+A[1]+(B[1]-A[1])*f-4*abs(sin(f*12*PI))*(q%2?0:1),q*PI/2,t,i,1.15)}
    c.globalAlpha=.16+.1*s2;c.strokeStyle='#a894ea';c.lineWidth=2;c.beginPath();for(let q=0;q<4;q++){const v=q*PI/2;for(let i=0;i<24;i++){const X=-300+i*25,Y=-298+(i%3)*4;c.moveTo(400+X*cos(v)-Y*sin(v),400+X*sin(v)+Y*cos(v));const X2=X+25;c.lineTo(400+X2*cos(v)-Y*sin(v),400+X2*sin(v)+Y*cos(v))}}c.stroke();
    if(s3>0)for(let i=0;i<4;i++){const v=i*PI/2+PI/4;c.globalAlpha=.3*s3;this.arch(c,400+cos(v)*360,400+sin(v)*360,v+PI/2+(i%2?PI:0),.55,flr(t*.7)%4===i)}},
  trim(c,g,t,b){const m=RE(g).mult,u=t*(.7+1.2*m);side(c,k=>{for(let i=-1;i<27;i++){const q=((i+k*26)%6+6)%6,x=(i+u%1)*30,s=((i-flr(u))%5+5)%5;if(x<-30||x>S)continue;c.globalAlpha=.95;const l=Math.max(0,x),w=Math.min(S,x+30)-l;if(w<=0)continue;c.fillStyle=['#8f7cd6','#7a68bc','#6555a2','#504386','#3e3369'][s];c.fillRect(l,-10-s*4.6,w,6+s*4.6);c.fillStyle='#d9ccff';c.fillRect(l,-10-s*4.6,w,2)}});c.globalAlpha=1}};

// ---- a concert that plays the run ----
const TUNE=[4,6,8,11,8,6,9,7,4,2,5,7,9,12,9,7],BRASS='#ffd98a';
const concert={id:'openingnight',name:'Opening Night',how:L(260000),ui:U('#170a12','#2e1420','#472033','#a06a4a','#fff5e6','#d8b6a8','#ffd98a','#9fd8ff'),bg:'#12070d',bg2:'#57202f',ac:['#ffd98a','#9fd8ff','#ffe9cf','#d3b8ff','#ffb59a'],hz:'#ff2450',safe:'#a5ffb8',voice:{lead:'saw',graze:'tri',bright:1},
  note(c,x,y,z,k,f){c.fillStyle=c.strokeStyle=f;c.save();c.translate(x,y);c.scale(z,z);c.save();c.rotate(-.35);c.beginPath();c.ellipse(0,0,8,5.6,0,0,TAU);c.fill();c.restore();c.lineWidth=2;c.beginPath();c.moveTo(7,-2);c.lineTo(7,-34);if(k%3===0)c.quadraticCurveTo(10,-24,18,-18);c.stroke();c.restore()},
  outer(c,g,t,b){const m=RE(g).mult;
    for(let k=5;k>=0;k--){const R=590+k*95;c.globalAlpha=.8;ring(c,400,400,R+30,46,k%2?'#3a1522':'#2b0f1a');const n=46+k*6;for(let i=0;i<n;i++){const a=i/n*TAU+k*.07,w=m>.62?6*abs(sin(t*3+i*1.3)):2*sin(t+i);c.fillStyle=['#5a2a38','#6b3a34','#3f2440','#704a3a'][(i+k)%4];dot(c,400+cos(a)*(R-w),400+sin(a)*(R-w),15);c.fillStyle='#c9937a';dot(c,400+cos(a)*(R-9-w),400+sin(a)*(R-9-w),8)}}
    for(let i=0;i<24;i++){const a=i/24*TAU;c.globalAlpha=.8;dot(c,400+cos(a)*648,400+sin(a)*648,4,BRASS);glow(c,400+cos(a)*648,400+sin(a)*648,42+14*b,BRASS,.4)}},
  scene(c,g,t,b){const r=RE(g),m=r.mult,s2=two(m),s3=three(m),bt=g.bt!==undefined?g.bt:t*2;
    // floor boards and the light of the stage
    c.globalAlpha=.16;c.strokeStyle='#a8644a';c.lineWidth=2;c.beginPath();for(let i=1;i<14;i++){const q=i*58;c.moveTo(q,0);c.lineTo(q,S)}c.stroke();for(let i=0;i<2+Math.round(2*s2);i++){const x=[160,640,300,500][i]+sin(t*.4+i*2)*110,y=[240,520,620,180][i]+cos(t*.33+i)*90;c.globalAlpha=.07+.03*b;c.fillStyle=['#ffd98a','#9fd8ff','#d3b8ff','#ffe9cf'][i];c.beginPath();c.ellipse(x,y,150,130,0,0,TAU);c.fill()}
    // the score runs through the hall; notes ring when they reach the middle
    const n=1+Math.round(s2)+Math.round(s3);for(let k=0;k<n;k++){const Y=n===1?400:n===2?250+k*300:170+k*230,f=x=>Y+34*sin(x*.006+t*.5+k*2);c.strokeStyle='#e0b48a';c.lineWidth=1.6;c.globalAlpha=.3;c.beginPath();for(let j=-2;j<3;j++)for(let x=0;x<=S;x+=40)x?c.lineTo(x,f(x)+j*15):c.moveTo(x,f(x)+j*15);c.stroke();
      const u=bt*.5+k*5;for(let i=0;i<10;i++){const q=i-(u%1),x=q*92,id=(flr(u)+i)%16,y=f(x)+(6.5-TUNE[id])*7.5,d=cl(1-abs(x-400)/46);if(x<-20||x>S+20)continue;if(d>0)ring(c,x,y,16+34*(1-d),3*d,'#ffe9cf');c.globalAlpha=.36+.16*d;this.note(c,x,y,1+.35*d,id,d>.2?'#ffe9cf':'#d09a72')}}
    // the strings of one great instrument, struck by every near miss
    const a=(7+22*r.graze+16*b)*(.5+m);for(let j=0;j<4+Math.round(4*m);j++){const x0=60+j*30,y=0,w=a*(1-j*.08)*sin(t*(13+j*2));for(const s of[0,1]){c.globalAlpha=.2;c.strokeStyle=BRASS;c.lineWidth=2.6-j*.2;c.beginPath();c.moveTo(s?S-x0:x0,0);c.quadraticCurveTo((s?S-x0:x0)+w,400,s?S-x0:x0,S);c.stroke()}}
    // at the top step the hands of the conductor draw the beat
    if(s3>0){const q=(bt/4)%1*TAU,p=i=>{const v=q-i*.07;return[400+150*sin(v),400+80*sin(v*2)]};c.strokeStyle='#fff5e6';c.lineCap='round';for(let i=0;i<22;i++){c.globalAlpha=.34*s3*(1-i/22);c.lineWidth=7*(1-i/22)+1;c.beginPath();c.moveTo(...p(i));c.lineTo(...p(i+1));c.stroke()}}},
  trim(c,g,t,b){const m=RE(g).mult,bt=g.bt!==undefined?g.bt:t*2,now=flr(bt*2);side(c,k=>{for(let i=0;i<32;i++){const on=(TUNE[(now+k*3)%16]*2+flr(now/16)*3)%32===i||m>.28&&(TUNE[(now+k*5+7)%16]*2+9)%32===i;c.globalAlpha=.95;c.fillStyle=on?BRASS:'#efe6da';c.fillRect(i*25+1,-31+(on?3:0),23,24);if([1,2,4,5,6].includes(i%7)){c.fillStyle='#1a0c12';c.fillRect(i*25-7,-31,14,14)}if(on)glow(c,i*25+12,-20,40,BRASS,.5)}});c.globalAlpha=1}};

// ---- a room of mirrors that has never shown the same picture twice ----
const mirrors={id:'hallofmirrors',name:'Hall of Mirrors',how:L(300000),ui:U('#0c0a22','#1a173f','#2a2560','#6a7ae0','#f8f7ff','#b9bbea','#8dfff0','#ffd98a'),bg:'#090720',bg2:'#2d2a7c',ac:['#8dfff0','#ffd98a','#a8c0ff','#d9a8ff','#b8ffcf'],hz:'#ff2642',safe:'#f2ff8a',voice:{lead:'tri',graze:'sq',bright:1.35},
  // One slice of glass: everything in it drifts at its own pace, so it only repeats after longer than anybody lives.
  slice(c,n,t,k,R,l){const w=PI/n;for(let i=0;i<k;i++){const r=(.1+.9*(i+.5)/k)*R+26*sin(t*(.21+.013*i)+i*1.9),a=(.5+.5*sin(t*(.17+.017*i)+i*2.3))*w,z=R*.05+R*.045*H(i,1)+10*sin(t*(.3+.011*i)+i),h=170+((i*37+t*6)%120);c.save();c.translate(cos(a)*r,sin(a)*r);c.rotate(t*(i%2?.31:-.23)+i);c.fillStyle=`hsl(${h} 62% ${l}%)`;if(i%4===0){c.beginPath();c.arc(0,0,z*.7,0,TAU);c.fill()}else path(c,i%4===1?[-z,-z*.7,z,0,-z*.7,z]:i%4===2?[-z*1.5,0,0,-z*.5,z*1.5,0,0,z*.5]:[-z,-z*.3,0,-z,z,-z*.3,z*.6,z,-z*.6,z],`hsl(${h} 62% ${l}%)`);c.restore()}},
  fold(c,n,f){for(let s=0;s<n*2;s++){c.save();c.rotate(flr((s+1)/2)*TAU/n);if(s%2)c.scale(1,-1);f();c.restore()}},
  outer(c,g,t,b){const m=RE(g).mult;c.save();c.translate(400,400);c.rotate(t*.03);c.globalAlpha=.55+.1*b;this.fold(c,8,()=>{for(let i=0;i<7;i++){const r=600+i*120+34*sin(t*.3+i*2),a=(.5+.5*sin(t*(.19+.02*i)+i))*PI/8,z=46+20*H(i,2);at(c,cos(a)*r,sin(a)*r,t*.2+i,()=>path(c,i%2?[-z,-z*.6,z,0,-z*.6,z]:[-z,0,0,-z*.5,z,0,0,z*.5],`hsl(${180+(i*40+t*6)%110} 65% ${34+18*m}%)`))}});c.restore()},
  scene(c,g,t,b){const r=RE(g),m=r.mult,s3=three(m),n=m>=.62?10:m>=.28?8:6,k=m>=.62?6:m>=.28?6:7;c.save();c.translate(400,400);c.rotate(t*.04*(1+m)+.2*r.dash);const q=1+.03*b+.05*r.graze;c.scale(q,q);
    c.globalAlpha=.3;this.fold(c,n,()=>this.slice(c,n,t*(1+.8*m),k,470,40));
    // the edges of the glass, and a flower of light in the middle
    c.globalAlpha=.16+.1*b;c.strokeStyle='#a8c0ff';c.lineWidth=1.5;c.beginPath();for(let i=0;i<n*2;i++){const a=i/n*PI;c.moveTo(cos(a)*40,sin(a)*40);c.lineTo(cos(a)*600,sin(a)*600)}c.stroke();c.globalAlpha=.34;c.lineWidth=2;c.strokeStyle='#8dfff0';for(let j=0;j<2+(m>=.28);j++){c.beginPath();for(let i=0;i<=120;i++){const a=i/120*TAU,R=(60+46*j)*(1+.3*cos(a*n+t*(j%2?1:-1)))+8*b;c.lineTo(cos(a)*R,sin(a)*R)}c.stroke()}
    if(s3>0){c.globalAlpha=.12*s3;c.strokeStyle='#ffd98a';c.lineWidth=3;for(let i=0;i<4;i++){const R=((i/4+t*.06)%1)*520;c.beginPath();for(let j=0;j<=n;j++)c.lineTo(cos(j/n*TAU)*R,sin(j/n*TAU)*R);c.stroke()}}c.restore()},
  trim(c,g,t,b){side(c,k=>{for(let i=0;i<32;i++){const x=i*25,u=i%2,h=180+((i<16?i:31-i)*9+t*14)%110,l=42+18*sin(t*1.4+(i<16?i:31-i)*.6)+10*b;c.globalAlpha=.95;path(c,u?[x,-7,x+25,-7,x+12.5,-31]:[x,-31,x+25,-31,x+12.5,-7],`hsl(${h} 70% ${l}%)`);path(c,u?[x+6,-10,x+19,-10,x+12.5,-22]:[x+6,-28,x+19,-28,x+12.5,-16],`hsl(${(h+50)} 80% ${l+14}%)`)}});c.globalAlpha=1}};
export const THEMES=[weavers,mercury,city,stairs,concert,mirrors];
// The second dozen (paradox-themes2.js) comes from the same workshop.
export {S,U,H,cl,RE,two,three,dot,ring,path,at,side};
